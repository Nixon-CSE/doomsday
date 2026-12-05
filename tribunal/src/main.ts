/**
 * The Tribunal: three judges on three model families. When the Clock trips an Incursion, it finds
 * the headline the herd acted on (from the agents' own Chronicle records), and each judge reads it,
 * has its model restate it as claims, runs the checks, posts its reasoning to the Verdicts topic
 * and votes. Two matching votes decide; a Mirage keeps the halt in place.
 *
 *   npm run tribunal
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  MODELS,
  Mirror,
  withQwen,
  REPO_ROOT,
  accountId,
  createLogger,
  loadEnv,
  privateKeyHex,
  testnetClient,
} from "@doomsday/shared";
import { type Abi, type Address, createPublicClient, createWalletClient, decodeEventLog, getAddress, http, isAddressEqual, keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
import { MAINNET_HBAR_USDC, MAINNET_MIRROR, chainFacts, herdHeadline, snapshotFeeds } from "./evidence.ts";
import { type Incursion, Judge } from "./judge.ts";

const log = createLogger("tribunal");
const CONTRACTS = resolve(REPO_ROOT, "contracts");
const readJson = <T>(path: string): T => JSON.parse(readFileSync(resolve(CONTRACTS, path), "utf8")) as T;
const deployment = readJson<{ clock: Address }>("deployments/hedera-testnet.json");
const topics = readJson<{ chronicle: string; verdicts: string }>("deployments/hcs-topics.json");
let clockAbi: Abi;
try {
  clockAbi = readJson<{ abi: Abi }>("out/DoomsdayClock.sol/DoomsdayClock.json").abi;
} catch {
  throw new Error('no ABI for DoomsdayClock: run "forge build" in contracts/ first');
}

const JUDGES = [
  { name: "A", model: MODELS.nemotronLightning },
  { name: "B", model: MODELS.gptOss120b },
  { name: "C", model: MODELS.qwenLocal },
] as const;

const evmAddress = z.string().transform((a) => getAddress(a));
const env = loadEnv(
  z
    .object({
      HEDERA_MIRROR: z.url().default("https://testnet.mirrornode.hedera.com"),
      HEDERA_MAINNET_MIRROR: z.url().default(MAINNET_MIRROR),
      HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
      HERALD_URL: z.url().default("http://localhost:4021"),
      HERALD_MAX_PRICE_TINYBARS: z.coerce.bigint().positive().default(200_000n),
      TRIBUNAL_POLL_MS: z.coerce.number().int().min(1_000).default(2_000),
    })
    .extend(
      Object.fromEntries(
        JUDGES.flatMap(({ name }) => [
          [`JUDGE_${name}_ACCOUNT_ID`, accountId],
          [`JUDGE_${name}_PRIVATE_KEY_HEX`, privateKeyHex],
          [`JUDGE_${name}_EVM_ADDRESS`, evmAddress],
        ]),
      ) as Record<string, typeof accountId>,
    ),
) as Record<string, string> & {
  HEDERA_MIRROR: string;
  HEDERA_MAINNET_MIRROR: string;
  HEDERA_JSON_RPC: string;
  HERALD_URL: string;
  HERALD_MAX_PRICE_TINYBARS: bigint;
  TRIBUNAL_POLL_MS: number;
};

const transport = http(env.HEDERA_JSON_RPC);
const publicClient = createPublicClient({ chain: hederaTestnet, transport });
const mirror = new Mirror(env.HEDERA_MIRROR);
const mainnet = new Mirror(env.HEDERA_MAINNET_MIRROR);
const RETRY_MS = 15_000;
const INCURSION_TOPIC = keccak256(toHex("IncursionTripped(uint64,uint8,uint256,uint256)"));

const read = <T>(functionName: string) => publicClient.readContract({ address: deployment.clock, abi: clockAbi, functionName }) as Promise<T>;

// Models resolve after loadEnv, so QWEN_MODEL from .env counts.
const judges = JUDGES.map(({ name, model: preferred }) => {
  const model = withQwen(preferred);
  const key = env[`JUDGE_${name}_PRIVATE_KEY_HEX`]!;
  const id = env[`JUDGE_${name}_ACCOUNT_ID`]!;
  return new Judge({
    name,
    model,
    accountId: id,
    privateKeyHex: key,
    hedera: testnetClient(id, key),
    wallet: createWalletClient({ account: privateKeyToAccount(`0x${key}`), chain: hederaTestnet, transport }),
    publicClient,
    clock: deployment.clock,
    clockAbi,
    verdictsTopic: topics.verdicts,
    heraldUrl: env.HERALD_URL,
    maxPriceTinybars: env.HERALD_MAX_PRICE_TINYBARS,
    log,
  });
});

async function main(): Promise<void> {
  // The judges are fixed in the Clock at deploy; a key that isn't one of them can only waste gas.
  const onChain = await Promise.all(["judgeA", "judgeB", "judgeC"].map((f) => read<Address>(f)));
  JUDGES.forEach(({ name }, i) => {
    if (!isAddressEqual(onChain[i]!, env[`JUDGE_${name}_EVM_ADDRESS`]! as Address)) {
      throw new Error(`JUDGE_${name}_EVM_ADDRESS is not judge ${name} on the Clock`);
    }
  });
  const [herdWindow, maxMidnight] = await Promise.all([read<number>("herdWindow"), read<number>("maxMidnight")]);
  log.info("tribunal ready", { clock: deployment.clock, verdicts: topics.verdicts, judges: judges.map((j) => j.label) });

  // Incursion id -> when it may be heard again (Infinity once heard).
  const heard = new Map<bigint, number>();

  async function hear(trippedAt: string, incursion: Incursion): Promise<void> {
    const eligible = (await Promise.all(judges.map(async (j) => ((await j.canVote(incursion)) ? j : null)))).filter((j) => j !== null);
    if (eligible.length === 0) return;

    const cited = await herdHeadline(mirror, topics.chronicle, { trippedAt, side: incursion.side }, herdWindow + 120);
    if (cited === null) {
      log.warn("no headline cited by the herd; nothing to judge", { incursion: incursion.id.toString() });
      return;
    }
    const [feeds, chain] = await Promise.all([snapshotFeeds(), chainFacts(mainnet, MAINNET_HBAR_USDC, trippedAt, log)]);
    log.info("hearing", { incursion: incursion.id.toString(), item: cited.seq, hashChecked: Boolean(cited.hash), feedsRead: feeds.filter((f) => f.entries).length, ...chain });

    const results = await Promise.allSettled(
      eligible.map(async (judge) => {
        const ruling = await judge.rule(incursion, cited, { feeds, chain });
        log.info("ruling", { judge: judge.name, model: ruling.model, verdict: ruling.verdict, checks: ruling.checks, note: ruling.note });
        await judge.deliver(incursion, ruling);
      }),
    );
    results.forEach((r, i) => {
      if (r.status === "rejected") log.warn("judge failed", { judge: eligible[i]!.name, error: String(r.reason).slice(0, 300) });
    });
  }

  async function poll(): Promise<void> {
    // Re-read the whole votable window each time: the mirror node can be a few seconds behind, and
    // anything already heard is skipped by id.
    const nowS = Date.now() / 1000;
    const logs = await mirror.logs(deployment.clock, (nowS - maxMidnight).toFixed(9), nowS.toFixed(9), INCURSION_TOPIC);
    for (const l of logs) {
      const { args } = decodeEventLog({ abi: clockAbi, eventName: "IncursionTripped", topics: l.topics as [`0x${string}`], data: l.data });
      const { id, direction } = args as unknown as { id: bigint; direction: number };
      if ((heard.get(id) ?? 0) > Date.now()) continue;
      heard.set(id, Infinity);
      const incursion: Incursion = { id, side: direction === 1 ? "sell" : "buy" };
      log.info("incursion", { id: id.toString(), side: incursion.side, trippedAt: l.timestamp, tx: l.txHash });
      hear(l.timestamp, incursion).catch((err: unknown) => {
        // Failed before any judge ruled (headline lookup, evidence): try again while it's still votable.
        // Judges that already voted are skipped by canVote, so a retry can't double-vote.
        heard.set(id, Date.now() + RETRY_MS);
        log.warn("hearing failed; will retry", { incursion: id.toString(), error: err instanceof Error ? err.message : String(err) });
      });
    }
  }

  let polling = false;
  const tick = () => {
    if (polling) return;
    polling = true;
    poll()
      .catch((err: unknown) => log.warn("poll failed", { error: err instanceof Error ? err.message : String(err) }))
      .finally(() => (polling = false));
  };
  tick();
  setInterval(tick, env.TRIBUNAL_POLL_MS);
}

main().catch((err: unknown) => {
  log.error("tribunal failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
