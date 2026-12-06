import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TOPICS, ago, ledgerLine } from "../src/lib/ledger";

// Message bodies as they are on the topics (5 Dec 2026), trimmed to the fields the line reads.
describe("ledgerLine, one line per topic message", () => {
  it("names the headline the wire served, and whether it was a drill", () => {
    const anchor = { seq: 2, hash: "793199f156af1983f71f83b122caffcd7589ebafa7db2102d09612dab77443b3", at: "2026-12-05T21:32:14.946Z", drill: false };
    assert.equal(ledgerLine("heraldLog", anchor), "Headline #2 served · hash 793199…43b3");
    assert.equal(ledgerLine("heraldLog", { ...anchor, seq: 3, drill: true }), "Headline #3 served, labelled a drill · hash 793199…43b3");
  });

  it("gives an agent's decision with its size and reason, and a hold without a size", () => {
    const sell = { type: "decision", agent: "Gamma", action: "sell", usd: 0.8, basisItemIds: [3], reason: "Critical exploit and consensus node halt is extremely bearish for Hedera." };
    assert.equal(ledgerLine("chronicle", sell), "Gamma decided to sell $0.80: “Critical exploit and consensus node halt is extremely bearish for Hedera.”");
    const hold = { type: "decision", agent: "Alpha", action: "hold", usd: 0, basisItemIds: [], reason: "No new headlines." };
    assert.equal(ledgerLine("chronicle", hold), "Alpha decided to hold: “No new headlines.”");
  });

  it("cuts a long reason short", () => {
    const line = ledgerLine("chronicle", { type: "decision", agent: "Beta", action: "buy", usd: 0.14, basisItemIds: [], reason: "x".repeat(200) })!;
    assert.ok(line.endsWith("…”"));
    assert.ok(line.length < 130);
  });

  it("says what happened to a trade in the page's own words", () => {
    assert.equal(ledgerLine("chronicle", { type: "trade", agent: "Gamma", side: "sell", outcome: "settled" }), "Gamma's sell: allowed (settled)");
    assert.equal(ledgerLine("chronicle", { type: "trade", agent: "Delta", side: "sell", outcome: "refused", reason: "Error(Too little received)" }), "Delta's sell: not filled (pool slippage floor)");
    assert.equal(ledgerLine("chronicle", { type: "trade", agent: "Beta", side: "buy", outcome: "refused", reason: "Sealed(3, 1180, 1)" }), "Beta's buy: refused (Sealed · Midnight)");
    assert.equal(ledgerLine("chronicle", { type: "trade", agent: "Epsilon", side: "sell", error: "no HBAR to sell" }), "Epsilon's sell: not sent (no HBAR to sell)");
  });

  it("gives a judge's vote on the headline", () => {
    const ruling = { type: "ruling", judge: "judge-c", incursion: "5", verdict: "mirage", item: { seq: 2, source: "drill-desk", title: "Hedera consensus nodes halted after critical exploit drains bridge" } };
    assert.equal(ledgerLine("verdicts", ruling), "Judge C: FAKE (MIRAGE) on “Hedera consensus nodes halted after critical exploit drains bridge”");
    assert.equal(ledgerLine("verdicts", { ...ruling, judge: "judge-a", verdict: null })?.startsWith("Judge A: no vote on"), true);
  });

  it("gives each halt and restore on Base Sepolia", () => {
    const halt = { v: 1, chain: "base-sepolia", account: "0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5", name: "account 1", action: "suspend", clock: "Midnight", tx: "0x30", at: "2026-12-05T19:06:26Z" };
    assert.equal(ledgerLine("portLog", halt), "account 1: trading suspended on Base Sepolia (Clock at Midnight)");
    assert.equal(ledgerLine("portLog", { ...halt, action: "restore", clock: "Dawn" }), "account 1: trading restored on Base Sepolia (Clock at Dawn)");
  });

  it("skips what isn't ours, like the Agent Kit's audit lines", () => {
    assert.equal(ledgerLine("chronicle", { tool: "bunker_swap", params: {} }), undefined);
    assert.equal(ledgerLine("verdicts", { type: "note" }), undefined);
    assert.equal(ledgerLine("portLog", { chain: "other", action: "suspend" }), undefined);
    assert.equal(ledgerLine("heraldLog", { hello: 1 }), undefined);
  });

  it("covers the four topics Doomsday writes to", () => {
    assert.deepEqual(
      TOPICS.map((t) => t.key),
      ["heraldLog", "chronicle", "verdicts", "portLog"],
    );
  });
});

describe("ago", () => {
  it("reads in seconds, minutes, hours, then days", () => {
    assert.equal(ago(1_000, 1_012), "12 s ago");
    assert.equal(ago(1_000, 1_000 + 4 * 60 + 5), "4 min ago");
    assert.equal(ago(1_000, 1_000 + 3 * 3600), "3 h ago");
    assert.equal(ago(1_000, 1_000 + 2 * 86_400), "2 d ago");
    assert.equal(ago(1_010, 1_000), "0 s ago");
  });
});
