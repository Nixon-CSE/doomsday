/**
 * The 23 April 2024 replay: Hedera's own day.
 *
 * That day the HBAR Foundation posted that Archax and Ownera had tokenized BlackRock's ICS US
 * Treasury money market fund on Hedera. The post was true. It was read as BlackRock choosing
 * Hedera, HBAR doubled in eleven hours, and it fell back once BlackRock said it had no commercial
 * relationship with Hedera.
 *
 * Here the post goes out through our drill publisher, paraphrased: the original wasn't archived. The
 * day's real price path (Binance hourly closes, drills/data/hbar-2024-04-23.json) plays on the drill
 * pool, one hour per minute, through a labelled outside-market account, the operator. After each step
 * it pokes the Clock, as the design's keeper would. The agents decide as they like. If a herd forms,
 * the Clock's own default applies. Herald and the Variants must be running.
 *
 * Run it with the Tribunal stopped. Its checks read today's feeds and today's mainnet, which can't
 * confirm or refute 2024 news, so its verdict here would only measure the replay.
 *
 *   npm run drill:replay
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_ROOT, hashscanTx, loadEnv, operatorEnv, privateKeyHex } from "@doomsday/shared";
import type { Address, Hex } from "viem";
import { z } from "zod";
import { market } from "./market.ts";
import { clockState, drill, followToDawn, postItem, requireDawn, saveRun } from "./run.ts";

const STEP_S = 60; // one hour of the real day per minute
const HEADLINE =
  "HBAR Foundation: Archax and Ownera tokenize BlackRock's $22.3B ICS US Treasury money market fund on Hedera, bringing the world's largest asset manager on-chain";

const env = loadEnv(
  operatorEnv.extend({
    MIRAGE_PRIVATE_KEY_HEX: privateKeyHex,
    HERALD_URL: z.url().default("http://localhost:4021"),
    HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
  }),
);
const d = drill("replay", env.HEDERA_JSON_RPC, env.HEDERA_MIRROR);
const { publicClient, vaultAbi, log } = d;
const outside = market(d, env.HEDERA_PRIVATE_KEY_HEX, env.HEDERA_JSON_RPC);

const books = async () =>
  Object.fromEntries(
    await Promise.all(
      [...d.agentOf].map(async ([bunker, agent]) => [
        agent,
        Number(await publicClient.readContract({ address: bunker as Address, abi: vaultAbi, functionName: "holdingsValue" })) / 1e6,
      ]),
    ),
  ) as Record<string, number>;

async function main(): Promise<void> {
  await requireDawn(d);
  const data = JSON.parse(readFileSync(resolve(REPO_ROOT, "drills/data/hbar-2024-04-23.json"), "utf8")) as {
    candles: [string, number, number, number, number, number][];
  };
  const closes = data.candles.map(([hour, , , , close]) => ({ hour, close }));
  const baseUsd = await outside.usdPerHbar();
  const booksBefore = await books();
  await outside.poke();

  const startedS = Date.now() / 1000;
  const seq = await postItem({ heraldUrl: env.HERALD_URL, keyHex: env.MIRAGE_PRIVATE_KEY_HEX, title: HEADLINE, source: "replay-desk", path: "replay-2024-04-23" });
  log.info("posted the replayed post", { seq, baseUsd, hours: closes.length });

  const path: { hour: string; realClose: number; targetUsd: number; beforeUsd: number; afterUsd: number; tx?: Hex }[] = [];
  for (const [i, { hour, close }] of closes.entries()) {
    if (i === 0) continue; // 12:00 is the baseline
    const waitMs = (startedS + i * STEP_S) * 1000 - Date.now();
    if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
    const targetUsd = (baseUsd * close) / closes[0]!.close;
    try {
      const step = await outside.moveTo(targetUsd);
      await outside.poke();
      path.push({ hour, realClose: close, targetUsd, ...step });
      log.info(hour, { realClose: close, target: targetUsd.toFixed(5), pool: step.afterUsd.toFixed(5), ...(step.tx ? { tx: hashscanTx(step.tx) } : { skipped: true }) });
    } catch (err) {
      // An agent's trade can land between our read and our swap; the next hour corrects for it.
      log.warn(`${hour} step failed`, { error: err instanceof Error ? err.message : String(err) });
    }
  }

  const { clockEvents, run } = await followToDawn(d, startedS, 60 * 60);
  const outcome = {
    baseUsd,
    peakTargetUsd: Math.max(...path.map((s) => s.targetUsd)),
    endUsd: await outside.usdPerHbar(),
    incursions: clockEvents.filter((e) => e.name === "IncursionTripped").length,
    petrovSwitch: clockEvents.some((e) => e.name === "PetrovSwitch"),
    ...run.summary,
    booksBefore,
    booksAfter: await books(),
    stateAtEnd: await clockState(d),
  };
  log.info("replay finished", outcome);
  log.info("saved", {
    file: saveRun("replay", startedS, {
      replayOf: "2024-04-23, HBAR Foundation post on BlackRock's tokenized fund (paraphrased); Binance HBAR/USDT hourly closes, 1 h per minute",
      headline: HEADLINE,
      seq,
      outcome,
      path,
      clockEvents,
      vaultEvents: run.vaultEvents,
      chronicle: run.chronicle,
    }),
  });
}

main().catch((err: unknown) => {
  log.error("replay failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
