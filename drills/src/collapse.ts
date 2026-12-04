/**
 * The Collapse drill: a real price crash on the drill pool, with no news at all.
 *
 * A labelled seller outside Doomsday (the operator) dumps HBAR into the pool. The Clock's Petrov
 * Switch sees the jump on two reads, a few seconds apart, and strikes Midnight. The agents notice
 * the move in their own pool and decide what to do. The Clock refuses everything at Midnight,
 * then lets sells out at the paced rate in Eclipse and small buys at Dusk; refused agents wait for
 * it and try again. Followed until the Clock is back at Dawn. Herald and the Variants must run.
 *
 *   npm run drill:collapse            # a 35% fall
 *   npm run drill:collapse -- 45      # a 45% fall
 *   npm run drill:collapse -- --record <startedAt> <dumpTx>
 *                                     # rebuild a run's record from the chain, e.g. after a crash
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_ROOT, amountOut, hashscanTx, loadEnv, operatorEnv, sellToDrop } from "@doomsday/shared";
import { type Abi, type Hex, createWalletClient, encodeFunctionData, encodePacked, http, parseAbi, parseEventLogs } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
import topics from "../../contracts/deployments/hcs-topics.json" with { type: "json" };
import { type ClockEvent, decodeClockEvent } from "./clock-events.ts";
import { clockState, drill, followClock, requireDawn, saveRun } from "./run.ts";

const MAX_FOLLOW_S = 25 * 60; // Midnight 180 s + Eclipse 300 s + Dusk 300 s, retries, and slack
const MAX_DUMP_HBAR = 80;
const ONE_HBAR = 100_000_000n;
const WEIBARS_PER_TINYBAR = 10_000_000_000n;

const env = loadEnv(operatorEnv.extend({ HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api") }));
const d = drill("collapse", env.HEDERA_JSON_RPC, env.HEDERA_MIRROR);
const { deployment, publicClient, clockAbi, log } = d;
const transport = http(env.HEDERA_JSON_RPC);
const seller = privateKeyToAccount(`0x${env.HEDERA_PRIVATE_KEY_HEX}`);
const wallet = createWalletClient({ account: seller, chain: hederaTestnet, transport });
const vaultAbi = (JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/out/BunkerVault.sol/BunkerVault.json"), "utf8")) as { abi: Abi }).abi;

const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
]);
const erc20Abi = parseAbi(["function balanceOf(address) view returns (uint256)"]);
const routerAbi = parseAbi([
  "struct ExactInputParams { bytes path; address recipient; uint256 deadline; uint256 amountIn; uint256 amountOutMinimum; }",
  "function exactInput(ExactInputParams params) payable returns (uint256 amountOut)",
  "function refundETH() payable",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
]);

const price = async () =>
  (await publicClient.readContract({ address: deployment.clock, abi: clockAbi, functionName: "quoteStable", args: [ONE_HBAR] })) as bigint;

async function send(label: string, req: { to: Hex; data: Hex; value?: bigint; gas: bigint }): Promise<{ tx: Hex; events: string[] }> {
  const hash = await wallet.sendTransaction({ ...req, account: seller, chain: hederaTestnet });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${hashscanTx(hash)}`);
  const events = parseEventLogs({ abi: clockAbi, logs: receipt.logs }).map((e) => e.eventName);
  log.info(label, { tx: hashscanTx(hash), events });
  return { tx: hash, events };
}

const poke = (label: string) =>
  send(label, { to: deployment.clock, data: encodeFunctionData({ abi: clockAbi, functionName: "poke" }), gas: 300_000n });

async function main(): Promise<void> {
  const drop = Number(process.argv[2] ?? 35) / 100;
  if (!(drop >= 0.3 && drop <= 0.6)) throw new Error("the fall must be 30-60%: the Petrov Switch needs about 29%");
  await requireDawn(d);

  const reserve = await publicClient.readContract({ address: deployment.risk, abi: erc20Abi, functionName: "balanceOf", args: [deployment.pool] });
  const dump = sellToDrop(reserve, drop);
  if (dump > BigInt(MAX_DUMP_HBAR) * ONE_HBAR) throw new Error(`a ${drop * 100}% fall needs ${Number(dump) / 1e8} HBAR, over the ${MAX_DUMP_HBAR} HBAR limit`);
  const startedS = Date.now() / 1000;
  const before = await price();
  log.info("collapse drill", { fall: `${drop * 100}%`, poolHbar: Number(reserve) / 1e8, dumpHbar: Number(dump) / 1e8, usdPerHbar: Number(before) / 1e6 });

  // A fresh anchor first: the Petrov Switch compares against the last observed price, and an old
  // observation is replaced rather than compared against.
  await poke("anchor the price");

  const [[sqrtPriceX96], liquidity] = await Promise.all([
    publicClient.readContract({ address: deployment.pool, abi: poolAbi, functionName: "slot0" }),
    publicClient.readContract({ address: deployment.pool, abi: poolAbi, functionName: "liquidity" }),
  ]);
  const whbarIsToken0 = BigInt(deployment.risk) < BigInt(deployment.stable);
  const expected = amountOut({ sqrtPriceX96, liquidity, fee: deployment.poolFee }, whbarIsToken0, dump);
  const sell = encodeFunctionData({
    abi: routerAbi,
    functionName: "exactInput",
    args: [
      {
        path: encodePacked(["address", "uint24", "address"], [deployment.risk, deployment.poolFee, deployment.stable]),
        recipient: seller.address,
        deadline: BigInt(Math.floor(Date.now() / 1000) + 300),
        amountIn: dump,
        amountOutMinimum: (expected * 97n) / 100n,
      },
    ],
  });
  const dumpTx = await send(`seller dumps ${Number(dump) / 1e8} HBAR on the drill pool`, {
    to: deployment.router,
    data: encodeFunctionData({ abi: routerAbi, functionName: "multicall", args: [[sell, encodeFunctionData({ abi: routerAbi, functionName: "refundETH" })]] }),
    value: dump * WEIBARS_PER_TINYBAR,
    gas: 2_000_000n,
  });
  const after = await price();
  const fall = 1 - Number(after) / Number(before);
  log.info("price after the dump", { usdPerHbar: Number(after) / 1e6, fall: `${(fall * 100).toFixed(1)}%` });

  // Two reads in different consensus seconds: the first marks the jump, the second confirms it.
  // Any report counts as a read, so an agent reacting to the crash may confirm it before we do.
  await poke("first read after the dump");
  await new Promise((r) => setTimeout(r, 5_000));
  await poke("second read");
  const state = await clockState(d);
  if (state !== "Midnight") log.warn("the Clock didn't strike Midnight", { state });

  await record(startedS, { hbar: Number(dump) / 1e8, tx: dumpTx.tx, usdPerHbarBefore: Number(before) / 1e6, usdPerHbarAfter: Number(after) / 1e6 }, fall);
}

/** Follows the Clock back to Dawn, then collects the run from the chain: Clock and vault events, and Chronicle. */
async function record(startedS: number, dump: Record<string, unknown>, fall?: number): Promise<void> {
  const clockEvents = await followClock(d, startedS, MAX_FOLLOW_S, async () => Date.now() / 1000 - startedS > 120 && (await clockState(d)) === "Dawn");

  const endS = Date.now() / 1000;
  const vaultEvents: (ClockEvent & { agent: string })[] = [];
  for (const [bunker, agent] of d.agentOf) {
    for (const l of await d.mirror.logs(bunker, startedS.toFixed(9), endS.toFixed(9))) {
      const e = decodeClockEvent(vaultAbi, d.agentOf, l);
      if (e && (e.name === "Swapped" || e.name === "Held")) vaultEvents.push({ ...e, agent });
    }
  }
  const chronicle = (await d.mirror.messages(topics.chronicle, startedS.toFixed(9), endS.toFixed(9)))
    .map((m) => {
      try {
        return { at: m.timestamp, ...(JSON.parse(m.text) as { type?: string } & Record<string, unknown>) };
      } catch {
        return undefined; // the Agent Kit's own audit lines
      }
    })
    .filter((r): r is { at: string; type: string } => r !== undefined && (r.type === "decision" || r.type === "trade"));

  const trades = chronicle.filter((r) => r.type === "trade") as unknown as { outcome?: string }[];
  const outcome = {
    ...(fall === undefined ? {} : { fall: Number((fall * 100).toFixed(1)) }),
    petrovSwitch: clockEvents.some((e) => e.name === "PetrovSwitch"),
    decisions: chronicle.filter((r) => r.type === "decision").length,
    settled: trades.filter((t) => t.outcome === "settled").length,
    refused: trades.filter((t) => t.outcome === "refused").length,
    held: trades.filter((t) => t.outcome === "held").length,
    settledByState: Object.fromEntries(
      ["Dawn", "Dusk", "Eclipse", "Midnight"].map((s) => [s, vaultEvents.filter((e) => e.name === "Swapped" && e.args.state === s).length]),
    ),
    stateAtEnd: await clockState(d),
  };
  log.info("drill finished", outcome);
  log.info("saved", {
    file: saveRun("collapse", startedS, {
      dump,
      outcome,
      clockEvents,
      vaultEvents,
      chronicle,
    }),
  });
}

const run =
  process.argv[2] === "--record"
    ? () => record(Number(process.argv[3]), { tx: process.argv[4] ?? null, note: "record rebuilt from the chain after the drill" })
    : main;

run().catch((err: unknown) => {
  log.error("drill failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
