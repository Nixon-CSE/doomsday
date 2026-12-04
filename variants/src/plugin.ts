import { BaseTool, type Context, type Plugin } from "@hashgraph/hedera-agent-kit";

import {
  type Abi,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
  decodeErrorResult,
  encodeFunctionData,
  parseEventLogs,
} from "viem";
import { z } from "zod";

export const BUNKER_SWAP_TOOL = "bunker_swap_tool";

const SLIPPAGE_BPS = 300n;
const SWAP_GAS = 2_000_000n;
const ONE_HBAR = 100_000_000n; // tinybars; WHBAR has 8 decimals
const USDC_UNIT = 1_000_000;

const swapParams = z.object({
  side: z.enum(["buy", "sell"]).describe("buy: USDC into HBAR. sell: HBAR into USDC."),
  usdc: z.number().positive().describe("Trade size in USDC."),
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
  usdc: Address;
  whbar: Address;
  vaultAbi: Abi;
  clockAbi: Abi;
  publicClient: PublicClient;
  wallet: WalletClient;
  mirrorUrl: string;
}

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
    "Swap between USDC and HBAR through your own Bunker vault on Hedera. The Doomsday Clock may refuse or hold the trade.";
  parameters = swapParams;

  constructor(private readonly deps: BunkerDeps) {
    super();
  }

  async normalizeParams(params: SwapParams): Promise<Normalised> {
    const p = swapParams.parse(params);
    const { publicClient, vault, clock, whbar, vaultAbi, clockAbi } = this.deps;
    const [perTradeCap, usdcPerHbar, heldWhbar] = (await Promise.all([
      publicClient.readContract({ address: vault, abi: vaultAbi, functionName: "perTradeCap" }),
      publicClient.readContract({ address: clock, abi: clockAbi, functionName: "quoteStable", args: [ONE_HBAR] }),
      publicClient.readContract({ address: whbar, abi: ERC20_BALANCE, functionName: "balanceOf", args: [vault] }),
    ])) as [bigint, bigint, bigint];

    const { amountIn, minOut } = sizeTrade({ side: p.side, usdc: p.usdc, perTradeCap, usdcPerHbar, heldWhbar });
    return {
      ...p,
      tokenIn: p.side === "buy" ? this.deps.usdc : whbar,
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

/**
 * Turns "buy/sell about N USDC" into exact amounts. Pure, so it's unit-tested.
 * - The size is clamped to the vault's per-trade cap; anything larger would only be refused.
 * - A sell never asks for more HBAR than the vault holds.
 * - minOut allows 3% slippage from the pool's spot price.
 */
export function sizeTrade(i: {
  side: "buy" | "sell";
  usdc: number;
  perTradeCap: bigint;
  usdcPerHbar: bigint;
  heldWhbar: bigint;
}): { amountIn: bigint; minOut: bigint } {
  if (i.usdcPerHbar <= 0n) throw new Error("pool price unavailable");
  if (!Number.isFinite(i.usdc) || i.usdc <= 0) throw new Error("trade size must be positive");
  const wanted = BigInt(Math.round(i.usdc * USDC_UNIT));
  const usdcAmount = wanted < i.perTradeCap ? wanted : i.perTradeCap;

  let amountIn: bigint;
  let expectedOut: bigint;
  if (i.side === "buy") {
    amountIn = usdcAmount;
    expectedOut = (usdcAmount * ONE_HBAR) / i.usdcPerHbar;
  } else {
    const wantedHbar = (usdcAmount * ONE_HBAR) / i.usdcPerHbar;
    amountIn = wantedHbar < i.heldWhbar ? wantedHbar : i.heldWhbar;
    if (amountIn === 0n) throw new Error("no HBAR to sell");
    expectedOut = (amountIn * i.usdcPerHbar) / ONE_HBAR;
  }
  const minOut = (expectedOut * (10_000n - SLIPPAGE_BPS)) / 10_000n;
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


