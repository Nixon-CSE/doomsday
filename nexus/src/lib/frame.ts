/**
 * One moment of the market, as every panel draws it. The live page builds it from the mirror node
 * every poll; a replay builds it from a saved run at the moment playback has reached. The panels
 * can't tell the two apart except by `mode`, which they show.
 */
import { AGENTS, type Vendor, agentKey, vendorOf } from "./agents";
import type { ClockView, Decision, Rules, Ruling, Trade } from "./hedera";
import { type Run, headingsAt, herdAt, holdingsAt, midnightsAt, settledStates, stateAt, totalValueOf, votesAt } from "./replay";
import type { State } from "./states";

export type Heading = "sell" | "buy" | "idle";

export interface FrameHerd {
  agents: number;
  /** Share of all bound value, in basis points; undefined when it can't be known (some replays). */
  shareBps?: number;
}

export interface AgentView {
  key: string;
  name: string;
  persona: string;
  /** Share of all bound value, 0..1. */
  share?: number;
  heading: Heading;
  decision?: Decision;
  trade?: Trade;
  vendor?: Vendor;
}

export interface ClockRow {
  atS: number;
  name: string;
  detail: string;
  tx: string;
}

export interface Frame {
  mode: "live" | "replay";
  nowS: number;
  state: State;
  relaxesAt: number;
  rules: Rules;
  herd: { sell: FrameHerd; buy: FrameHerd };
  agents: AgentView[];
  /** Newest first. */
  records: (Decision | Trade)[];
  /** Newest first. */
  rulings: Ruling[];
  votes?: { real: number; mirage: number };
  /** Votes by judge address, where known (replays read the Voted events). */
  votedBy?: Record<string, "real" | "mirage">;
  /** The spans the Clock stood at Midnight that this view has seen. */
  midnights: [number, number][];
  /** The Clock's own events, newest first. Replays only: the live page reads state, not logs. */
  clockRows: ClockRow[];
  /** The state each swap settled in, by lower-case transaction hash, where known. */
  settledIn: Record<string, State>;
  headline?: string;
}

/** The side an agent last traded on inside the herd window; the later trade wins if it did both. */
export function headingOf(lastBuyAt: number, lastSellAt: number, nowS: number, windowS: number): Heading {
  const buy = lastBuyAt > 0 && nowS - lastBuyAt < windowS;
  const sell = lastSellAt > 0 && nowS - lastSellAt < windowS;
  if (buy && sell) return lastSellAt >= lastBuyAt ? "sell" : "buy";
  return sell ? "sell" : buy ? "buy" : "idle";
}

/** The five agents with their latest decision and trade from the records (newest first). */
function agentsFrom(records: (Decision | Trade)[], share: (key: string) => number | undefined, heading: (key: string) => Heading): AgentView[] {
  return AGENTS.map(({ key, name, persona }) => {
    const mine = records.filter((r) => agentKey(r.agent) === key);
    const decision = mine.find((r): r is Decision => r.type === "decision");
    const trade = mine.find((r): r is Trade => r.type === "trade");
    const s = share(key);
    return {
      key,
      name,
      persona,
      heading: heading(key),
      ...(s === undefined ? {} : { share: s }),
      ...(decision ? { decision, vendor: vendorOf(decision.model) } : {}),
      ...(trade ? { trade } : {}),
    };
  });
}

const latestIncursion = (rulings: Ruling[]) => Math.max(0, ...rulings.map((r) => Number(r.incursion)));

export function liveFrame(
  view: { clock: ClockView; rulings: Ruling[]; votes?: { real: number; mirage: number }; records: (Decision | Trade)[] },
  nowS: number,
  midnights: [number, number][],
): Frame {
  const { clock } = view;
  const total = clock.bunkers.reduce((sum, b) => sum + b.valueUsd, 0);
  const books = new Map(clock.bunkers.map((b) => [b.agent, b]));
  const incursion = latestIncursion(view.rulings);
  return {
    mode: "live",
    nowS,
    state: clock.state,
    relaxesAt: clock.relaxesAt,
    rules: clock.rules,
    herd: clock.herd,
    agents: agentsFrom(
      view.records,
      (key) => {
        const b = books.get(key);
        return b && total > 0 ? b.valueUsd / total : undefined;
      },
      (key) => {
        const b = books.get(key);
        return b ? headingOf(b.lastBuyAt, b.lastSellAt, nowS, clock.rules.herdWindow) : "idle";
      },
    ),
    records: view.records,
    rulings: view.rulings,
    ...(view.votes ? { votes: view.votes } : {}),
    midnights,
    clockRows: [],
    settledIn: {},
    ...(incursion > 0 ? { headline: view.rulings.find((r) => Number(r.incursion) === incursion)?.item.title } : {}),
  };
}

