/**
 * The spike drill: the keeper's live check.
 *
 * The outside market pushes the drill pool's HBAR price up 45% in one trade. No agent is trading,
 * and nobody but the keeper is watching the Clock. The keeper should see the jump, mark it, confirm
 * it a few seconds later, and the Clock should strike Midnight. Then the price goes back in two
 * steps, with a read between them so the way back isn't a jump of its own. Run it with only the
 * keeper running.
 *
 *   npm run drill:spike
 */
import { loadEnv, operatorEnv, toSeconds } from "@doomsday/shared";
import type { Hex } from "viem";
import { z } from "zod";
import { market } from "./market.ts";
import { clockState, drill, followClock, requireDawn, saveRun } from "./run.ts";

const JUMP = 1.45; // the Petrov threshold is 40%
const WAIT_FOR_KEEPER_S = 90;

const env = loadEnv(
  operatorEnv.extend({
    // The keeper signs as Herald. The mirror node names a sender by its EVM alias or by its account
    // number, so both forms count.
    HERALD_EVM_ADDRESS: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
    HERALD_ACCOUNT_ID: z.string().regex(/^0\.0\.\d+$/),
    HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
  }),
);
const d = drill("spike", env.HEDERA_JSON_RPC, env.HEDERA_MIRROR);
const outside = market(d, env.HEDERA_PRIVATE_KEY_HEX, env.HEDERA_JSON_RPC);
const heraldAddresses = new Set([
  env.HERALD_EVM_ADDRESS.toLowerCase(),
  `0x${BigInt(env.HERALD_ACCOUNT_ID.split(".")[2]!).toString(16).padStart(40, "0")}`,
]);

/** Who sent a transaction, and when it reached consensus, per the mirror node. */
async function sender(hash: Hex): Promise<{ from: string; at: number }> {
  for (let i = 0; i < 10; i++) {
    const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/contracts/results/${hash}`);
    if (res.ok) {
      const body = (await res.json()) as { from: string; timestamp: string };
      return { from: body.from, at: toSeconds(body.timestamp) };
    }
    await new Promise((r) => setTimeout(r, 2_000));
  }
  throw new Error(`mirror node never indexed ${hash}`);
}

async function main(): Promise<void> {
  await requireDawn(d);
  const baseUsd = await outside.usdPerHbar();
  const startedS = Date.now() / 1000;

  const spike = await outside.moveTo(baseUsd * JUMP);
  if (!spike.tx) throw new Error("the spike didn't trade");
  const spikeAt = (await sender(spike.tx)).at;
  d.log.info("spike", { beforeUsd: spike.beforeUsd, afterUsd: spike.afterUsd });

  const events = await followClock(d, startedS, WAIT_FOR_KEEPER_S, (latest) => latest?.name === "PetrovSwitch");
  const pending = events.find((e) => e.name === "PetrovPending");
  const switched = events.find((e) => e.name === "PetrovSwitch");
  const by = switched ? await sender(switched.tx) : undefined;

  // Back to where it was, in two reads' worth of steps.
  const halfway = await outside.moveTo(baseUsd * Math.sqrt(JUMP));
  await outside.poke();
  const back = await outside.moveTo(baseUsd);
  await outside.poke();

  const outcome = {
    baseUsd,
    spikeUsd: spike.afterUsd,
    marked: Boolean(pending),
    struckMidnight: Boolean(switched),
    secondsToMark: pending ? Number((pending.atS - spikeAt).toFixed(1)) : null,
    secondsToMidnight: switched ? Number((switched.atS - spikeAt).toFixed(1)) : null,
    confirmedBy: by?.from ?? null,
    keeperIsHerald: by ? heraldAddresses.has(by.from.toLowerCase()) : null,
    restoredUsd: back.afterUsd,
    stateAtEnd: await clockState(d),
  };
  d.log.info("spike drill finished", outcome);
  d.log.info("saved", { file: saveRun("spike", startedS, { outcome, spikeTx: spike.tx, restoreTxs: [halfway.tx, back.tx], events }) });
}

main().catch((err: unknown) => {
  d.log.error("spike drill failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
