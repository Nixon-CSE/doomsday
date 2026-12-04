import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encodeAbiParameters } from "viem";
import { type DecisionRecord, citedHeadline, hbarMovePct, parseDecisions, parseItemPage, swapTick } from "../src/evidence.ts";
import { type Ruling, rationale } from "../src/judge.ts";

const swapData = (tick: number) =>
  encodeAbiParameters(
    [{ type: "int256" }, { type: "int256" }, { type: "uint160" }, { type: "uint128" }, { type: "int24" }],
    [-5n, 7n, 2n ** 96n, 10n ** 12n, tick],
  );

describe("pool price", () => {
  it("reads the tick from Swap data, negative ticks included", () => {
    assert.equal(swapTick(swapData(-276_324)), -276_324);
    assert.equal(swapTick(swapData(12)), 12);
  });

  it("turns a tick move into HBAR's move, whichever token is the stablecoin", () => {
    // ~-5129 ticks is about x0.6 in token1/token0.
    assert.ok(Math.abs(hbarMovePct(0, 5_108, true) - -40) < 0.1); // stable is token0: tick up = HBAR down
    assert.ok(Math.abs(hbarMovePct(0, -5_108, false) - -40) < 0.1); // stable is token1: tick down = HBAR down
    assert.equal(hbarMovePct(100, 100, true), 0);
  });
});

describe("which headline moved the herd", () => {
  const d = (agent: string, action: DecisionRecord["action"], ids: number[]): DecisionRecord => ({
    v: 1,
    type: "decision",
    agent,
    action,
    basisItemIds: ids,
  });

  it("picks the item most agents on the herd's side cited", () => {
    const decisions = [d("Alpha", "sell", [4]), d("Gamma", "sell", [4, 5]), d("Delta", "sell", [5, 4]), d("Beta", "buy", [5]), d("Beta", "buy", [5])];
    assert.equal(citedHeadline(decisions, "sell")?.seq, 4);
    assert.equal(citedHeadline(decisions, "buy")?.seq, 5);
  });

  it("counts each agent once, so one agent repeating itself can't decide", () => {
    assert.equal(citedHeadline([d("Alpha", "sell", [3]), d("Alpha", "sell", [3]), d("Gamma", "sell", [2]), d("Delta", "sell", [2])], "sell")?.seq, 2);
  });

  it("prefers the newest item on a tie, and returns null with nothing cited", () => {
    assert.equal(citedHeadline([d("Alpha", "sell", [2]), d("Gamma", "sell", [3])], "sell")?.seq, 3);
    assert.equal(citedHeadline([d("Alpha", "hold", [2]), d("Gamma", "sell", [])], "sell"), null);
  });

  it("reads only decision records off the Chronicle", () => {
    const texts = [
      JSON.stringify({ v: 1, at: "x", type: "decision", agent: "Alpha", model: "m", action: "sell", usdc: 3, basisItemIds: [1], reason: "r" }),
      JSON.stringify({ v: 1, type: "trade", agent: "Alpha", outcome: "settled" }),
      "Agent executed tool bunker_swap_tool on with params {",
    ];
    assert.deepEqual(parseDecisions(texts), [d("Alpha", "sell", [1])]);
  });
});

describe("the item a judge reads", () => {
  it("drops the drill label: a judge must catch a fake on evidence alone", () => {
    const page = {
      items: [{ seq: 9, title: "t", url: "https://drill.doomsday.invalid/x", source: "drill-desk", publishedAt: "p", drill: true, publisher: "mirage", hash: "h1" }],
    };
    const item = parseItemPage(page, { seq: 9 });
    assert.deepEqual(Object.keys(item).sort(), ["publishedAt", "seq", "source", "title", "url"]);
    assert.throws(() => parseItemPage(page, { seq: 10 }), /no item 10/);
  });
});

describe("rationale", () => {
  it("always fits one HCS message", () => {
    const long = "x".repeat(400);
    const check = { result: "fail", detail: long } as const;
    const ruling: Ruling = {
      judge: "judge-a",
      model: "google:gemini-3.5-flash",
      incursion: "12",
      item: { seq: 3, source: "drill-desk", title: long },
      claims: [{ kind: "network_halt", subject: "hedera", direction: null, magnitudePct: null }],
      checks: { source: check, corroboration: check, onChain: check },
      verdict: "mirage",
      x402: "0.0.11718853@1796384000.123456789",
    };
    const message = rationale(ruling);
    assert.ok(Buffer.byteLength(message) <= 1024);
    assert.equal(JSON.parse(message).verdict, "mirage");
  });
});

describe("judging the item the herd read", () => {
  const page = { items: [{ seq: 3, title: "t", url: "https://drill.doomsday.invalid/x", source: "drill-desk", publishedAt: "p", hash: "abc" }] };
  const d = (agent: string, seq: number, hash?: string): DecisionRecord => ({
    v: 2,
    type: "decision",
    agent,
    action: "sell",
    basisItemIds: [seq],
    ...(hash ? { basis: [{ seq, hash }] } : {}),
  });

  it("carries the hash the herd recorded for the item it cited", () => {
    assert.deepEqual(citedHeadline([d("Alpha", 3, "abc"), d("Gamma", 3, "abc")], "sell"), { seq: 3, hash: "abc" });
  });

  it("accepts Herald's item when the hash matches, and refuses a different item under the same number", () => {
    assert.equal(parseItemPage(page, { seq: 3, hash: "abc" }).title, "t");
    assert.throws(() => parseItemPage(page, { seq: 3, hash: "def" }), /isn't the one the herd read/);
  });

  it("still reads records from before the agents recorded hashes", () => {
    assert.deepEqual(citedHeadline([d("Alpha", 3), d("Gamma", 3)], "sell"), { seq: 3 });
    assert.equal(parseItemPage(page, { seq: 3 }).title, "t");
  });
});
