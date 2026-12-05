/** Every themed word on screen gets its plain meaning next to it (docs/UX.md). */
import type { Trade } from "./hedera";
import type { State } from "./states";

export const MEANING: Record<State, string> = {
  Dawn: "normal trading",
  Dusk: "caution: risky trades capped at a quarter",
  Eclipse: "exits only, paced the same for everyone",
  Midnight: "halted: nothing trades",
};

/** Minutes past 11 on the dial: the distance to 12 is the state (DECISIONS 025). */
export const DIAL_MINUTE: Record<State, number> = { Dawn: 45, Dusk: 53, Eclipse: 57, Midnight: 60 };

/** How open the iris at the Clock's core stands: wide at Dawn, cracked for paced exits, shut at Midnight. */
export const APERTURE: Record<State, number> = { Dawn: 1, Dusk: 0.5, Eclipse: 0.15, Midnight: 0 };

/**
 * Hand angles for 11:mm, in radians clockwise from 12. Not wrapped, so a hand moving from 11:57 to
 * 12:00 turns forward and one relaxing from 12:00 to 11:57 turns back, the short way both times.
 */
export function handAngles(minute: number): { minute: number; hour: number } {
  const turn = Math.PI * 2;
  return { minute: ((minute - 60) / 60) * turn, hour: ((minute - 60) / 720) * turn };
}

// BunkerVault.Reason
const REASONS = ["", "Midnight", "buys sealed", "over trade cap", "over daily cap", "exit pace"];

export const reasonOf = (t: Trade): string => REASONS[Number(/(\d+)\)$/.exec(t.reason ?? "")?.[1])] || "Clock";

export interface Status {
  label: "ALLOWED" | "PACED SETTLED" | "REFUSED" | "NOT FILLED" | "NOT SENT";
  tone: "ok" | "paced" | "refused" | "muted";
  /** What the Clock (or the pool) did, in a few words. */
  reason: string;
  /** How it sits on-chain, for the row's tooltip. */
  onChain: string;
}

/**
 * What happened to a trade. The Clock refuses in two ways, and both leave a transaction on HashScan:
 * - Held: the trade's own report tightened the Clock, so the vault kept the transaction, emitted
 *   Held, and didn't swap (the refusal persists on-chain).
 * - Sealed: the Clock already forbade it, so the vault reverted with Sealed(state, relaxesAt, reason).
 * A slippage revert is the pool's floor, not the Clock, and is shown apart.
 * `settledIn` is the state a swap settled in, when known (replays read it from the Swapped event).
 */
export function statusOf(t: Trade, settledIn?: State): Status {
  if (t.error) return { label: "NOT SENT", tone: "muted", reason: t.error, onChain: "never reached the chain" };
  if (t.outcome === "settled") {
    return settledIn === "Eclipse"
      ? { label: "PACED SETTLED", tone: "paced", reason: "exit inside Eclipse's pace", onChain: "Swapped" }
      : { label: "ALLOWED", tone: "ok", reason: settledIn ? `settled at ${settledIn}` : "settled", onChain: "Swapped" };
  }
  if (t.outcome === "held") return { label: "REFUSED", tone: "refused", reason: `Held · ${reasonOf(t)}`, onChain: "tx succeeded, Held event kept, no swap" };
  if (t.reason?.startsWith("Sealed")) return { label: "REFUSED", tone: "refused", reason: `Sealed · ${reasonOf(t)}`, onChain: "reverted by the Clock before it ran" };
  if (t.reason?.includes("Too little received")) return { label: "NOT FILLED", tone: "muted", reason: "pool slippage floor", onChain: "reverted by SaucerSwap, not the Clock" };
  return { label: "NOT FILLED", tone: "muted", reason: t.reason ?? "reverted", onChain: "reverted" };
}

export const usd = (n: number, dp = 2) => `$${n.toFixed(dp)}`;
export const pct = (bps: number) => `${(bps / 100).toFixed(0)}%`;

export function clockTime(at: number): string {
  return new Date(at * 1000).toLocaleTimeString("en-GB", { hour12: false, timeZone: "UTC" });
}

export function countdown(toS: number, nowS: number): string {
  const s = Math.max(0, Math.round(toS - nowS));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const short = (hash: string, head = 6, tail = 4) => (hash.length > head + tail + 1 ? `${hash.slice(0, head)}…${hash.slice(-tail)}` : hash);
