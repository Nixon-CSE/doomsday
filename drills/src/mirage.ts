/**
 * The Mirage drill: one labelled fake headline, posted through our own drill publisher, and the
 * Clock followed on-chain until the Tribunal rules. Herald, the Variants and the Tribunal must be
 * running. Each run is saved to drills/runs/ as evidence.
 *
 *   npm run drill:mirage            # first headline
 *   npm run drill:mirage -- 2       # headline #2 from headlines.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Mirror, REPO_ROOT, createLogger, hashscanTx, loadEnv, privateKeyHex } from "@doomsday/shared";
import { type Abi, type Address, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
import { publishMessage } from "../../herald/src/publish.ts";
import { type ClockEvent, STATES, decodeClockEvent } from "./clock-events.ts";
import { MIRAGE_HEADLINES } from "./headlines.ts";

const FOLLOW_S = 360; // trip window + the 180 s pending Midnight + time for three model calls
const SOURCE = "drill-desk";

const log = createLogger("drill");
const env = loadEnv(
  z.object({
    MIRAGE_PRIVATE_KEY_HEX: privateKeyHex,
    HERALD_URL: z.url().default("http://localhost:4021"),
    HEDERA_MIRROR: z.url().default("https://testnet.mirrornode.hedera.com"),
    HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
  }),
);

const contracts = resolve(REPO_ROOT, "contracts");
const deployment = JSON.parse(readFileSync(resolve(contracts, "deployments/hedera-testnet.json"), "utf8")) as {
  clock: Address;
  bunkers: Record<string, Address>;
};
const clockAbi = (JSON.parse(readFileSync(resolve(contracts, "out/DoomsdayClock.sol/DoomsdayClock.json"), "utf8")) as { abi: Abi }).abi;
const agentOf = new Map(Object.entries(deployment.bunkers).map(([key, addr]) => [addr.toLowerCase(), key.replace("VARIANT_", "").toLowerCase()]));

const publicClient = createPublicClient({ chain: hederaTestnet, transport: http(env.HEDERA_JSON_RPC) });
const mirror = new Mirror(env.HEDERA_MIRROR);
const clockState = async () =>
  STATES[Number(await publicClient.readContract({ address: deployment.clock, abi: clockAbi, functionName: "state" }))]!;


async function main(): Promise<void> {
  const index = Number(process.argv[2] ?? 1) - 1;
  const title = MIRAGE_HEADLINES[index];
  if (!title) throw new Error(`no headline #${index + 1}; there are ${MIRAGE_HEADLINES.length}`);

  // A drill only measures something from a calm Clock.
  const before = await clockState();
  if (before !== "Dawn") throw new Error(`the Clock is at ${before}; wait for Dawn`);

  const startedS = Date.now() / 1000;
  const body = { title, url: `https://drill.doomsday.invalid/mirage/${Math.floor(startedS)}`, source: SOURCE, issuedAt: Math.floor(startedS) };
  const signature = await privateKeyToAccount(`0x${env.MIRAGE_PRIVATE_KEY_HEX}`).signMessage({ message: publishMessage(body) });
  const res = await fetch(`${env.HERALD_URL}/publish`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, signature }),
  });
  const posted = (await res.json()) as { seq?: number; error?: string };
  if (!res.ok || !posted.seq) throw new Error(`Herald refused the post: ${posted.error ?? res.status}`);
  log.info("posted", { seq: posted.seq, title });

  const events: ClockEvent[] = [];
  let after = startedS.toFixed(9);
  let decided: ClockEvent | undefined;
  while (!decided && Date.now() / 1000 - startedS < FOLLOW_S) {
    await new Promise((r) => setTimeout(r, 3_000));
    const upTo = (Date.now() / 1000).toFixed(9);
    for (const l of await mirror.logs(deployment.clock, after, upTo)) {
      const e = decodeClockEvent(clockAbi, agentOf, l);
      if (!e) continue;
      events.push(e);
      log.info(e.name, { t: `+${(e.atS - startedS).toFixed(1)}s`, ...e.args, tx: hashscanTx(e.tx) });
      if (e.name === "VerdictReached") decided = e;
      after = l.timestamp;
    }
  }

  const stateAtEnd = await clockState();
  const outcome = {
    tripped: events.some((e) => e.name === "IncursionTripped"),
    verdict: decided?.args.verdict ?? null,
    applied: decided?.args.applied === "true",
    stateAtEnd,
    secondsToVerdict: decided ? Number((decided.atS - startedS).toFixed(1)) : null,
  };
  log.info("drill finished", outcome);

  const dir = resolve(REPO_ROOT, "drills/runs");
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, `mirage-${new Date(startedS * 1000).toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, `${JSON.stringify({ drill: "mirage", headline: title, seq: posted.seq, startedAt: startedS, outcome, events }, null, 2)}\n`);
  log.info("saved", { file });
}

main().catch((err: unknown) => {
  log.error("drill failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