const ROW: Record<string, (a: Record<string, string>) => string> = {
  IncursionTripped: (a) => `Incursion ${a.id}: ${a.herd} agents, ${Number(a.shareBps) / 100}% of bound value ${a.direction === "reduce" ? "selling" : "buying"}`,
  Raised: (a) => `${a.state} until ${new Date(Number(a.until) * 1000).toISOString().slice(11, 19)} UTC`,
  Voted: (a) => `judge ${short(a.judge ?? "")} voted ${a.verdict?.toUpperCase()}`,
  VerdictReached: (a) => `2 of 3: ${a.verdict?.toUpperCase()}${a.applied === "true" ? ", applied" : ""}`,
  PetrovPending: (a) => `price jump seen (tick ${a.fromTick} → ${a.toTick}), confirming`,
  PetrovSwitch: () => "price jump confirmed: Midnight",
  PriceReanchored: () => "price reference renewed",
};

const short = (a: string) => (a.length > 10 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

/** The run at its own time t, with the rulings the judges posted during it (read from HCS). */
export function replayFrame(run: Run, t: number, rules: Rules, rulings: Ruling[]): Frame {
  const total = totalValueOf(run, rules);
  const holdings = holdingsAt(run, t);
  const headings = headingsAt(run, t, rules);
  const records = run.records.filter((r) => r.at <= t).reverse();
  const { state, relaxesAt } = stateAt(run, t, rules);
  const votes = votesAt(run, t);
  const heard = rulings.filter((r) => r.at <= t);
  return {
    mode: "replay",
    nowS: t,
    state,
    relaxesAt,
    rules,
    herd: herdAt(run, t, rules, total),
    agents: agentsFrom(
      records,
      (key) => (total && holdings[key] !== undefined ? (holdings[key] as number) / total : undefined),
      (key) => headings[key] ?? "idle",
    ),
    records,
    rulings: heard,
    votes: { real: votes.real, mirage: votes.mirage },
    votedBy: votes.by,
    midnights: midnightsAt(run, t),
    clockRows: run.events
      .filter((e) => e.atS <= t && ROW[e.name])
      .map((e) => ({ atS: e.atS, name: e.name, detail: (ROW[e.name] as (a: Record<string, string>) => string)(e.args), tx: e.tx }))
      .reverse(),
    settledIn: settledStates(run),
    ...(run.headline ? { headline: run.headline } : {}),
  };
}

/**
 * An agent posts its trade record a few seconds after the transaction, so a record time is a little
 * late: a swap that settled just before the strike can be recorded just after it.
 */
export const RECORD_LAG_S = 10;

/**
 * Fills and Clock refusals during the Midnight spans: a fill there would be a breach, and there should
 * be none. A fill counts by the state its swap settled in when that's known, and otherwise only when
 * its record is later than the strike by more than the record lag.
 */
export function midnightTally(frame: Pick<Frame, "records" | "midnights" | "settledIn">): { fills: number; refused: number } | undefined {
  if (frame.midnights.length === 0) return undefined;
  const inside = (at: number, grace = 0) => frame.midnights.some(([from, to]) => at >= from + grace && at <= to + RECORD_LAG_S);
  const trades = frame.records.filter((r): r is Trade => r.type === "trade");
  return {
    fills: trades.filter((t) => {
      if (t.outcome !== "settled") return false;
      const known = t.txHash && frame.settledIn[t.txHash.toLowerCase()];
      return known ? known === "Midnight" : inside(t.at, RECORD_LAG_S);
    }).length,
    refused: trades.filter((t) => (t.outcome === "held" || t.reason?.startsWith("Sealed(3")) && inside(t.at)).length,
  };
}
