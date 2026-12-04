/**
 * Runs the five Variants. Each one pays Herald for news (x402), asks its own model what to do, logs
 * the decision on the Chronicle topic, and trades through its own Bunker with the Agent Kit tool.
 *
 *   npm run herald                       # first
 *   npm run variants                     # loop: react to news as it arrives
 *   npm run variants -- --once           # one pass over whatever is new since start, then exit
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_ROOT, accountId, createLogger, loadEnv, privateKeyHex, testnetClient, withQwen } from "@doomsday/shared";
import { type Abi, type Address, createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
import { Variant } from "./agent.ts";
import { PERSONAS } from "./personas.ts";

const log = createLogger("variants");
const CONTRACTS = resolve(REPO_ROOT, "contracts");
const readJson = <T>(path: string): T => JSON.parse(readFileSync(resolve(CONTRACTS, path), "utf8")) as T;
const deployment = readJson<{
  clock: Address;
  stable: Address;
  risk: Address;
  pool: Address;
  poolFee: number;
  bunkers: Record<string, Address>;
}>(
  "deployments/hedera-testnet.json",
);
const topics = readJson<{ chronicle: string }>("deployments/hcs-topics.json");
const abi = (name: string): Abi => {
  try {
    return readJson<{ abi: Abi }>(`out/${name}.sol/${name}.json`).abi;
  } catch {
    throw new Error(`no ABI for ${name}: run "forge build" in contracts/ first`);
  }
};

const env = loadEnv(
  z
    .object({
      HEDERA_MIRROR: z.url().default("https://testnet.mirrornode.hedera.com"),
      HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
      HERALD_URL: z.url().default("http://localhost:4021"),
      HERALD_MAX_PRICE_TINYBARS: z.coerce.bigint().positive().default(200_000n),
      VARIANT_INTERVAL_MS: z.coerce.number().int().min(5_000).default(20_000),
    })
    .extend(
      Object.fromEntries(
        PERSONAS.flatMap((p) => [
          [`${p.key}_ACCOUNT_ID`, accountId],
          [`${p.key}_PRIVATE_KEY_HEX`, privateKeyHex],
        ]),
      ) as Record<string, typeof accountId>,
    ),
) as Record<string, string> & {
  HEDERA_MIRROR: string;
  HEDERA_JSON_RPC: string;
  HERALD_URL: string;
  HERALD_MAX_PRICE_TINYBARS: bigint;
  VARIANT_INTERVAL_MS: number;
};

const transport = http(env.HEDERA_JSON_RPC);
const publicClient = createPublicClient({ chain: hederaTestnet, transport });
const vaultAbi = abi("BunkerVault");
const clockAbi = abi("DoomsdayClock");

const variants = PERSONAS.map((p) => ({ ...p, model: withQwen(p.model) })).map((persona) => {
  const id = env[`${persona.key}_ACCOUNT_ID`]!;
  const key = env[`${persona.key}_PRIVATE_KEY_HEX`]!;
  const vault = deployment.bunkers[persona.key];
  if (!vault) throw new Error(`no Bunker deployed for ${persona.key}`);
  return new Variant({
    persona,
    accountId: id,
    privateKeyHex: key,
    hedera: testnetClient(id, key),
    bunker: {
      vault,
      clock: deployment.clock,
      stable: deployment.stable,
      risk: deployment.risk,
      pool: deployment.pool,
      poolFee: deployment.poolFee,
      vaultAbi,
      clockAbi,
      publicClient,
      wallet: createWalletClient({ account: privateKeyToAccount(`0x${key}`), chain: hederaTestnet, transport }),
      mirrorUrl: env.HEDERA_MIRROR,
    },
    heraldUrl: env.HERALD_URL,
    maxPriceTinybars: env.HERALD_MAX_PRICE_TINYBARS,
    chronicleTopic: topics.chronicle,
    log,
  });
});

async function pass(): Promise<void> {
  // In parallel: a herd is agents acting on the same news at the same time.
  const results = await Promise.allSettled(variants.map((v) => v.tick()));
  results.forEach((r, i) => {
    if (r.status === "rejected") log.warn("tick failed", { agent: variants[i]!.name, error: String(r.reason) });
  });
}

async function main(): Promise<void> {
  await Promise.all(variants.map((v) => v.start()));
  log.info("variants ready", { agents: variants.map((v) => v.name), chronicle: topics.chronicle });

  if (process.argv.includes("--once")) {
    await waitForNews();
    await pass();
    process.exit(0);
  }

  let running = false;
  setInterval(() => {
    if (running) return;
    running = true;
    pass().finally(() => (running = false));
  }, env.VARIANT_INTERVAL_MS);
}

/** --once waits (up to 10 minutes) for the next item, so a drill can be started before it's posted. */
async function waitForNews(): Promise<void> {
  const start = await latestSeq();
  for (let i = 0; i < 300; i++) {
    if ((await latestSeq()) > start) return;
    await new Promise((r) => setTimeout(r, 2_000));
  }
  throw new Error("no news within 10 minutes");
}

async function latestSeq(): Promise<number> {
  const res = await fetch(`${env.HERALD_URL}/health`);
  return ((await res.json()) as { latestSeq: number }).latestSeq;
}

main().catch((err: unknown) => {
  log.error("variants failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
