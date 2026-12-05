import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Endpoint, type Poll, passed, summarise } from "../src/soak-summary.ts";

const poll = (endpoint: Endpoint, ms: number, healthy = true): Poll => ({ at: "2026-12-06T00:00:00.000Z", endpoint, status: healthy ? 200 : 503, ms, healthy, note: "" });

describe("soak summary", () => {
  it("counts each endpoint on its own, with the slowest and median poll", () => {
    const polls = [poll("herald", 300), poll("herald", 100), poll("herald", 200), poll("attester", 50, false)];
    assert.deepEqual(summarise(polls, "herald"), { polls: 3, healthy: 3, slowestMs: 300, medianMs: 200 });
    assert.deepEqual(summarise(polls, "attester"), { polls: 1, healthy: 0, slowestMs: 50, medianMs: 50 });
  });

  it("passes only when every planned poll of both endpoints ran and was healthy", () => {
    const good = [poll("herald", 1), poll("attester", 1), poll("herald", 1), poll("attester", 1)];
    assert.equal(passed(good, 2), true);
    assert.equal(passed(good, 3), false, "a poll that never ran is not a pass");
    assert.equal(passed([...good.slice(0, 3), poll("attester", 1, false)], 2), false);
  });

  it("an empty soak passes nothing", () => {
    assert.equal(passed([], 60), false);
    assert.deepEqual(summarise([], "herald"), { polls: 0, healthy: 0, slowestMs: 0, medianMs: 0 });
  });
});
