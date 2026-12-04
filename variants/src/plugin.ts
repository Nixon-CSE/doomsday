import { BaseTool, type Context, type Plugin } from "@hashgraph/hedera-agent-kit";
import { type PoolState, amountOut, spotValue } from "@doomsday/shared";

import {
  type Abi,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
  decodeErrorResult,
  encodeFunctionData,
  parseAbi,
  parseEventLogs,
} from "viem";
import { z } from "zod";

export const BUNKER_SWAP_TOOL = "bunker_swap_tool";

const SLIPPAGE_BPS = 300n;
const SWAP_GAS = 2_000_000n;
const USD_UNIT = 1_000_000; // the stable token (DUSD) has 6 decimals

const swapParams = z.object({
  side: z.enum(["buy", "sell"]).describe("buy: dollars into HBAR. sell: HBAR into dollars."),
  usd: z.number().positive().describe("Trade size in US dollars."),
  basisItemIds: z.array(z.number().int().positive()).max(10).describe("Herald item ids this decision rests on."),
  reason: z.string().min(1).max(280).describe("One or two sentences: why."),
});
type SwapParams = z.infer<typeof swapParams>;

// Amounts stay decimal strings until the transaction is built: the audit hook serialises params.
interface Normalised extends SwapParams {
  tokenIn: Address;
  amountIn: string;
  minOut: string;
}

export interface SwapOutcome {
  txHash: Hex;
  outcome: "settled" | "held" | "refused";
  amountOut?: string;
  reason?: string;
}

export interface BunkerDeps {
  vault: Address;
  clock: Address;
  /** The drill dollar (DUSD) and WHBAR, as the Clock names them. */
  stable: Address;
  risk: Address;
  pool: Address;
  poolFee: number;
  vaultAbi: Abi;
  clockAbi: Abi;
  publicClient: PublicClient;
  wallet: WalletClient;
  mirrorUrl: string;
}

const POOL_ABI = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
]);

