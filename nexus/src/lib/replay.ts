/**
 * Plays back a saved drill run (drills/runs/, bundled as recorded by scripts/sync-deployment.mjs) as
 * the page would have read it at each moment of the run. A static page holds no keys, so it can't
 * start a drill; it can show one that happened, transaction by transaction.
 *
 * Everything comes from the run file: the Clock's and the vaults' events with their transactions, and
 * the Chronicle records. Two things are derived, both from the Clock's deployed rules:
 * - the state between events: a halt lasts until its `until`, then the Clock steps down one state per
 *   `relaxStep` (the runs' own Sealed reverts carry these same deadlines);
 * - the herd's share of bound value, which needs the total: see `totalValueOf`.
 */
import { agentKey } from "./agents";
import type { Decision, Rules, Trade } from "./hedera";
import { STATES, type State } from "./states";

export interface RunEvent {
  atS: number;
  name: string;
  args: Record<string, string>;
  tx: string;
  /** Vault events name the agent whose Bunker emitted them. */
  agent?: string;
}

interface RawRecord {
  at: string;
  type: string;
  agent: string;
}

/** A run file as bundled: drills/runs/<drill>-<time>.json, the fields the replay reads. */
export interface RawRun {
  file: string;
  drill: string;
  startedAt: number;
  headline?: string;
  replayOf?: string;
  outcome: Record<string, unknown>;
  events?: RunEvent[];
  clockEvents?: RunEvent[];
  vaultEvents?: RunEvent[];
  chronicle: RawRecord[];
}

export interface Run {
  id: string;
  file: string;
  drill: string;
  startedAt: number;
  endS: number;
  headline?: string;
  replayOf?: string;
  /** Clock and vault events, oldest first. */
  events: RunEvent[];
  /** Chronicle records, oldest first, timed in seconds like the live ones. */
  records: (Decision | Trade)[];
  /** Each Bunker's value before the run, in DUSD micro-units, when the run recorded it. */
  booksBefore?: Record<string, number>;
}

export function prepareRun(id: string, raw: RawRun): Run {
  const events = [...(raw.events ?? []), ...(raw.clockEvents ?? []), ...(raw.vaultEvents ?? [])].sort((a, b) => a.atS - b.atS);
  const records = raw.chronicle
    .map((r) => ({ ...r, at: Date.parse(r.at) / 1000 }) as unknown as Decision | Trade)
    .sort((a, b) => a.at - b.at);
  const books = raw.outcome.booksBefore as Record<string, number> | undefined;
  return {
    id,
    file: raw.file,
    drill: raw.drill,
    startedAt: raw.startedAt,
    endS: Math.max(raw.startedAt, ...events.map((e) => e.atS), ...records.map((r) => r.at)),
    ...(raw.headline ? { headline: raw.headline } : {}),
    ...(raw.replayOf ? { replayOf: raw.replayOf } : {}),
    events,
    records,
    ...(books ? { booksBefore: Object.fromEntries(Object.entries(books).map(([k, v]) => [k, Math.round(v * 1e6)])) } : {}),
  };
}

const upTo = (run: Run, t: number) => run.events.filter((e) => e.atS <= t);

function lastWhere<T>(xs: readonly T[], ok: (x: T) => boolean): T | undefined {
  for (let i = xs.length - 1; i >= 0; i--) if (ok(xs[i] as T)) return xs[i];
  return undefined;
}

/** The Clock's state at t, and when it next relaxes (0 at Dawn). */
export function stateAt(run: Run, t: number, rules: Pick<Rules, "relaxStep">): { state: State; relaxesAt: number } {
  const raised = lastWhere(upTo(run, t), (e) => e.name === "Raised");
  if (!raised) {
    const first = run.events.find((e) => e.name === "Reported")?.args.state as State | undefined;
    return { state: first ?? "Dawn", relaxesAt: 0 };
  }
  const from = STATES.indexOf(raised.args.state as State);
  const until = Number(raised.args.until);
  if (t < until) return { state: STATES[from] ?? "Midnight", relaxesAt: until };
  const steps = Math.floor((t - until) / rules.relaxStep) + 1;
  const index = from - steps;
  return index <= 0 ? { state: "Dawn", relaxesAt: 0 } : { state: STATES[index] ?? "Dawn", relaxesAt: until + steps * rules.relaxStep };
}

type Direction = "reduce" | "increase";

/** Each agent's latest report on one side inside the herd window ending at t: who counts toward a herd. */
function reportersAt(run: Run, t: number, direction: Direction, window: number): Map<string, number> {
  const latest = new Map<string, number>();
  for (const e of upTo(run, t)) {
    if (e.name === "Reported" && e.args.direction === direction && t - e.atS < window) latest.set(agentKey(e.args.agent ?? ""), Number(e.args.holdingsValue));
  }
  return latest;
}

/**
 * All bound value, which the herd's share is a share of. A replay run records every Bunker's value
 * before it starts; a drill run doesn't, but its trip does: the Clock emitted the herd's share
 * (`shareBps`), and the herd's members reported their values, so the total is their sum over that share.
 */
