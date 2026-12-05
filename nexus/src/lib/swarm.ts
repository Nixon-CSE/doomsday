/**
 * What the Swarm Chamber draws, derived only from what Nexus read on Hedera. Kept pure (no three.js,
 * no DOM) so the mapping from chain data to motion can be checked on its own.
 *
 * - Each agent is one flock. Its heading is the direction of its last trade inside the herd window,
 *   read from its Bunker, the same timestamps the Clock uses to count a herd.
 * - Alignment is the bigger of the Meter's two shares: the part of all bound value that moved one way
 *   inside the window. The Clock trips at `herdShareBps` with `herdMin` agents.
 * - The Clock state sets the pace: Eclipse slows everything, Midnight freezes it.
 */
import type { Check, ClockView, Decision, Ruling, State, Trade } from "./hedera";
import { outcomeLabel } from "./words";

export type Heading = "sell" | "buy" | "idle";

export interface Flock {
  agent: string;
  heading: Heading;
  /** This agent's share of all bound value, 0..1. */
  weight: number;
}

export interface SwarmInput {
  state: State;
  flocks: Flock[];
  alignment: number;
}

/** The side an agent last traded on inside the herd window; the later trade wins if it did both. */
export function headingOf(lastBuyAt: number, lastSellAt: number, nowS: number, windowS: number): Heading {
  const buy = lastBuyAt > 0 && nowS - lastBuyAt < windowS;
  const sell = lastSellAt > 0 && nowS - lastSellAt < windowS;
  if (buy && sell) return lastSellAt >= lastBuyAt ? "sell" : "buy";
  return sell ? "sell" : buy ? "buy" : "idle";
}

/** The Meter's larger share, as 0..1. */
export const alignmentOf = (clock: ClockView): number => Math.min(1, Math.max(clock.herd.sell.shareBps, clock.herd.buy.shareBps) / 10_000);

export function swarmInput(clock: ClockView, nowS: number): SwarmInput {
  const total = clock.bunkers.reduce((sum, b) => sum + b.valueUsd, 0);
  return {
    state: clock.state,
    alignment: alignmentOf(clock),
    flocks: clock.bunkers.map((b) => ({
      agent: b.agent,
      heading: headingOf(b.lastBuyAt, b.lastSellAt, nowS, clock.rules.herdWindow),
      weight: total > 0 ? b.valueUsd / total : 1 / clock.bunkers.length,
    })),
  };
}

/** A trade that just landed, flashed on its agent's flock: emerald if it settled, gold if the Clock stopped it. */
export interface Pulse {
  key: string;
  agent: string;
  tone: "ok" | "gold" | "dim";
}

export function pulsesSince(records: (Decision | Trade)[], sinceS: number): Pulse[] {
  return records.flatMap((r) => {
    if (r.type !== "trade" || r.at <= sinceS) return [];
    const { tone } = outcomeLabel(r);
    return [{ key: `${r.at}:${r.agent}`, agent: r.agent, tone: tone === "ok" ? "ok" : tone === "sealed" || tone === "held" ? "gold" : "dim" }];
  });
}

/** The Tribunal's latest hearing, reduced to what the Chamber's footer shows. */
export interface Hearing {
  incursion: number;
  headline: { seq: number; source: string; title: string };
  checks: { label: string; result: Check["result"]; word: string; detail: string }[];
  verdicts: ("real" | "mirage" | null)[];
}

const CHECKS = [
  ["source", "Provenance"],
  ["corroboration", "Feeds"],
  ["onChain", "On-chain"],
] as const;

const WORD: Record<Check["result"], string> = { pass: "Confirmed", fail: "Failed", unknown: "Unchecked" };

/** The checks are code, so every judge that reached them saw the same results; the first one is shown. */
export function latestHearing(rulings: Ruling[]): Hearing | undefined {
  const incursion = Math.max(0, ...rulings.map((r) => Number(r.incursion)));
  const heard = rulings.filter((r) => Number(r.incursion) === incursion);
  const first = heard[0];
  if (incursion === 0 || !first) return undefined;
  const checks = heard.find((r) => r.checks)?.checks;
  return {
    incursion,
    headline: first.item,
    checks: checks
      ? CHECKS.map(([key, label]) => ({ label, result: checks[key].result, word: WORD[checks[key].result], detail: checks[key].detail }))
      : [],
    verdicts: heard.map((r) => r.verdict),
  };
}