const ERC20_BALANCE = [
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

/**
 * The agent's only trade tool: a swap through its own Bunker. There is no tool that reaches the
 * router, so "trade around Doomsday" isn't something the agent can even ask for. The Clock and
 * the vault decide on-chain whether the swap happens.
 */
export class BunkerSwapTool extends BaseTool<SwapParams, Normalised> {
  method = BUNKER_SWAP_TOOL;
  name = "Bunker swap";
  description =
    "Swap between dollars and HBAR through your own Bunker vault on Hedera. The Doomsday Clock may refuse or hold the trade.";
  parameters = swapParams;

  constructor(private readonly deps: BunkerDeps) {
    super();
  }

  async normalizeParams(params: SwapParams): Promise<Normalised> {
    const p = swapParams.parse(params);
    const { publicClient, vault, clock, stable, risk, pool, poolFee, vaultAbi, clockAbi } = this.deps;
    const v = (functionName: string) => publicClient.readContract({ address: vault, abi: vaultAbi, functionName }) as Promise<bigint>;
    const c = (functionName: string) => publicClient.readContract({ address: clock, abi: clockAbi, functionName }) as Promise<bigint | number>;
    const [perTradeCap, heldRisk, [sqrtPriceX96], liquidity, state, windowStart, base, exited, holdings, window, paceBps] =
      await Promise.all([
        v("perTradeCap"),
        publicClient.readContract({ address: risk, abi: ERC20_BALANCE, functionName: "balanceOf", args: [vault] }),
        publicClient.readContract({ address: pool, abi: POOL_ABI, functionName: "slot0" }),
        publicClient.readContract({ address: pool, abi: POOL_ABI, functionName: "liquidity" }),
        c("state"),
        v("exitWindowStart"),
        v("exitBase"),
        v("exitedInWindow"),
        v("holdingsValue"),
        c("exitWindow"),
        c("exitPaceBps"),
      ]);

    const limit = tradeLimit({
      side: p.side,
      state: Number(state),
      perTradeCap,
      exit: { windowStart, base, exited, holdings, window: BigInt(window), paceBps: BigInt(paceBps) },
      nowS: BigInt(Math.floor(Date.now() / 1000)),
    });
    const { amountIn, minOut } = sizeTrade({
      side: p.side,
      usd: p.usd,
      perTradeCap: limit,
      heldRisk,
      pool: { sqrtPriceX96, liquidity, fee: poolFee },
      stableIsToken0: BigInt(stable) < BigInt(risk),
    });
    return {
      ...p,
      tokenIn: p.side === "buy" ? stable : risk,
      amountIn: amountIn.toString(),
      minOut: minOut.toString(),
    };
  }

  async coreAction(n: Normalised): Promise<{ to: Address; data: Hex }> {
    return {
      to: this.deps.vault,
      data: encodeFunctionData({
        abi: this.deps.vaultAbi,
        functionName: "swap",
        args: [n.tokenIn, BigInt(n.amountIn), BigInt(n.minOut)],
      }),
    };
  }

  override async secondaryAction(request: { to: Address; data: Hex }): Promise<ToolResult> {
    const { wallet, publicClient } = this.deps;
    // Fixed gas: estimation reverts on a refusal, and a refusal must still be mined to be evidence.
    const txHash = await wallet.sendTransaction({ ...request, gas: SWAP_GAS, account: wallet.account!, chain: wallet.chain });
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

    if (receipt.status === "success") {
      const events = parseEventLogs({ abi: this.deps.vaultAbi, logs: receipt.logs });
      const swapped = events.find((e) => e.eventName === "Swapped");
      if (swapped) {
        const amountOut = String((swapped.args as { amountOut: bigint }).amountOut);
        return result({ txHash, outcome: "settled", amountOut }, `Swap settled (${txHash}).`);
      }
      const held = events.find((e) => e.eventName === "Held");
      const reason = held ? `Held(${String((held.args as { reason: number }).reason)})` : "no swap";
      return result({ txHash, outcome: "held", reason }, `Swap held by the Doomsday Clock (${txHash}).`);
    }

    const reason = await this.revertReason(txHash);
    return result({ txHash, outcome: "refused", reason }, `Swap refused: ${reason} (${txHash}).`);
  }

  override async handleError(error: unknown): Promise<{ raw: { error: string }; humanMessage: string }> {
    const message = error instanceof Error ? error.message : String(error);
    return { raw: { error: message }, humanMessage: `Swap not sent: ${message}` };
  }

  /** The relay doesn't return revert data in receipts; the mirror node does, a few seconds later. */
  private async revertReason(txHash: Hex): Promise<string> {
    for (let attempt = 0; attempt < 8; attempt++) {
      const res = await fetch(`${this.deps.mirrorUrl}/api/v1/contracts/results/${txHash}`);
      if (res.ok) {
        const body = (await res.json()) as { error_message?: Hex };
        if (body.error_message && body.error_message !== "0x") {
          try {
            const e = decodeErrorResult({ abi: this.deps.vaultAbi, data: body.error_message });
            return `${e.errorName}(${(e.args ?? []).map(String).join(", ")})`;
          } catch {
            return body.error_message;
          }
        }
      }
      await new Promise((r) => setTimeout(r, 1_500));
    }
    return "unknown revert";
  }
}

/** The kit's audit hook reads `raw.transactionId` and `raw.status`; the rest is ours. */
interface ToolResult {
  raw: SwapOutcome & { transactionId: Hex; status: string };
  humanMessage: string;
}

function result(outcome: SwapOutcome, humanMessage: string): ToolResult {
  const status = outcome.outcome === "settled" ? "SETTLED" : outcome.outcome === "held" ? `HELD ${outcome.reason}` : `REFUSED ${outcome.reason}`;
  return { raw: { ...outcome, transactionId: outcome.txHash, status }, humanMessage };
}

// IDoomsdayClock.State, and the vault's own rules for it (BunkerVault._check).
const DUSK = 1;
const ECLIPSE = 2;
const DUSK_CAP_BPS = 2_500n;
const PACE_HEADROOM_BPS = 9_500n; // the price can drift between this read and the trade landing

/**
 * The largest trade the vault would accept right now, so an agent sizes within the Clock's rules
 * instead of being refused for size alone: a quarter of the cap for buys at Dusk, and what's left
 * of the exit pace for sells in Eclipse. Where the Clock refuses the trade outright (Midnight, buys
 * in Eclipse, a spent exit pace), the size is left alone: that refusal is the Clock's to make, on-chain.
 */
export function tradeLimit(i: {
  side: "buy" | "sell";
  state: number;
  perTradeCap: bigint;
  exit: { windowStart: bigint; base: bigint; exited: bigint; holdings: bigint; window: bigint; paceBps: bigint };
  nowS: bigint;
}): bigint {
  if (i.side === "buy" && i.state === DUSK) return (i.perTradeCap * DUSK_CAP_BPS) / 10_000n;
  if (i.side === "sell" && i.state === ECLIPSE) {
    const fresh = i.nowS >= i.exit.windowStart + i.exit.window;
    const base = fresh ? i.exit.holdings : i.exit.base;
    const left = (base * i.exit.paceBps) / 10_000n - (fresh ? 0n : i.exit.exited);
    if (left <= 0n) return i.perTradeCap;
    const paced = (left * PACE_HEADROOM_BPS) / 10_000n;
    return paced < i.perTradeCap ? paced : i.perTradeCap;
  }
  return i.perTradeCap;
}

/**
 * Turns "buy/sell about N dollars" into exact amounts. Pure, so it's unit-tested.
 * - The size is clamped to the vault's per-trade cap; anything larger would only be refused.
 * - A sell never asks for more HBAR than the vault holds.
 * - minOut is 3% under what the pool itself would pay for this size, price impact included, so a
 *   thin pool doesn't turn every trade into a slippage revert.
 */
export function sizeTrade(i: {
  side: "buy" | "sell";
  usd: number;
  perTradeCap: bigint;
  heldRisk: bigint;
  pool: PoolState;
  stableIsToken0: boolean;
}): { amountIn: bigint; minOut: bigint } {
  if (i.pool.sqrtPriceX96 <= 0n || i.pool.liquidity <= 0n) throw new Error("pool price unavailable");
  if (!Number.isFinite(i.usd) || i.usd <= 0) throw new Error("trade size must be positive");
  const wanted = BigInt(Math.round(i.usd * USD_UNIT));
  const usd = wanted < i.perTradeCap ? wanted : i.perTradeCap;

  let amountIn = usd;
  if (i.side === "sell") {
    const wantedRisk = spotValue(i.pool, i.stableIsToken0, usd);
    amountIn = wantedRisk < i.heldRisk ? wantedRisk : i.heldRisk;
    if (amountIn === 0n) throw new Error("no HBAR to sell");
  }
  // Token0 in means the price falls: that's the stable side for a buy when it sorts first.
  const zeroForOne = (i.side === "buy") === i.stableIsToken0;
  const minOut = (amountOut(i.pool, zeroForOne, amountIn) * (10_000n - SLIPPAGE_BPS)) / 10_000n;
  if (amountIn === 0n || minOut === 0n) throw new Error("trade too small");
  return { amountIn, minOut };
}

export function doomsdayPlugin(deps: BunkerDeps): Plugin {
  return {
    name: "doomsday-plugin",
    version: "0.1.0",
    description: "Trades through a Doomsday Bunker vault, under the Doomsday Clock.",
    tools: (_context: Context) => [new BunkerSwapTool(deps)],
  };
}


