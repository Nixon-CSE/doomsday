import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseToolResult } from "../src/agent.ts";
import { sizeTrade } from "../src/plugin.ts";

const HBAR = 100_000_000n;
const base = { perTradeCap: 2_000_000n, usdcPerHbar: 50_000n, heldWhbar: 10n * HBAR }; // 1 HBAR = $0.05

describe("sizeTrade", () => {
  it("buys the asked size under the cap, with a 3% floor", () => {
    const { amountIn, minOut } = sizeTrade({ ...base, side: "buy", usdc: 1 });
    assert.equal(amountIn, 1_000_000n);
    assert.equal(minOut, (20n * HBAR * 9_700n) / 10_000n); // $1 buys 20 HBAR
  });

  it("clamps an oversized buy to the vault's per-trade cap", () => {
    assert.equal(sizeTrade({ ...base, side: "buy", usdc: 500 }).amountIn, 2_000_000n);
  });

  it("never sells more HBAR than the vault holds", () => {
    const { amountIn } = sizeTrade({ ...base, side: "sell", usdc: 2, heldWhbar: 3n * HBAR });
    assert.equal(amountIn, 3n * HBAR);
  });

  it("refuses sells with nothing to sell, missing prices and dust", () => {
    assert.throws(() => sizeTrade({ ...base, side: "sell", usdc: 1, heldWhbar: 0n }), /no HBAR/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usdc: 1, usdcPerHbar: 0n }), /price/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usdc: 0 }), /positive/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usdc: Number.NaN }), /positive/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usdc: 0.0000001 }), /too small/);
  });
});

describe("parseToolResult", () => {
  it("reads the kit's wrapped result, as an object or a JSON string", () => {
    const raw = { raw: { txHash: "0xab", outcome: "held", reason: "Held(1)", transactionId: "0xab", status: "HELD" } };
    const want = { txHash: "0xab", outcome: "held", reason: "Held(1)" };
    assert.deepEqual(parseToolResult(raw), want);
    assert.deepEqual(parseToolResult(JSON.stringify(raw)), want);
  });

  it("surfaces tool errors and unknown shapes as errors", () => {
    assert.deepEqual(parseToolResult({ raw: { error: "no HBAR to sell" } }), { error: "no HBAR to sell" });
    assert.match((parseToolResult({ something: 1 }) as { error: string }).error, /unexpected/);
  });
});
