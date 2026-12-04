/**
 * The outside market in a drill: a labelled account (the operator) that moves the drill pool's
 * price with ordinary SaucerSwap trades, the way the rest of the world would. It isn't a Bunker and
 * the Clock doesn't know it; it only changes what the pool says HBAR is worth.
 */
import { amountOut, hashscanTx, spotValue, swapToPrice } from "@doomsday/shared";
import { type Address, type Hex, createWalletClient, encodeFunctionData, encodePacked, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import type { Drill } from "./run.ts";

const WHBAR_HELPER = "0x000000000000000000000000000000000050a8a7" as const; // wraps HBAR for the caller
const WEIBARS_PER_TINYBAR = 10_000_000_000n;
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

export interface Market {
  account: Address;
  /** HBAR in dollars at the pool's spot price. */
  usdPerHbar(): Promise<number>;
  /** One swap that moves the price to `targetUsd`; nothing if it's within `minMove` already. */
  moveTo(targetUsd: number, minMove?: number): Promise<{ beforeUsd: number; afterUsd: number; tx?: Hex }>;
  /** The Clock's permissionless price read. */
  poke(): Promise<Hex>;
}

export function market(d: Drill, keyHex: string, rpc: string): Market {
  const { deployment, publicClient } = d;
  const account = privateKeyToAccount(`0x${keyHex}`);
  const wallet = createWalletClient({ account, chain: hederaTestnet, transport: http(rpc) });
  const whbarIsToken0 = BigInt(deployment.risk) < BigInt(deployment.stable);
  const [token0, token1] = whbarIsToken0 ? [deployment.risk, deployment.stable] : [deployment.stable, deployment.risk];

  const pool = async () => {
    const [[sqrtPriceX96], liquidity] = await Promise.all([
      publicClient.readContract({ address: deployment.pool, abi: poolAbi, functionName: "slot0" }),
      publicClient.readContract({ address: deployment.pool, abi: poolAbi, functionName: "liquidity" }),
    ]);
    return { sqrtPriceX96, liquidity, fee: deployment.poolFee };
  };
  const usdPerHbar = async () => Number(spotValue(await pool(), whbarIsToken0, 100_000_000n)) / 1e6;

  /**
   * The price once our trade shows. The relay answers calls from the mirror node, a few seconds
   * behind consensus, so a read right after the receipt can still be the old price.
   */
  async function priceAfter(before: bigint): Promise<number> {
    for (let i = 0; i < 15; i++) {
      const state = await pool();
      if (state.sqrtPriceX96 !== before) return Number(spotValue(state, whbarIsToken0, 100_000_000n)) / 1e6;
      await new Promise((r) => setTimeout(r, 1_000));
    }
    throw new Error("the pool price didn't change after our swap");
  }

  async function send(label: string, to: Address, data: Hex, value?: bigint): Promise<Hex> {
    const gas = await publicClient
      .estimateGas({ account: account.address, to, data, ...(value ? { value } : {}) })
      .then((g) => (g * 125n) / 100n)
      .catch(() => 1_000_000n);
    const hash = await wallet.sendTransaction({ to, data, gas, account, chain: hederaTestnet, ...(value ? { value } : {}) });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error(`${label} reverted: ${hashscanTx(hash)}`);
    return hash;
  }

  async function ensure(token: Address, amount: bigint): Promise<void> {
    const allowance = await publicClient.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [account.address, deployment.router] });
    if (allowance < amount) {
      await send("approve the router", token, encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [deployment.router, amount * 10n] }));
    }
    if (token !== deployment.risk) return; // DUSD: the operator is the treasury
    const held = await publicClient.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [account.address] });
    if (held < amount) {
      await send("wrap HBAR", WHBAR_HELPER, encodeFunctionData({ abi: parseAbi(["function deposit() payable"]), functionName: "deposit" }), (amount - held) * WEIBARS_PER_TINYBAR);
    }
  }

  async function moveTo(targetUsd: number, minMove = 0.01) {
    const state = await pool();
    const beforeUsd = Number(spotValue(state, whbarIsToken0, 100_000_000n)) / 1e6;
    const factor = targetUsd / beforeUsd;
    if (Math.abs(factor - 1) < minMove) return { beforeUsd, afterUsd: beforeUsd };

    // The pool prices token1 per token0: that's dollars per HBAR when WHBAR sorts first.
    const { zeroForOne, amountIn } = swapToPrice(state, whbarIsToken0 ? factor : 1 / factor);
    const [tokenIn, tokenOut] = zeroForOne ? [token0, token1] : [token1, token0];
    await ensure(tokenIn, amountIn);
    const tx = await send(
      "market swap",
      deployment.router,
      encodeFunctionData({
        abi: routerAbi,
        functionName: "exactInput",
        args: [
          {
            path: encodePacked(["address", "uint24", "address"], [tokenIn, deployment.poolFee, tokenOut]),
            recipient: account.address,
            deadline: BigInt(Math.floor(Date.now() / 1000) + 300),
            amountIn,
            amountOutMinimum: (amountOut(state, zeroForOne, amountIn) * 97n) / 100n,
          },
        ],
      }),
    );
    return { beforeUsd, afterUsd: await priceAfter(state.sqrtPriceX96), tx };
  }

  const poke = () => send("poke", deployment.clock, encodeFunctionData({ abi: d.clockAbi, functionName: "poke" }));

  return { account: account.address, usdPerHbar, moveTo, poke };
}
