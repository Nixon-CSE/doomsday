import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { vendorOf } from "../src/lib/agents";
import { hearingOf, verdictOf } from "../src/lib/council";
import { RECORD_LAG_S, headingOf, midnightTally, replayFrame } from "../src/lib/frame";
import type { Ruling, Trade } from "../src/lib/hedera";
import { handAngles, statusOf } from "../src/lib/words";
import { RULES, decoy } from "./fixtures";

const NOW = 1_800_000_000;

describe("headingOf", () => {
  it("follows the last trade inside the herd window, and goes still after it", () => {
    assert.equal(headingOf(0, NOW - 10, NOW, 60), "sell");
    assert.equal(headingOf(NOW - 10, 0, NOW, 60), "buy");
    assert.equal(headingOf(0, NOW - 60, NOW, 60), "idle");
    assert.equal(headingOf(NOW - 5, NOW - 20, NOW, 60), "buy");
  });
});

describe("replayFrame on the 17:11 Mirage run", () => {
  const trip = decoy.events.find((e) => e.name === "IncursionTripped");
  assert.ok(trip);

  it("shows the strike: Midnight, three sellers, the trip as the newest Clock row", () => {
    const f = replayFrame(decoy, trip.atS, RULES, []);
    assert.equal(f.state, "Midnight");
    assert.equal(f.herd.sell.agents, 3);
    assert.deepEqual(
      f.agents.filter((a) => a.heading === "sell").map((a) => a.key),
      ["alpha", "gamma", "delta"],
    );
    assert.ok(f.clockRows.some((r) => r.name === "IncursionTripped" && r.tx === trip.tx));
  });

  it("names each agent's model maker from the record, never a guess", () => {
    const f = replayFrame(decoy, decoy.startedAt + 40, RULES, []);
    assert.equal(f.agents.find((a) => a.key === "epsilon")?.vendor?.maker, "Alibaba");
    assert.equal(f.agents.find((a) => a.key === "delta")?.vendor?.maker, "OpenAI");
    assert.equal(f.agents.find((a) => a.key === "alpha")?.vendor?.maker, "Google");
  });

  it("counts no fill during Midnight and the Clock's four refusals, though Gamma's Dawn fill was recorded after the strike", () => {
    assert.deepEqual(midnightTally(replayFrame(decoy, decoy.endS, RULES, [])), { fills: 0, refused: 4 });
  });
});

describe("midnightTally without settled states (live)", () => {
  const trade = (at: number, over: Partial<Trade>): Trade => ({ type: "trade", agent: "beta", side: "sell", at, ...over });

  it("is undefined before any Midnight was seen", () => {
    assert.equal(midnightTally({ records: [], midnights: [], settledIn: {} }), undefined);
  });

  it("treats a fill recorded inside the record lag as settled before the strike", () => {
    const span: [number, number][] = [[NOW, NOW + 180]];
    const early = trade(NOW + RECORD_LAG_S - 1, { outcome: "settled" });
    const late = trade(NOW + RECORD_LAG_S + 5, { outcome: "settled" });
    assert.equal(midnightTally({ records: [early], midnights: span, settledIn: {} })?.fills, 0);
    assert.equal(midnightTally({ records: [late], midnights: span, settledIn: {} })?.fills, 1);
  });
});

describe("statusOf", () => {
  const t = (over: Partial<Trade>): Trade => ({ type: "trade", agent: "alpha", side: "sell", at: NOW, ...over });

  it("tells a kept Held transaction from a Sealed revert, both refusals by the Clock", () => {
    assert.deepEqual([statusOf(t({ outcome: "held", reason: "Held(1)" })).label, statusOf(t({ outcome: "held", reason: "Held(1)" })).reason], ["REFUSED", "Held · Midnight"]);
    const sealed = statusOf(t({ outcome: "refused", reason: "Sealed(2, 1796405542, 2)" }));
    assert.equal(sealed.reason, "Sealed · buys sealed");
    assert.match(sealed.onChain, /reverted by the Clock/);
  });

  it("keeps the pool's slippage floor apart from the Clock", () => {
    assert.equal(statusOf(t({ outcome: "refused", reason: "Error(Too little received)" })).label, "NOT FILLED");
  });

  it("marks an exit settled in Eclipse as paced", () => {
    assert.equal(statusOf(t({ outcome: "settled" }), "Eclipse").label, "PACED SETTLED");
    assert.equal(statusOf(t({ outcome: "settled" }), "Dawn").label, "ALLOWED");
  });
});

describe("handAngles", () => {
  it("points both hands at 12 at Midnight, and turns back the short way", () => {
    assert.deepEqual(handAngles(60), { minute: 0, hour: 0 });
    assert.ok(Math.abs(handAngles(45).minute + Math.PI / 2) < 1e-9);
    assert.ok(handAngles(57).minute < 0 && handAngles(57).minute > handAngles(53).minute);
  });
});

describe("vendorOf", () => {
  it("reads the model ids the agents and judges record", () => {
    assert.deepEqual(vendorOf("groq:openai/gpt-oss-120b"), { maker: "OpenAI", family: "GPT-OSS", model: "gpt-oss-120b", host: "Groq" });
    assert.deepEqual(vendorOf("google:gemini-3.5-flash"), { maker: "Google", family: "Gemini", model: "gemini-3.5-flash" });
    assert.deepEqual(vendorOf("ollama:qwen2.5:3b"), { maker: "Alibaba", family: "Qwen", model: "qwen2.5:3b", host: "local" });
  });
});

describe("the council", () => {
  const ruling = (judge: string, verdict: Ruling["verdict"]): Ruling => ({
    type: "ruling",
    judge,
    model: "groq:openai/gpt-oss-120b",
    incursion: "5",
    verdict,
    item: { seq: 2, source: "drill-desk", title: "Exploit drains bridge" },
    claims: [{ kind: "network_halt", subject: "hedera", direction: null, magnitudePct: null }],
    checks: {
      source: { result: "fail", detail: "no public feed" },
      corroboration: { result: "unknown", detail: "0 of 3" },
      onChain: { result: "fail", detail: "blocks are flowing" },
    },
    at: NOW,
  });

  it("seats each judge, shows the claim its model extracted and the gates' results", () => {
    const h = hearingOf([ruling("judge-b", "mirage"), ruling("judge-a", "mirage")], { real: 0, mirage: 2 }, RULES);
    assert.deepEqual(
      h.seats.map((s) => s.vote),
      ["DECOY", "DECOY", "STANDBY"],
    );
    assert.equal(h.seats[0]?.claim, "network halt · Hedera");
    assert.deepEqual(
      h.gates.map((g) => g.result),
      ["fail", "unknown", "fail"],
    );
    assert.equal(h.verdict.title, "FAKE (MIRAGE) — HALT EXTENDED TO 15 MIN");
  });

  it("reads a REAL as paced exits after the default halt, and no decision as the default", () => {
    assert.equal(verdictOf({ real: 2, mirage: 0 }, RULES, true).title, "REAL — PACED EXIT 10% / 5 MIN");
    assert.equal(verdictOf({ real: 1, mirage: 1 }, RULES, true).tone, "open");
    // The detail counts the votes actually cast: the third vote can land after the verdict (Incursion 5: 3 of 3).
    assert.match(verdictOf({ real: 0, mirage: 3 }, RULES, true).detail, /^3 of 3 judges found the headline false/);
    assert.match(verdictOf({ real: 2, mirage: 1 }, RULES, true).detail, /^2 of 3 judges confirmed it/);
    assert.equal(verdictOf(undefined, RULES, false).tone, "idle");
  });
});
