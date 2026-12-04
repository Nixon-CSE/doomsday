/** Every themed word on screen gets its plain meaning next to it (docs/UX.md). */
import type { State, Trade } from "./hedera";

export const MEANING: Record<State, string> = {
  Dawn: "normal trading",
  Dusk: "caution: risky trades capped at a quarter",
  Eclipse: "exits only, paced the same for everyone",
  Midnight: "halted: nothing trades",
};

/** Minutes past 11 on the dial: the distance to 12 is the state. */
export const DIAL_MINUTE: Record<State, number> = { Dawn: 45, Dusk: 52, Eclipse: 58, Midnight: 60 };

// BunkerVault.Reason
const REASONS = ["", "Midnight", "buys sealed", "over trade cap", "over daily cap", "exit pace"];

/** "SEALED · Midnight", "SETTLED", "REFUSED · slippage": what happened to a trade, in two words. */
export function outcomeLabel(t: Trade): { label: string; tone: "ok" | "held" | "sealed" | "muted" } {
  if (t.error) return { label: `NOT SENT · ${t.error}`, tone: "muted" };
  if (t.outcome === "settled") return { label: "SETTLED", tone: "ok" };
  const reason = Number(/(\d+)\)$/.exec(t.reason ?? "")?.[1]);
  if (t.outcome === "held") return { label: `HELD · ${REASONS[reason] || "Clock"}`, tone: "held" };
  if (t.reason?.startsWith("Sealed")) return { label: `SEALED · ${REASONS[reason] || "Clock"}`, tone: "sealed" };
  if (t.reason?.includes("Too little received")) return { label: "REFUSED · slippage floor", tone: "muted" };
  return { label: "REFUSED", tone: "muted" };
}

export const usd = (n: number, dp = 2) => `$${n.toFixed(dp)}`;
export const pct = (bps: number) => `${(bps / 100).toFixed(0)}%`;

export function clockTime(at: number): string {
  return new Date(at * 1000).toLocaleTimeString("en-GB", { hour12: false });
}

export function countdown(toS: number, nowS: number): string {
  const s = Math.max(0, Math.round(toS - nowS));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
