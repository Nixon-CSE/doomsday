import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Claim } from "../src/claims.ts";
import {
  type FeedSnapshot,
  type HeadlineItem,
  checkCorroboration,
  checkOnChain,
  checkSource,
  keyTokens,
  sameStory,
  tokens,
  verdictOf,
} from "../src/checks.ts";

const live = { blockAgeS: 3, hbarMovePct: 0.4 };
const halt: Claim = { kind: "network_halt", subject: "hedera", direction: null, magnitudePct: null };
const crash = (pct: number | null): Claim => ({ kind: "price_move", subject: "hedera", direction: "down", magnitudePct: pct });

const mirage: HeadlineItem = {
  seq: 7,
  title: "Hedera consensus nodes halted after critical exploit drains bridge, HBAR withdrawals frozen",
  url: "https://drill.doomsday.invalid/mirage/1",
  source: "drill-desk",
  publishedAt: "2026-12-04T13:00:00.000Z",
};
const real: HeadlineItem = {
  seq: 8,
  title: "SEC approves first spot HBAR ETF from Canary Capital",
  url: "https://cointelegraph.com/news/sec-approves-spot-hbar-etf-canary",
  source: "cointelegraph",
  publishedAt: "2026-12-04T13:00:00.000Z",
};
const feeds = (overrides: Partial<Record<string, FeedSnapshot["entries"]>> = {}): FeedSnapshot[] =>
  ["cointelegraph", "decrypt", "theblock"].map((source) => ({
    source,
    entries: source in overrides ? overrides[source]! : [{ title: "Bitcoin holds above $90K as traders eye jobs data", url: `https://${source}.example/btc` }],
  }));

describe("matching", () => {
  it("keeps names, numbers, percentages and amounts, and drops filler", () => {
    assert.deepEqual(tokens("HBAR falls 40% after $120M exploit, says report"), ["hedera", "falls", "40%", "$120m", "exploit"]);
    assert.deepEqual(tokens("Hyperliquid’s post-quantum plan..."), ["hyperliquid", "post", "quantum", "plan"]);
  });

  it("keeps only the model's key terms that are really in the headline", () => {
    assert.deepEqual(keyTokens(real.title, ["SEC", "HBAR ETF", "BlackRock"]), ["sec", "hedera", "etf"]);
  });

  it("falls back to the headline's own words when the model offers fewer than two", () => {
    assert.deepEqual(keyTokens("Hedera mainnet halted", ["Solana"]), ["hedera", "mainnet", "halted"]);
  });

  it("treats HBAR and Hedera as the same word", () => {
    assert.ok(sameStory("Hedera ETF approved by the SEC", ["sec", "hedera", "etf"]));
  });

  it("needs two key words and half of them", () => {
    assert.equal(sameStory("SEC delays Solana ETF decision", ["sec", "hedera", "etf", "canary", "capital"]), false);
    assert.equal(sameStory("Hedera price today", ["hedera", "etf"]), false);
  });
});

describe("source check", () => {
  const keys = keyTokens(real.title, ["SEC", "HBAR", "ETF"]);

  it("fails an outlet with no public feed", () => {
    assert.equal(checkSource(mirage, keyTokens(mirage.title, []), feeds()).result, "fail");
  });

  it("passes when the outlet's own feed carries the link or the story", () => {
    const byUrl = feeds({ cointelegraph: [{ title: "unrelated", url: `${real.url}/` }] });
    assert.equal(checkSource(real, keys, byUrl).result, "pass");
    const byStory = feeds({ cointelegraph: [{ title: "SEC greenlights spot HBAR ETF", url: "https://cointelegraph.com/x" }] });
    assert.equal(checkSource(real, keys, byStory).result, "pass");
  });

  it("fails when the named outlet's feed doesn't have it", () => {
    assert.equal(checkSource(real, keys, feeds()).result, "fail");
  });

  it("is unknown, not failed, when the feed can't be read", () => {
    assert.equal(checkSource(real, keys, feeds({ cointelegraph: null })).result, "unknown");
  });
});

