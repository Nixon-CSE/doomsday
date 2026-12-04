/** BunkerVault's own trading rules, mirrored so callers can size trades the vault will accept. */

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
