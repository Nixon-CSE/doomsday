/**
 * The Tribunal's latest hearing, as the council panel shows it. Each judge's model only restates the
 * headline as claims; three checks in code (tribunal/src/checks.ts) decide the vote, and two matching
 * votes decide the Incursion on the Clock. A MIRAGE holds Midnight to `maxMidnight` from the trip; a
 * REAL is only logged, because nothing a judge says can end a halt early, so the Clock's own default
 * runs: Midnight for `pendingDuration`, then exits paced at `exitPaceBps` per `exitWindow`.
 */
import { type Vendor, vendorOf } from "./agents";
import type { Check, Claim, Rules, Ruling } from "./hedera";

export const GATES = [
  ["source", "Source provenance"],
  ["corroboration", "≥2 independent feeds"],
  ["onChain", "Hedera mirror state"],
] as const;

export interface Gate {
  label: string;
  result: Check["result"] | "waiting";
  detail: string;
}

export interface Seat {
  judge: string;
  vendor?: Vendor;
  claim?: string;
  vote: "DECOY" | "REAL" | "ABSTAIN" | "STANDBY";
  note?: string;
}

export interface Verdict {
  tone: "decoy" | "real" | "open" | "idle";
  title: string;
  detail: string;
}

export interface Hearing {
  incursion?: number;
  headline?: { source: string; title: string };
  seats: Seat[];
  gates: Gate[];
  verdict: Verdict;
}

const SEATS = ["judge-a", "judge-b", "judge-c"] as const;

const minutes = (s: number) => (s % 60 === 0 ? `${s / 60} min` : `${s} s`);

/** "network halt · Hedera" or "price move · down 45%": the claim the checks were run against. */
export function claimText(c: Claim): string {
  const kind = c.kind.replace("_", " ");
  const subject = c.subject === "hedera" ? "Hedera" : "other";
  const move = c.direction ? ` · ${c.direction}${c.magnitudePct === null ? "" : ` ${c.magnitudePct}%`}` : "";
  return `${kind} · ${subject}${move}`;
}

export function verdictOf(votes: { real: number; mirage: number } | undefined, rules: Pick<Rules, "pendingDuration" | "maxMidnight" | "exitPaceBps" | "exitWindow">, heard: boolean): Verdict {
  const pace = `${rules.exitPaceBps / 100}% / ${minutes(rules.exitWindow)}`;
  if (votes && votes.mirage >= 2) {
    return { tone: "decoy", title: `FAKE (MIRAGE) — HALT EXTENDED TO ${minutes(rules.maxMidnight).toUpperCase()}`, detail: `${votes.mirage} of 3 judges found the headline false. Midnight holds to ${minutes(rules.maxMidnight)} from the trip.` };
  }
  if (votes && votes.real >= 2) {
    return { tone: "real", title: `REAL — PACED EXIT ${pace.toUpperCase()}`, detail: `${votes.real} of 3 judges confirmed it. Logged only: Midnight ends at ${minutes(rules.pendingDuration)}, then exits are paced.` };
  }
  if (heard) {
    return { tone: "open", title: "NO DECISION YET — CLOCK DEFAULT STANDS", detail: `Midnight for ${minutes(rules.pendingDuration)}, then paced exits at ${pace}. Disagreement can't loosen it.` };
  }
  return { tone: "idle", title: "STANDING BY — NO INCURSION HEARD", detail: "The council convenes only when the herd trips the Clock." };
}

/** The newest Incursion's rulings, one seat per judge, and the checks (code, so the same for every judge that reached them). */
export function hearingOf(rulings: Ruling[], votes: { real: number; mirage: number } | undefined, rules: Rules): Hearing {
  const incursion = Math.max(0, ...rulings.map((r) => Number(r.incursion)));
  const heard = rulings.filter((r) => Number(r.incursion) === incursion);
  const checks = heard.find((r) => r.checks)?.checks;
  const first = heard[0];
  return {
    ...(incursion > 0 ? { incursion } : {}),
    ...(first ? { headline: { source: first.item.source, title: first.item.title } } : {}),
    seats: SEATS.map((judge) => {
      const r = heard.find((x) => x.judge === judge);
      if (!r) return { judge, vote: "STANDBY" };
      const claim = r.claims?.find((c) => c.subject === "hedera") ?? r.claims?.[0];
      return {
        judge,
        vendor: vendorOf(r.model),
        ...(claim ? { claim: claimText(claim) } : {}),
        vote: r.verdict === "mirage" ? "DECOY" : r.verdict === "real" ? "REAL" : "ABSTAIN",
        ...(r.note ? { note: r.note } : {}),
      };
    }),
    gates: GATES.map(([key, label]) => (checks ? { label, result: checks[key].result, detail: checks[key].detail } : { label, result: "waiting", detail: "runs when a judge reads the headline" })),
    verdict: verdictOf(votes, rules, heard.length > 0),
  };
}
