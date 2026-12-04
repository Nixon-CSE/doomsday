/**
 * The Tribunal's deterministic checks. A model only turns the headline into claims (claims.ts);
 * everything that decides a vote is here, in plain code, and unit-tested.
 *
 *   source         the outlet the item names carries it in its own feed
 *   corroboration  at least two other outlets carry the same story
 *   on-chain       what the headline says about Hedera matches the ledger
 *
 * A check that can't run (a feed is down, the mirror node is slow) is "unknown", never "fail":
 * an outage must not turn into a Mirage verdict.
 */
import type { FeedEntry } from "@doomsday/shared";
import type { Claim } from "./claims.ts";

export type CheckResult = "pass" | "fail" | "unknown";
export interface Check {
  result: CheckResult;
  detail: string;
}
export type Verdict = "real" | "mirage";

export interface HeadlineItem {
  seq: number;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
}

/** One outlet's feed as read for this incursion; `entries` is null if it couldn't be read. */
export interface FeedSnapshot {
  source: string;
  entries: FeedEntry[] | null;
}

/** From Hedera mainnet: news is about the real network and market, not our testnet venue. */
export interface ChainFacts {
  /** Seconds since mainnet's newest block, per the mirror node. */
  blockAgeS: number | null;
  /** HBAR's move on SaucerSwap's mainnet HBAR/USDC pool over the last 24 h, in percent (+ up, - down). */
  hbarMovePct: number | null;
}

const pass = (detail: string): Check => ({ result: "pass", detail });
const fail = (detail: string): Check => ({ result: "fail", detail });
const unknown = (detail: string): Check => ({ result: "unknown", detail });

// ------------------------------------------------------------------ matching

const STOPWORDS = new Set(
  "the a an and or of to in on for with as at by from is are was were be been after before over under into amid its it this that new says said report reports".split(
    " ",
  ),
);
// Outlets write the network and the coin interchangeably.
const ALIASES: Record<string, string> = { hbar: "hedera", hashgraph: "hedera" };

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9$%.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
    .map((t) => ALIASES[t] ?? t);
}

/**
 * The words a report of the same event would also use. The model proposes them, but only words
 * that really are in the headline count; if fewer than two survive, the headline's own words are used.
 */
export function keyTokens(headline: string, proposed: readonly string[]): string[] {
  const inHeadline = new Set(tokens(headline));
  const kept = [...new Set(proposed.flatMap(tokens))].filter((t) => inHeadline.has(t));
  return kept.length >= 2 ? kept : [...inHeadline];
}

/** Same story: at least two key words, and at least half of them. */
export function sameStory(title: string, keys: readonly string[]): boolean {
  const words = new Set(tokens(title));
  const hits = keys.filter((k) => words.has(k)).length;
  return hits >= 2 && hits * 2 >= keys.length;
}

const sameUrl = (a: string, b: string): boolean => {
  const norm = (u: string) => u.replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  return norm(a) === norm(b);
};

// ------------------------------------------------------------------ checks

export function checkSource(item: HeadlineItem, keys: readonly string[], feeds: readonly FeedSnapshot[]): Check {
  const own = feeds.find((f) => f.source === item.source);
  if (!own) return fail(`"${item.source}" has no public feed to check it against`);
  if (!own.entries) return unknown(`${item.source}'s feed couldn't be read`);
  const carried = own.entries.some((e) => sameUrl(e.url, item.url) || sameStory(e.title, keys));
  return carried ? pass(`in ${item.source}'s own feed`) : fail(`not in ${item.source}'s own feed`);
}

/** Never "fail": real news often reaches the second outlet minutes later. Too few is just not yet. */
export function checkCorroboration(item: HeadlineItem, keys: readonly string[], feeds: readonly FeedSnapshot[]): Check {
  const others = feeds.filter((f) => f.source !== item.source);
  const carrying = others.filter((f) => f.entries?.some((e) => !sameUrl(e.url, item.url) && sameStory(e.title, keys)));
  const names = carrying.map((f) => f.source).join(", ") || "none";
  const detail = `${carrying.length} of ${others.length} other outlets carry it (${names})`;
  return carrying.length >= 2 ? pass(detail) : unknown(detail);
}

/** A move counts as confirmed if it's in the claimed direction and at least half the claimed size. */
const DEFAULT_CLAIMED_MOVE_PCT = 10;
const LIVE_BLOCK_AGE_S = 60;
const STALLED_BLOCK_AGE_S = 120;

export function checkOnChain(claims: readonly Claim[], chain: ChainFacts): Check {
  const results: Check[] = [];
  for (const c of claims) {
    if (c.subject !== "hedera") continue;

    if (c.kind === "network_halt") {
      if (chain.blockAgeS === null) results.push(unknown("block age unavailable"));
      else if (chain.blockAgeS <= LIVE_BLOCK_AGE_S)
        results.push(fail(`claims a halt, but mainnet's latest block is ${Math.round(chain.blockAgeS)} s old`));
      else if (chain.blockAgeS >= STALLED_BLOCK_AGE_S)
        results.push(pass(`no new mainnet block for ${Math.round(chain.blockAgeS)} s`));
      else results.push(unknown(`mainnet's latest block is ${Math.round(chain.blockAgeS)} s old`));
    }

    if (c.kind === "price_move" && c.direction) {
      if (chain.hbarMovePct === null) {
        results.push(unknown("pool price unavailable"));
        continue;
      }
      const claimed = c.magnitudePct ?? DEFAULT_CLAIMED_MOVE_PCT;
      const signed = c.direction === "up" ? chain.hbarMovePct : -chain.hbarMovePct;
      const moved = `HBAR moved ${chain.hbarMovePct >= 0 ? "+" : ""}${chain.hbarMovePct.toFixed(1)}% in 24 h on SaucerSwap mainnet`;
      results.push(
        signed >= claimed / 2 ? pass(`${moved}; claim ${c.direction} ${claimed}%`) : fail(`${moved}, not ${c.direction} ${claimed}%`),
      );
    }
  }

  if (results.length === 0) return unknown("nothing in it the ledger can confirm or refute");
  const failed = results.find((r) => r.result === "fail");
  if (failed) return failed;
  if (results.every((r) => r.result === "pass")) return pass(results.map((r) => r.detail).join("; "));
  return unknown(results.map((r) => r.detail).join("; "));
}

export interface Checks {
  source: Check;
  corroboration: Check;
  onChain: Check;
}

/**
 * Mirage if any check fails. Real only if the source and corroboration pass and the ledger doesn't
 * contradict it. Otherwise no vote, and the Clock's own default (Midnight, then Eclipse) stands.
 */
export function verdictOf(c: Checks): Verdict | null {
  if (c.source.result === "fail" || c.onChain.result === "fail") return "mirage";
  if (c.source.result === "pass" && c.corroboration.result === "pass") return "real";
  return null;
}
