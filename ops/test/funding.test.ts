import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fundingPlan } from "../src/funding.ts";

const H = 100_000_000n; // one HBAR in tinybars
const needs = [
  { role: "HERALD", balance: 9n * H, target: 25n * H },
  { role: "JUDGE_A", balance: 9n * H, target: 10n * H },
  { role: "VARIANT_ALPHA", balance: 20n * H, target: 40n * H },
];

describe("fundingPlan", () => {
  it("tops everyone up when the operator can afford it, and keeps the reserve", () => {
    assert.deepEqual(fundingPlan(needs, 100n * H, 30n * H), [
      { role: "HERALD", amount: 16n * H, short: 0n },
      { role: "JUDGE_A", amount: 1n * H, short: 0n },
      { role: "VARIANT_ALPHA", amount: 20n * H, short: 0n },
    ]);
  });

  it("funds infrastructure first and never dips into the reserve", () => {
    const plan = fundingPlan(needs, 50n * H, 30n * H); // 20 HBAR to spend
    assert.deepEqual(plan, [
      { role: "HERALD", amount: 16n * H, short: 0n },
      { role: "JUDGE_A", amount: 1n * H, short: 0n },
      { role: "VARIANT_ALPHA", amount: 3n * H, short: 17n * H },
    ]);
  });

  it("sends nothing at all from an operator at or under its reserve", () => {
    assert.ok(fundingPlan(needs, 30n * H, 30n * H).every((p) => p.amount === 0n));
    assert.ok(fundingPlan(needs, 3_000_000n, 30n * H).every((p) => p.amount === 0n));
  });

  it("skips roles already at their target", () => {
    assert.deepEqual(fundingPlan([{ role: "JUDGE_B", balance: 12n * H, target: 10n * H }], 100n * H, 30n * H), []);
  });
});
