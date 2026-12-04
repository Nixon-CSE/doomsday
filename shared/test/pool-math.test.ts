import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { amountOut, sellToDrop, spotValue, swapToPrice } from "../src/pool-math.ts";

// Our drill pool as it opened on testnet (contracts/deployments/drill-pool.json): token0 WHBAR,
// token1 DUSD, full range, 0.15%. HBAR at $0.0479.
const pool = { sqrtPriceX96: 1_733_559_382_317_653_595_958_132_956n, liquidity: 328_208_890n, fee: 1500 };

describe("pool math", () => {
  it("matches SaucerSwap's QuoterV2 to the unit on the same pool state", () => {
    // quoteExactInput(DUSD -> WHBAR, 0.3 DUSD) on testnet returned 600_625_028 for this state.
    assert.equal(amountOut(pool, false, 300_000n), 600_625_028n);
  });

  it("pays less than spot: the fee and the price impact", () => {
    const spot = spotValue(pool, false, 300_000n); // DUSD (token1) to WHBAR (token0)
    const out = amountOut(pool, false, 300_000n);
    assert.ok(out < spot);
    assert.ok(Number(spot - out) / Number(spot) > 0.04, "0.3 DUSD is 4% of this pool's DUSD side");
    // A trade of 0.1% of the pool's HBAR costs the 0.15% fee plus about 0.1% of impact.
    const tinySpot = spotValue(pool, true, 15_000_000n);
    const cost = Number(tinySpot - amountOut(pool, true, 15_000_000n)) / Number(tinySpot);
    assert.ok(cost > 0.0015 && cost < 0.003, `${cost}`);
  });

  it("selling and buying back loses only fees and impact, never gains", () => {
    const hbar = 500_000_000n; // 5 HBAR
    const dusd = amountOut(pool, true, hbar);
    assert.ok(amountOut(pool, false, dusd) < hbar);
  });

  it("returns nothing for nothing", () => {
    assert.equal(amountOut(pool, true, 0n), 0n);
    assert.equal(amountOut({ ...pool, liquidity: 0n }, true, 1_000n), 0n);
  });

  it("sizes a dump that moves a full-range pool's price by the asked fall, less the fee", () => {
    // 150 HBAR of reserve: a 35% fall takes about 24% more HBAR in.
    const reserve = 15_000_000_000n;
    const dump = sellToDrop(reserve, 0.35);
    assert.ok(dump > 3_590_000_000n && dump < 3_610_000_000n, `${dump}`);
    // Run it through the pool's own math: the price falls 35%, give or take the 0.15% fee.
    const l = 328_208_890n;
    const p = 1_733_559_382_317_653_595_958_132_956n;
    const net = (dump * 998_500n) / 1_000_000n;
    const next = (l * 2n ** 96n * p) / (l * 2n ** 96n + net * p);
    const fall = 1 - Number(next * next) / Number(p * p);
    assert.ok(fall > 0.345 && fall < 0.35, `${fall}`);
    assert.throws(() => sellToDrop(reserve, 1), RangeError);
  });

  it("finds the swap that moves the price to a target, either way, and the pool agrees", () => {
    const q96 = 2n ** 96n;
    const priceAfter = (zeroForOne: boolean, amountIn: bigint) => {
      // Run the swap through the pool's own formulas (as in amountOut) and read the new price.
      const net = (amountIn * (1_000_000n - 1500n)) / 1_000_000n;
      const l = pool.liquidity;
      const p = pool.sqrtPriceX96;
      const next = zeroForOne ? (l * q96 * p) / (l * q96 + net * p) : p + (net * q96) / l;
      return Number(next * next) / Number(p * p);
    };
    for (const factor of [2.06, 1.1, 0.83, 0.5]) {
      const { zeroForOne, amountIn } = swapToPrice(pool, factor);
      assert.equal(zeroForOne, factor < 1);
      assert.ok(Math.abs(priceAfter(zeroForOne, amountIn) / factor - 1) < 1e-6, `${factor}`);
    }
    // Doubling this pool's HBAR price takes about 3 DUSD in: its DUSD side grows by sqrt(2.06).
    const up = swapToPrice(pool, 2.06).amountIn;
    assert.ok(up > 3_100_000n && up < 3_200_000n, `${up}`);
    assert.throws(() => swapToPrice(pool, 0), RangeError);
  });
});
