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
import { REPO_ROOT, amountOut, hashscanTx, loadEnv, operatorEnv, privateKeyHex, spotValue, swapToPrice } from "@doomsday/shared";
import { type Address, type Hex, createWalletClient, encodeFunctionData, encodePacked, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
import { clockState, drill, followToDawn, postItem, requireDawn, saveRun } from "./run.ts";

const STEP_S = 60; // one hour of the real day per minute
const MIN_MOVE = 0.01; // hours that barely moved are skipped: a swap costs gas
const HEADLINE =
  "HBAR Foundation: Archax and Ownera tokenize BlackRock's $22.3B ICS US Treasury money market fund on Hedera, bringing the world's largest asset manager on-chain";
const WHBAR_HELPER = "0x000000000000000000000000000000000050a8a7" as const; // wraps HBAR for the caller

const env = loadEnv(
  operatorEnv.extend({
    MIRAGE_PRIVATE_KEY_HEX: privateKeyHex,
    HERALD_URL: z.url().default("http://localhost:4021"),
    HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
  }),
);
const d = drill("replay", env.HEDERA_JSON_RPC, env.HEDERA_MIRROR);
const { deployment, publicClient, clockAbi, vaultAbi, log } = d;
const market = privateKeyToAccount(`0x${env.HEDERA_PRIVATE_KEY_HEX}`);
const wallet = createWalletClient({ account: market, chain: hederaTestnet, transport: http(env.HEDERA_JSON_RPC) });

const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
]);
const erc20Abi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address,address) view returns (uint256)",
  "function approve(address,uint256) returns (bool)",
]);
const routerAbi = parseAbi([
  "struct ExactInputParams { bytes path; address recipient; uint256 deadline; uint256 amountIn; uint256 amountOutMinimum; }",
  "function exactInput(ExactInputParams params) payable returns (uint256 amountOut)",
]);

const whbarIsToken0 = BigInt(deployment.risk) < BigInt(deployment.stable);
const [token0, token1] = whbarIsToken0 ? [deployment.risk, deployment.stable] : [deployment.stable, deployment.risk];

async function pool() {
  const [[sqrtPriceX96], liquidity] = await Promise.all([
    publicClient.readContract({ address: deployment.pool, abi: poolAbi, functionName: "slot0" }),
    publicClient.readContract({ address: deployment.pool, abi: poolAbi, functionName: "liquidity" }),
  ]);
  return { sqrtPriceX96, liquidity, fee: deployment.poolFee };
}

/** HBAR in dollars at the pool's spot price. */
const usdPerHbar = async () => Number(spotValue(await pool(), whbarIsToken0, 100_000_000n)) / 1e6;

async function send(label: string, to: Address, data: Hex, value?: bigint): Promise<Hex> {
  const gas = await publicClient
    .estimateGas({ account: market.address, to, data, ...(value ? { value } : {}) })
    .then((g) => (g * 125n) / 100n)
    .catch(() => 1_000_000n);
  const hash = await wallet.sendTransaction({ to, data, gas, account: market, chain: hederaTestnet, ...(value ? { value } : {}) });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${hashscanTx(hash)}`);
  return hash;
}

async function approve(token: Address, amount: bigint): Promise<void> {
  const allowance = await publicClient.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [market.address, deployment.router] });
  if (allowance >= amount) return;
  await send("approve the router", token, encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [deployment.router, amount] }));
}

const poke = () => send("poke", deployment.clock, encodeFunctionData({ abi: clockAbi, functionName: "poke" }));

/** One outside-market swap that moves the pool's HBAR price to `targetUsd`, or nothing if it's already there. */
async function moveTo(targetUsd: number): Promise<{ beforeUsd: number; afterUsd: number; tx?: Hex }> {
  const state = await pool();
  const beforeUsd = Number(spotValue(state, whbarIsToken0, 100_000_000n)) / 1e6;
  const factor = targetUsd / beforeUsd;
  if (Math.abs(factor - 1) < MIN_MOVE) return { beforeUsd, afterUsd: beforeUsd };

  // The pool prices token1 per token0: that's dollars per HBAR when WHBAR sorts first.
  const { zeroForOne, amountIn } = swapToPrice(state, whbarIsToken0 ? factor : 1 / factor);
  const [tokenIn, tokenOut] = zeroForOne ? [token0, token1] : [token1, token0];
  if (tokenIn === deployment.risk) {
    const held = await publicClient.readContract({ address: deployment.risk, abi: erc20Abi, functionName: "balanceOf", args: [market.address] });
    if (held < amountIn) {
      await send("wrap HBAR", WHBAR_HELPER, encodeFunctionData({ abi: parseAbi(["function deposit() payable"]), functionName: "deposit" }), (amountIn - held) * 10_000_000_000n);
    }
  }
  const tx = await send(
    "market swap",
    deployment.router,
    encodeFunctionData({
      abi: routerAbi,
      functionName: "exactInput",
      args: [
        {
          path: encodePacked(["address", "uint24", "address"], [tokenIn, deployment.poolFee, tokenOut]),
          recipient: market.address,
          deadline: BigInt(Math.floor(Date.now() / 1000) + 300),
          amountIn,
          amountOutMinimum: (amountOut(state, zeroForOne, amountIn) * 97n) / 100n,
        },
      ],
    }),
  );
  return { beforeUsd, afterUsd: await usdPerHbar(), tx };
}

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
  const baseUsd = await usdPerHbar();
  const booksBefore = await books();
  // Enough allowance for the whole path in either direction; the pump needs about 3.2 DUSD.
  await approve(deployment.stable, 50_000_000n);
  await approve(deployment.risk, 200n * 100_000_000n);
  await poke();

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
      const step = await moveTo(targetUsd);
      await poke();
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
    endUsd: await usdPerHbar(),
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
