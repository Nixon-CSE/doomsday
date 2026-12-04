import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keeperAction } from "../src/rule.ts";

// The deployed Clock: a 3,365-tick (40%) Petrov threshold, readings older than 900 s are replaced.
const calm = { tick: -76_000, lastTick: -76_100, lastTickAt: 1_000, jumpSeenAt: 0, petrovTicks: 3_365, maxPriceAge: 900 };
const at = (nowS: number) => ({ nowS, refreshAfterS: 720, confirmAfterS: 3 });

describe("keeperAction", () => {
  it("does nothing while the price is calm and the reading fresh", () => {
    assert.equal(keeperAction(calm, at(1_300)), null);
  });

  it("marks a jump past the threshold, either way", () => {
    assert.equal(keeperAction({ ...calm, tick: -76_100 - 3_366 }, at(1_010)), "jump");
    assert.equal(keeperAction({ ...calm, tick: -76_100 + 3_366 }, at(1_010)), "jump");
    assert.equal(keeperAction({ ...calm, tick: -76_100 + 3_365 }, at(1_010)), null, "exactly at the threshold is not a jump");
  });

  it("confirms a pending jump only in a later second", () => {
    const pending = { ...calm, tick: -80_000, jumpSeenAt: 1_010 };
    assert.equal(keeperAction(pending, at(1_011)), null);
    assert.equal(keeperAction(pending, at(1_013)), "confirm");
  });

  it("refreshes a reading before the Clock would discard it", () => {
    assert.equal(keeperAction(calm, at(1_000 + 721)), "refresh");
  });

  it("only refreshes when the reading is already too old to compare a jump against", () => {
    assert.equal(keeperAction({ ...calm, tick: -80_000 }, at(1_000 + 901)), "refresh");
  });
});
