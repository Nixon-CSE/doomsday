import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseToolResult } from "../src/agent.ts";
import { sizeTrade } from "../src/plugin.ts";

import { amountOut } from "@doomsday/shared";

const HBAR = 100_000_000n;
// The drill pool as it opened: token0 WHBAR, token1 DUSD, HBAR at $0.0479.
const pool = { sqrtPriceX96: 1_733_559_382_317_653_595_958_132_956n, liquidity: 328_208_890n, fee: 1500 };
const base = { perTradeCap: 500_000n, heldRisk: 15n * HBAR, pool, stableIsToken0: false };

describe("sizeTrade", () => {
  it("buys the asked size with a floor 3% under the pool's own quote, impact included", () => {
    const { amountIn, minOut } = sizeTrade({ ...base, side: "buy", usd: 0.3 });
    assert.equal(amountIn, 300_000n);
    assert.equal(minOut, (600_625_028n * 9_700n) / 10_000n); // the quoter's 6.006 HBAR, less 3%
  });

  it("clamps an oversized buy to the vault's per-trade cap", () => {
    assert.equal(sizeTrade({ ...base, side: "buy", usd: 500 }).amountIn, 500_000n);
  });

  it("sizes a sell in HBAR at the spot price, and floors it on the pool's quote", () => {
    const { amountIn, minOut } = sizeTrade({ ...base, side: "sell", usd: 0.3 });
    assert.ok(amountIn > 6n * HBAR && amountIn < 7n * HBAR, `${amountIn}`); // $0.30 at $0.0479
    assert.equal(minOut, (amountOut(pool, true, amountIn) * 9_700n) / 10_000n);
  });

  it("never sells more HBAR than the vault holds", () => {
    const { amountIn } = sizeTrade({ ...base, side: "sell", usd: 0.5, heldRisk: 3n * HBAR });
    assert.equal(amountIn, 3n * HBAR);
  });

  it("refuses sells with nothing to sell, a missing pool, and dust", () => {
    assert.throws(() => sizeTrade({ ...base, side: "sell", usd: 0.1, heldRisk: 0n }), /no HBAR/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usd: 0.1, pool: { ...pool, liquidity: 0n } }), /pool/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usd: 0 }), /positive/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usd: Number.NaN }), /positive/);
    assert.throws(() => sizeTrade({ ...base, side: "buy", usd: 0.0000001 }), /too small/);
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
