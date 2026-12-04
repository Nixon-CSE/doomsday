/**
 * Exact-input swap output on a SaucerSwap V2 (Uniswap V3) pool, from its current price and active
 * liquidity: the same arithmetic the pool runs (SqrtPriceMath, rounding against the trader). It's
 * exact while the trade stays inside the current liquidity range, which on a full-range pool is
 * every trade. SaucerSwap's QuoterV2 can't stand in for this on Hedera: it simulates by receiving
 * the output token, and it isn't associated with every token (HTS).
 */
export interface PoolState {
  sqrtPriceX96: bigint;
  liquidity: bigint;
  /** In hundredths of a basis point, as the pool stores it: 1500 is 0.15%. */
  fee: number;
}

const Q96 = 2n ** 96n;
const FEE_DENOMINATOR = 1_000_000n;

const ceilDiv = (a: bigint, b: bigint): bigint => (a + b - 1n) / b;

/** `zeroForOne`: token0 in, token1 out (the price falls). */
export function amountOut(pool: PoolState, zeroForOne: boolean, amountIn: bigint): bigint {
  const { sqrtPriceX96: p, liquidity: l } = pool;
  if (amountIn <= 0n || l === 0n || p === 0n) return 0n;
  const net = (amountIn * (FEE_DENOMINATOR - BigInt(pool.fee))) / FEE_DENOMINATOR;

  if (zeroForOne) {
    // getNextSqrtPriceFromAmount0RoundingUp, then getAmount1Delta rounding down.
    const next = ceilDiv(l * Q96 * p, l * Q96 + net * p);
    return (l * (p - next)) / Q96;
  }
  // getNextSqrtPriceFromAmount1RoundingDown, then getAmount0Delta rounding down.
  const next = p + (net * Q96) / l;
  return (l * Q96 * (next - p)) / next / p;
}

/** The pool's spot value of `amount` of token0 in token1 units, or the reverse. */
export function spotValue(pool: PoolState, token0In: boolean, amount: bigint): bigint {
  const p2 = pool.sqrtPriceX96 * pool.sqrtPriceX96;
  return token0In ? (amount * p2) / (Q96 * Q96) : (amount * Q96 * Q96) / p2;
}

/**
 * How much of a token to sell into a full-range pool holding `reserve` of it to push its price down
 * by `drop` (0.35 is 35%). Inside one range, price goes as the square of the reserve ratio, so the
 * reserve has to grow by 1/sqrt(1 - drop). The pool's fee makes the real fall a touch smaller.
 */
export function sellToDrop(reserve: bigint, drop: number): bigint {
  if (!(drop > 0 && drop < 1)) throw new RangeError("drop must be between 0 and 1");
  return BigInt(Math.ceil(Number(reserve) * (1 / Math.sqrt(1 - drop) - 1)));
}

/**
 * The swap that moves a full-range pool's price (token1 per token0) by `factor`: 1.2 is up 20%.
 * Up means token1 in; down means token0 in. Inverts the pool's own SqrtPriceMath, fee included,
 * so the price lands on target to within rounding. Exact while the price stays in range.
 */
export function swapToPrice(pool: PoolState, factor: number): { zeroForOne: boolean; amountIn: bigint } {
  if (!(factor > 0)) throw new RangeError("factor must be positive");
  const { sqrtPriceX96: p, liquidity: l } = pool;
  // sqrt(factor) at 1e12 precision keeps the target exact to far below a tick.
  const target = (p * BigInt(Math.round(Math.sqrt(factor) * 1e12))) / 1_000_000_000_000n;
  const gross = (net: bigint) => ceilDiv(net * FEE_DENOMINATOR, FEE_DENOMINATOR - BigInt(pool.fee));
  if (target >= p) return { zeroForOne: false, amountIn: gross(ceilDiv(l * (target - p), Q96)) };
  return { zeroForOne: true, amountIn: gross(ceilDiv(l * Q96 * (p - target), p * target)) };
}
