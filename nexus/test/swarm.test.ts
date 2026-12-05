import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ClockView, Ruling, Trade } from "../src/lib/hedera";
import { alignmentOf, headingOf, latestHearing, pulsesSince, swarmInput } from "../src/lib/swarm";

const NOW = 1_800_000_000;

function clock(over: Partial<ClockView> = {}): ClockView {
  return {
    state: "Dawn",
    relaxesAt: 0,
    usdPerHbar: 0.02,
    incursions: 0,
    rules: { herdMin: 3, herdShareBps: 5000, herdWindow: 60 },
    herd: { sell: { agents: 0, shareBps: 0 }, buy: { agents: 0, shareBps: 0 } },
    bunkers: ["alpha", "beta"].map((agent) => ({ agent, valueUsd: 0, lastBuyAt: 0, lastSellAt: 0 })),
    ...over,
  };
}

describe("headingOf", () => {
  it("follows the last trade inside the herd window", () => {
    assert.equal(headingOf(0, NOW - 10, NOW, 60), "sell");
    assert.equal(headingOf(NOW - 10, 0, NOW, 60), "buy");
  });

  it("goes still once the trade leaves the window, as the Clock stops counting it", () => {
    assert.equal(headingOf(0, NOW - 60, NOW, 60), "idle");
    assert.equal(headingOf(0, 0, NOW, 60), "idle");
  });

  it("takes the later side when an agent did both", () => {
    assert.equal(headingOf(NOW - 5, NOW - 20, NOW, 60), "buy");
    assert.equal(headingOf(NOW - 20, NOW - 5, NOW, 60), "sell");
  });
});

describe("swarmInput", () => {
  it("is the Meter's larger share, and weights each flock by its agent's bound value", () => {
    const input = swarmInput(
      clock({
        herd: { sell: { agents: 3, shareBps: 9400 }, buy: { agents: 1, shareBps: 600 } },
        bunkers: [
          { agent: "alpha", valueUsd: 3, lastBuyAt: 0, lastSellAt: NOW - 5 },
          { agent: "beta", valueUsd: 1, lastBuyAt: 0, lastSellAt: 0 },
        ],
      }),
      NOW,
    );
    assert.equal(input.alignment, 0.94);
    assert.deepEqual(
      input.flocks.map((f) => [f.agent, f.heading, f.weight]),
      [
        ["alpha", "sell", 0.75],
        ["beta", "idle", 0.25],
      ],
    );
  });

  it("splits the weight evenly when nothing is bound yet", () => {
    assert.deepEqual(
      swarmInput(clock(), NOW).flocks.map((f) => f.weight),
      [0.5, 0.5],
    );
  });

  it("never reads more than full alignment", () => {
    assert.equal(alignmentOf(clock({ herd: { sell: { agents: 5, shareBps: 12_000 }, buy: { agents: 0, shareBps: 0 } } })), 1);
  });
});

describe("pulsesSince", () => {
  const trade = (at: number, over: Partial<Trade> = {}): Trade => ({ type: "trade", agent: "beta", side: "buy", at, ...over });

  it("flashes only trades that land after the page opened", () => {
    assert.deepEqual(
      pulsesSince([trade(NOW - 1, { outcome: "settled" }), trade(NOW + 1, { outcome: "settled" })], NOW).map((p) => p.key),
      [`${NOW + 1}:beta`],
    );
  });

  it("is gold when the Clock stopped the trade, emerald when it settled", () => {
    const [sealed, held, settled] = pulsesSince(
      [
        trade(NOW + 1, { outcome: "refused", reason: "Sealed(1)" }),
        trade(NOW + 2, { outcome: "held", reason: "Held(5)" }),
        trade(NOW + 3, { outcome: "settled" }),
      ],
      NOW,
    );
    assert.deepEqual([sealed?.tone, held?.tone, settled?.tone], ["gold", "gold", "ok"]);
  });
});

describe("latestHearing", () => {
  const ruling = (judge: string, incursion: string, verdict: Ruling["verdict"], withChecks = true): Ruling => ({
    type: "ruling",
    judge,
    model: "x:y",
    incursion,
    verdict,
    item: { seq: 2, source: "drill-desk", title: "Exploit drains bridge" },
    checks: withChecks
      ? {
          source: { result: "fail", detail: "no public feed" },
          corroboration: { result: "unknown", detail: "0 of 3 carry it" },
          onChain: { result: "pass", detail: "balance moved" },
        }
      : null,
    at: NOW,
  });

  it("shows the newest Incursion's checks, in the order the footer names them", () => {
    const hearing = latestHearing([ruling("judge-a", "4", "real"), ruling("judge-a", "5", "mirage", false), ruling("judge-b", "5", "mirage")]);
    assert.equal(hearing?.incursion, 5);
    assert.deepEqual(
      hearing?.checks.map((c) => `${c.label} ${c.word}`),
      ["Provenance Failed", "Feeds Unchecked", "On-chain Confirmed"],
    );
    assert.deepEqual(hearing?.verdicts, ["mirage", "mirage"]);
  });

  it("is empty before any Incursion is heard", () => {
    assert.equal(latestHearing([]), undefined);
  });
});
