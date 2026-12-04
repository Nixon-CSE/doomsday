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
