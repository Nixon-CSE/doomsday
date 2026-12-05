/**
 * The landing page tells one true story: the Mirage drill of 4 Dec 2026, 17:11 UTC, as recorded in
 * drills/runs. Every number and quote in it comes from that run file (or, for the judges' words,
 * from the Verdicts topic), through the same replay code the live section uses.
 */
import { AGENTS, type Vendor, agentKey, vendorOf } from "./agents";
import { midnightTally, replayFrame } from "./frame";
import type { Decision, Rules, Trade } from "./hedera";
import { type Run, votesAt } from "./replay";

export interface Quote {
  persona: string;
  name: string;
  vendor: Vendor;
  reason: string;
}

export interface StoryFacts {
  headline: string;
  startedAt: number;
  /** The first paid read of the headline: an x402 payment, as a Hedera transaction id. */
  x402?: { tx: string; agent: string };
  sellers: number;
  /** One quote per model family, so the page shows that different AIs made the same call. */
  quotes: Quote[];
  herd: { agents: number; shareBps: number; tx: string; afterS: number };
  tally: { fills: number; refused: number };
  /** The agents the Clock refused after the strike, in order, as indexes into AGENTS. */
  refusedAgents: number[];
  verdict?: { verdict: string; tx: string; afterS: number };
  /** The judges' votes on-chain by the end of the run. */
  votes: { real: number; mirage: number };
}

export function storyOf(run: Run, rules: Rules): StoryFacts {
  const decisions = run.records.filter((r): r is Decision => r.type === "decision");
  const sells = decisions.filter((d) => d.action === "sell");
  const firstSell = new Map<string, Decision>();
  for (const d of sells) if (!firstSell.has(agentKey(d.agent))) firstSell.set(agentKey(d.agent), d);

  const quotes: Quote[] = [];
  const families = new Set<string>();
  for (const d of firstSell.values()) {
    const vendor = vendorOf(d.model);
    if (families.has(vendor.family)) continue;
    families.add(vendor.family);
    const who = AGENTS.find((a) => a.key === agentKey(d.agent));
    quotes.push({ persona: who?.persona ?? d.agent, name: who?.name ?? d.agent, vendor, reason: d.reason });
  }

  const trip = run.events.find((e) => e.name === "IncursionTripped");
  const reached = run.events.find((e) => e.name === "VerdictReached");
  const paid = decisions.find((d) => d.x402);
  const end = replayFrame(run, run.endS, rules, []);
  const struckAt = trip?.atS ?? Number.POSITIVE_INFINITY;
  const refusedAgents = run.records
    .filter((r): r is Trade => r.type === "trade" && r.at >= struckAt && (r.outcome === "held" || !!r.reason?.startsWith("Sealed(3")))
    .map((t) => AGENTS.findIndex((a) => a.key === agentKey(t.agent)));

  return {
    headline: run.headline ?? "",
    startedAt: run.startedAt,
    ...(paid?.x402 ? { x402: { tx: paid.x402, agent: paid.agent } } : {}),
    sellers: firstSell.size,
    quotes,
    herd: trip
      ? { agents: Number(trip.args.herd), shareBps: Number(trip.args.shareBps), tx: trip.tx, afterS: trip.atS - run.startedAt }
      : { agents: 0, shareBps: 0, tx: "", afterS: 0 },
    tally: midnightTally(end) ?? { fills: 0, refused: 0 },
    refusedAgents,
    votes: (({ real, mirage }) => ({ real, mirage }))(votesAt(run, run.endS)),
    ...(reached && trip ? { verdict: { verdict: reached.args.verdict ?? "", tx: reached.tx, afterS: reached.atS - trip.atS } } : {}),
  };
}
