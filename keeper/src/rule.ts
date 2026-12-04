/**
 * When the keeper should call the Clock's `poke()`. Reading the pool costs nothing; a poke costs
 * gas, so the keeper pokes only when it changes something:
 *
 *   jump     the pool has moved past the Petrov threshold since the Clock last looked: the first
 *            read marks the jump
 *   confirm  a jump is pending: a read in a later second confirms it (Midnight) or clears it
 *   refresh  the Clock's last reading is getting old. Past `maxPriceAge` it would be replaced rather
 *            than compared against, and a crash in a quiet spell would go unseen
 */
export type KeeperAction = "jump" | "confirm" | "refresh";

export interface ClockReading {
  /** The pool's current tick, and the tick the Clock last accepted, and when. */
  tick: number;
  lastTick: number;
  lastTickAt: number;
  /** When the Clock first saw an unconfirmed jump (0 if none). */
  jumpSeenAt: number;
  petrovTicks: number;
  maxPriceAge: number;
}

export interface KeeperTiming {
  nowS: number;
  /** Refresh once the reading is this old: comfortably inside maxPriceAge. */
  refreshAfterS: number;
  /** Seconds after a marked jump before confirming: the Clock needs a later consensus second. */
  confirmAfterS: number;
}

export function keeperAction(c: ClockReading, t: KeeperTiming): KeeperAction | null {
  if (c.jumpSeenAt > 0) return t.nowS >= c.jumpSeenAt + t.confirmAfterS ? "confirm" : null;
  const age = t.nowS - c.lastTickAt;
  // A jump against a reading past maxPriceAge would only re-anchor: refreshing is all a poke can do.
  if (Math.abs(c.tick - c.lastTick) > c.petrovTicks) return age > c.maxPriceAge ? "refresh" : "jump";
  return age > t.refreshAfterS ? "refresh" : null;
}
