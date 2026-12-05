import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { headingsAt, herdAt, midnightsAt, settledStates, stateAt, timeline, totalValueOf, votesAt } from "../src/lib/replay";
import { RULES, decoy, drop, hbar } from "./fixtures";

const trip = decoy.events.find((e) => e.name === "IncursionTripped");
assert.ok(trip);
const T0 = decoy.startedAt;

describe("stateAt, on the 4 Dec 17:11 Mirage run", () => {
  it("is Dawn until the trip, and Midnight from the trip", () => {
    assert.equal(stateAt(decoy, trip.atS - 1, RULES).state, "Dawn");
    assert.equal(stateAt(decoy, trip.atS, RULES).state, "Midnight");
  });

  it("holds Midnight to 15 minutes from the trip once the judges ruled MIRAGE", () => {
    const { state, relaxesAt } = stateAt(decoy, T0 + 60, RULES);
    assert.equal(state, "Midnight");
    assert.equal(relaxesAt, 1796405242);
  });

  it("steps down one state per relaxStep after the halt, as the run's own Sealed reverts say", () => {
    // Epsilon's buy at +961 s reverted Sealed(2, 1796405542, …): Eclipse until 1796405542.
    assert.deepEqual(stateAt(decoy, T0 + 961.6, RULES), { state: "Eclipse", relaxesAt: 1796405542 });
    // At +1263 s, Sealed(1, 1796405842, …): Dusk until 1796405842.
    assert.deepEqual(stateAt(decoy, T0 + 1263.9, RULES), { state: "Dusk", relaxesAt: 1796405842 });
    assert.equal(stateAt(decoy, 1796405842, RULES).state, "Dawn");
  });

  it("reads the Collapse run's price strike the same way", () => {
    assert.equal(stateAt(drop, drop.startedAt + 33.7, RULES).state, "Midnight");
    assert.deepEqual(stateAt(drop, drop.startedAt + 214.9, RULES), { state: "Eclipse", relaxesAt: 1796448879 });
  });
});

describe("the herd", () => {
  it("derives all bound value from the trip, so the Meter reads the Clock's own 59.11% at the trip", () => {
    assert.equal(herdAt(decoy, trip.atS, RULES).sell.shareBps, Number(trip.args.shareBps));
    assert.equal(herdAt(decoy, trip.atS, RULES).sell.agents, Number(trip.args.herd));
  });

  it("counts fewer sellers before the trip, with a smaller share", () => {
    const before = herdAt(decoy, trip.atS - 5, RULES).sell;
    assert.equal(before.agents, 1);
    assert.ok((before.shareBps ?? 0) > 0 && (before.shareBps ?? 0) < 5000);
  });

  it("lets a seller drop out of the herd once its report leaves the 60 s window", () => {
    assert.equal(herdAt(decoy, trip.atS + 61, RULES).sell.agents, 0);
    assert.deepEqual(headingsAt(decoy, trip.atS + 61, RULES), {});
    assert.equal(headingsAt(decoy, trip.atS, RULES).delta, "sell");
  });

  it("takes the total from the books when a run recorded them, and has none to give otherwise", () => {
    assert.ok(Math.abs((totalValueOf(hbar, RULES) ?? 0) - 15_940_365) < 2);
    assert.equal(totalValueOf(drop, RULES), undefined);
    assert.deepEqual(herdAt(drop, drop.endS, RULES).sell, { agents: 0, shareBps: 0 });
  });
});

describe("votes, Midnight spans and settled states", () => {
  it("counts the three MIRAGE votes as they land", () => {
    assert.deepEqual(votesAt(decoy, T0 + 40), { real: 0, mirage: 0, by: {} });
    const done = votesAt(decoy, T0 + 60);
    assert.equal(done.mirage, 3);
    assert.equal(Object.keys(done.by).length, 3);
  });

  it("merges the MIRAGE extension into the Midnight it extended", () => {
    assert.deepEqual(midnightsAt(decoy, decoy.endS), [[trip.atS, 1796405242]]);
  });

  it("knows Gamma's sell settled at Dawn, just before the strike", () => {
    const gamma = decoy.events.find((e) => e.name === "Swapped" && e.agent === "gamma");
    assert.equal(settledStates(decoy)[gamma?.tx.toLowerCase() ?? ""], "Dawn");
  });
});

describe("timeline", () => {
  const tl = timeline(decoy, RULES);

  it("plays a 21-minute run in well under a minute", () => {
    assert.ok(decoy.endS - decoy.startedAt > 1200);
    assert.ok(tl.duration < 60, `plays for ${tl.duration.toFixed(1)} s`);
  });

  it("never runs backwards, and ends at the run's end", () => {
    let last = -Infinity;
    for (let p = 0; p <= tl.duration; p += 0.05) {
      const t = tl.toRun(p);
      assert.ok(t >= last, `went back at ${p}`);
      last = t;
    }
    assert.equal(tl.toRun(tl.duration), decoy.endS);
    assert.equal(tl.toRun(0), decoy.startedAt);
  });

  it("reaches the strike within ten seconds of pressing play", () => {
    const p = Array.from({ length: 400 }, (_, i) => i * 0.05).find((x) => tl.toRun(x) >= trip.atS);
    assert.ok(p !== undefined && p < 10, `strike at ${p}`);
  });

  it("says when it is skipping a quiet stretch", () => {
    assert.ok(Array.from({ length: 600 }, (_, i) => i * 0.1).some((p) => tl.skipping(p)));
    assert.equal(tl.skipping(-1), false);
  });
});
