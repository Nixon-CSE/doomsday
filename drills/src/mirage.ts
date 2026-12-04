/**
 * The Mirage drill: one labelled fake headline, posted through our own drill publisher, and the
 * Clock followed on-chain until the Tribunal rules. Herald, the Variants and the Tribunal must be
 * running. Each run is saved to drills/runs/ as evidence.
 *
 *   npm run drill:mirage                    # first headline; stops at the verdict
 *   npm run drill:mirage -- 2               # headline #2 from headlines.ts
 *   npm run drill:mirage -- 1 --to-dawn     # keep following until the Clock is back at Dawn,
 *                                           # to record the agents' waiting and paced exits
 */
import { loadEnv, privateKeyHex } from "@doomsday/shared";
import { privateKeyToAccount } from "viem/accounts";
import { z } from "zod";
import { publishMessage } from "../../herald/src/publish.ts";
import { MIRAGE_HEADLINES } from "./headlines.ts";
import { clockState, collectRun, drill, followClock, followToDawn, requireDawn, saveRun } from "./run.ts";

const FOLLOW_S = 360; // trip window + the 180 s pending Midnight + time for three model calls
const TO_DAWN_S = 35 * 60; // a 15-minute Midnight, Eclipse and Dusk at 5 minutes each, and slack
const SOURCE = "drill-desk";

const env = loadEnv(
  z.object({
    MIRAGE_PRIVATE_KEY_HEX: privateKeyHex,
    HERALD_URL: z.url().default("http://localhost:4021"),
    HEDERA_MIRROR: z.url().default("https://testnet.mirrornode.hedera.com"),
    HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
  }),
);
const d = drill("drill", env.HEDERA_JSON_RPC, env.HEDERA_MIRROR);

async function main(): Promise<void> {
  const index = Number(process.argv[2] ?? 1) - 1;
  const title = MIRAGE_HEADLINES[index];
  if (!title) throw new Error(`no headline #${index + 1}; there are ${MIRAGE_HEADLINES.length}`);
  await requireDawn(d);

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
  d.log.info("posted", { seq: posted.seq, title });

  const toDawn = process.argv.includes("--to-dawn");
  const { clockEvents: events, run } = toDawn
    ? await followToDawn(d, startedS, TO_DAWN_S)
    : await (async () => {
        const clockEvents = await followClock(d, startedS, FOLLOW_S, (latest) => latest?.name === "VerdictReached");
        return { clockEvents, run: await collectRun(d, startedS, Date.now() / 1000) };
      })();
  const decided = events.find((e) => e.name === "VerdictReached");
  const outcome = {
    tripped: events.some((e) => e.name === "IncursionTripped"),
    verdict: decided?.args.verdict ?? null,
    applied: decided?.args.applied === "true",
    stateAtEnd: await clockState(d),
    secondsToVerdict: decided ? Number((decided.atS - startedS).toFixed(1)) : null,
    ...run.summary,
  };
  d.log.info("drill finished", outcome);
  d.log.info("saved", { file: saveRun("mirage", startedS, { headline: title, seq: posted.seq, outcome, events, vaultEvents: run.vaultEvents, chronicle: run.chronicle }) });
}

main().catch((err: unknown) => {
  d.log.error("drill failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