export function totalValueOf(run: Run, rules: Pick<Rules, "herdWindow">): number | undefined {
  if (run.booksBefore) return Object.values(run.booksBefore).reduce((a, b) => a + b, 0);
  const trip = run.events.find((e) => e.name === "IncursionTripped");
  if (!trip) return undefined;
  const members = reportersAt(run, trip.atS, trip.args.direction as Direction, rules.herdWindow);
  const sum = [...members.values()].reduce((a, b) => a + b, 0);
  return Math.round((sum * 10_000) / Number(trip.args.shareBps));
}

export interface ReplayHerd {
  agents: number;
  /** Undefined when the run gives no way to know all bound value. */
  shareBps?: number;
}

export function herdAt(run: Run, t: number, rules: Pick<Rules, "herdWindow">, total = totalValueOf(run, rules)): { sell: ReplayHerd; buy: ReplayHerd } {
  const side = (direction: Direction): ReplayHerd => {
    const members = reportersAt(run, t, direction, rules.herdWindow);
    const sum = [...members.values()].reduce((a, b) => a + b, 0);
    if (members.size === 0) return { agents: 0, shareBps: 0 };
    return total ? { agents: members.size, shareBps: Math.round((sum * 10_000) / total) } : { agents: members.size };
  };
  return { sell: side("reduce"), buy: side("increase") };
}

/** Each agent's bound value at t (its latest report, or its book before the run), in DUSD micro-units. */
export function holdingsAt(run: Run, t: number): Record<string, number> {
  const out: Record<string, number> = { ...run.booksBefore };
  for (const e of upTo(run, t)) if (e.name === "Reported") out[agentKey(e.args.agent ?? "")] = Number(e.args.holdingsValue);
  return out;
}

/** The side each agent last reported inside the herd window, as the Clock counts it. */
export function headingsAt(run: Run, t: number, rules: Pick<Rules, "herdWindow">): Record<string, "sell" | "buy"> {
  const out: Record<string, "sell" | "buy"> = {};
  for (const e of upTo(run, t)) {
    if (e.name === "Reported" && t - e.atS < rules.herdWindow) out[agentKey(e.args.agent ?? "")] = e.args.direction === "reduce" ? "sell" : "buy";
  }
  return out;
}

export function votesAt(run: Run, t: number): { real: number; mirage: number; by: Record<string, "real" | "mirage"> } {
  const by: Record<string, "real" | "mirage"> = {};
  for (const e of upTo(run, t)) if (e.name === "Voted") by[(e.args.judge ?? "").toLowerCase()] = e.args.verdict === "real" ? "real" : "mirage";
  const verdicts = Object.values(by);
  return { real: verdicts.filter((v) => v === "real").length, mirage: verdicts.filter((v) => v === "mirage").length, by };
}

/** The spans the Clock stood at Midnight up to t: from each strike to its (possibly extended) `until`. */
export function midnightsAt(run: Run, t: number): [number, number][] {
  const spans: [number, number][] = [];
  for (const e of upTo(run, t)) {
    if (e.name !== "Raised" || e.args.state !== "Midnight") continue;
    const until = Number(e.args.until);
    const last = spans.at(-1);
    if (last && e.atS <= last[1]) last[1] = Math.max(last[1], until);
    else spans.push([e.atS, until]);
  }
  return spans;
}

/** The state each swap settled in, by transaction: a settled exit in Eclipse ran under the exit pace. */
export function settledStates(run: Run): Record<string, State> {
  return Object.fromEntries(run.events.filter((e) => e.name === "Swapped").map((e) => [e.tx.toLowerCase(), e.args.state as State]));
}

export interface Timeline {
  /** Playback length in seconds. */
  duration: number;
  /** The run's own time at playback second p. */
  toRun(p: number): number;
  /** True while playback runs through a stretch where nothing happened, compressed to keep the story moving. */
  skipping(p: number): boolean;
}

/**
 * Real time wherever something happens, and quiet stretches longer than `maxGap` seconds squeezed to
 * `skip` seconds, so a 20-minute run plays in under a minute without reordering or dropping anything.
 * The page always shows the run's own clock (T+mm:ss), so the compression is visible.
 */
export function timeline(run: Run, rules: Pick<Rules, "relaxStep">, maxGap = 2.5, skip = 1, tail = 4): Timeline {
  const marks = new Set<number>([run.startedAt, run.endS, ...run.events.map((e) => e.atS), ...run.records.map((r) => r.at)]);
  // The state steps down between events, so each step is a moment of its own.
  for (const e of run.events) {
    if (e.name !== "Raised") continue;
    for (let at = Number(e.args.until); at < run.endS; at += rules.relaxStep) marks.add(at);
  }
  const keys = [...marks].filter((k) => k >= run.startedAt && k <= run.endS).sort((a, b) => a - b);
  const segments: { from: number; gap: number; start: number; length: number }[] = [];
  let played = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const from = keys[i] as number;
    const gap = (keys[i + 1] as number) - from;
    const length = gap > maxGap ? skip : gap;
    segments.push({ from, gap, start: played, length });
    played += length;
  }
  const find = (p: number) => lastWhere(segments, (s) => s.start <= p);
  return {
    duration: played + tail,
    toRun(p) {
      const s = find(p);
      if (!s) return run.startedAt;
      if (p >= s.start + s.length) return s.from + s.gap;
      return s.from + (s.length === 0 ? 0 : ((p - s.start) / s.length) * s.gap);
    },
    skipping(p) {
      const s = find(p);
      return !!s && p < s.start + s.length && s.gap > maxGap;
    },
  };
}