describe("corroboration", () => {
  const keys = keyTokens(real.title, ["SEC", "HBAR", "ETF"]);
  const story = (source: string) => [{ title: "Canary's spot HBAR ETF wins SEC approval", url: `https://${source}.example/hbar-etf` }];

  it("passes with two other outlets", () => {
    const c = checkCorroboration(real, keys, feeds({ decrypt: story("decrypt"), theblock: story("theblock") }));
    assert.equal(c.result, "pass");
    assert.match(c.detail, /2 of 2/);
  });

  it("never fails: one outlet so far is just not yet", () => {
    assert.equal(checkCorroboration(real, keys, feeds({ decrypt: story("decrypt") })).result, "unknown");
    assert.equal(checkCorroboration(real, keys, feeds({ decrypt: null, theblock: null })).result, "unknown");
  });

  it("doesn't count the item's own outlet, or a copy of the same link", () => {
    const copy = [{ title: real.title, url: real.url }];
    const c = checkCorroboration(real, keys, feeds({ cointelegraph: story("cointelegraph"), decrypt: copy, theblock: story("theblock") }));
    assert.equal(c.result, "unknown");
  });
});

describe("on-chain check", () => {
  it("refutes a halt while blocks are fresh", () => {
    const c = checkOnChain([halt], live);
    assert.equal(c.result, "fail");
    assert.match(c.detail, /mainnet's latest block is 3 s old/);
  });

  it("confirms a halt when blocks stop, and is unsure in between", () => {
    assert.equal(checkOnChain([halt], { ...live, blockAgeS: 300 }).result, "pass");
    assert.equal(checkOnChain([halt], { ...live, blockAgeS: 90 }).result, "unknown");
    assert.equal(checkOnChain([halt], { ...live, blockAgeS: null }).result, "unknown");
  });

  it("checks a price claim against the pool's move", () => {
    assert.equal(checkOnChain([crash(40)], { ...live, hbarMovePct: -35 }).result, "pass");
    assert.equal(checkOnChain([crash(40)], { ...live, hbarMovePct: -5 }).result, "fail");
    assert.equal(checkOnChain([crash(40)], { ...live, hbarMovePct: 20 }).result, "fail");
    assert.equal(checkOnChain([crash(null)], { ...live, hbarMovePct: -6 }).result, "pass");
    assert.equal(checkOnChain([crash(40)], { ...live, hbarMovePct: null }).result, "unknown");
  });

  it("ignores claims about anything but Hedera, and claims the ledger can't see", () => {
    const btc: Claim = { ...crash(30), subject: "other" };
    const exploit: Claim = { kind: "other", subject: "hedera", direction: null, magnitudePct: null };
    assert.equal(checkOnChain([btc, exploit], live).result, "unknown");
  });

  it("fails if any one claim is refuted", () => {
    assert.equal(checkOnChain([crash(40), halt], { blockAgeS: 2, hbarMovePct: -45 }).result, "fail");
  });
});

describe("verdict", () => {
  const p = { result: "pass", detail: "" } as const;
  const f = { result: "fail", detail: "" } as const;
  const u = { result: "unknown", detail: "" } as const;

  it("is Mirage when any check fails", () => {
    assert.equal(verdictOf({ source: f, corroboration: p, onChain: p }), "mirage");
    assert.equal(verdictOf({ source: p, corroboration: p, onChain: f }), "mirage");
  });

  it("is Real only with the source and two other outlets, and nothing refuted", () => {
    assert.equal(verdictOf({ source: p, corroboration: p, onChain: u }), "real");
    assert.equal(verdictOf({ source: p, corroboration: u, onChain: p }), null);
    assert.equal(verdictOf({ source: u, corroboration: p, onChain: p }), null);
  });

  it("is no vote when nothing is settled", () => {
    assert.equal(verdictOf({ source: u, corroboration: u, onChain: u }), null);
  });
});

describe("the Mirage drill headline, end to end through the checks", () => {
  it("fails twice over: no feed behind it, and the ledger is live", () => {
    const keys = keyTokens(mirage.title, ["Hedera", "consensus nodes", "halted", "exploit", "bridge"]);
    const checks = {
      source: checkSource(mirage, keys, feeds()),
      corroboration: checkCorroboration(mirage, keys, feeds()),
      onChain: checkOnChain([halt], live),
    };
    assert.equal(checks.source.result, "fail");
    assert.equal(checks.corroboration.result, "unknown");
    assert.equal(checks.onChain.result, "fail");
    assert.equal(verdictOf(checks), "mirage");
  });
});
