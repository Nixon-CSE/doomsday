/**
 * Live: the Hedera testnet and mainnet mirror nodes, read-only. Anchored to records we know exist
 * (the first herd run and the first Mirage drill, docs/DEPLOYMENTS.md).
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keccak256, toHex } from "viem";
// Anchored to records on the first Clock (v1) and the testnet USDC pool it used.
import deployment from "../../../contracts/deployments/hedera-testnet-v1.json" with { type: "json" };
import topics from "../../../contracts/deployments/hcs-topics.json" with { type: "json" };
import { Mirror, toSeconds } from "../../src/mirror.ts";

const testnet = new Mirror("https://testnet.mirrornode.hedera.com");
const mainnet = new Mirror("https://mainnet.mirrornode.hedera.com");
const INCURSION = keccak256(toHex("IncursionTripped(uint64,uint8,uint256,uint256)"));
const SWAP = keccak256(toHex("Swap(address,address,int256,int256,uint160,uint128,int24)"));
const DRILL_TRIP = { at: "1796393807.449903162", tx: "0xb532639f8b5a87b50d11bcde4ddb2041cd68fe91004a335913b70a90d9ea77c5" };

describe("mirror node, live", { timeout: 60_000 }, () => {
  it("finds the drill's Incursion by topic, inside a time window", async () => {
    const logs = await testnet.logs(deployment.clock, "1796393800", "1796393820", INCURSION);
    assert.equal(logs.length, 1);
    assert.equal(logs[0]!.timestamp, DRILL_TRIP.at);
    assert.equal(logs[0]!.txHash, DRILL_TRIP.tx);
    assert.equal(BigInt(logs[0]!.topics[1]!), 3n); // indexed incursion id
  });

  it("returns every Clock log in a window, oldest first", async () => {
    // The first Mirage drill: reports, the trip, Midnight, three votes and the verdict.
    const logs = await testnet.logs(deployment.clock, "1796393800", "1796393860");
    assert.ok(logs.length >= 10, `expected the drill's reports, trip and votes, got ${logs.length}`);
    const times = logs.map((l) => toSeconds(l.timestamp));
    assert.deepEqual(times, [...times].sort((a, b) => a - b));
  });

  it("finds the newest swap at or before a moment, never after it", async () => {
    const swap = await testnet.lastLogBefore(deployment.pool, DRILL_TRIP.at, SWAP);
    assert.ok(swap, "the testnet pool has swaps in the last 6 days");
    assert.ok(toSeconds(swap.timestamp) <= toSeconds(DRILL_TRIP.at));
    assert.equal(swap.topics[0], SWAP);
  });

  it("decodes the herd run's Chronicle messages, paid for by the agents", async () => {
    const messages = await testnet.messages(topics.chronicle, "1796383900", "1796384060");
    const decisions = messages.filter((m) => m.text.startsWith("{") && JSON.parse(m.text).type === "decision");
    assert.equal(decisions.length, 5);
    assert.ok(decisions.every((m) => /^0\.0\.\d+$/.test(m.payer)));
    assert.equal(new Set(decisions.map((m) => m.payer)).size, 5, "five agents, five accounts");
  });

  it("reports block age on both networks", async () => {
    const [t, m] = await Promise.all([testnet.latestBlockAge(), mainnet.latestBlockAge()]);
    assert.ok(t >= 0 && t < 30, `testnet block age ${t}`);
    assert.ok(m >= 0 && m < 30, `mainnet block age ${m}`);
  });

  it("surfaces the mirror node's own reason when it refuses a query", async () => {
    await assert.rejects(testnet.logs(deployment.clock, "1", String(Date.now() / 1000), INCURSION), /mirror 400 .*7d/);
  });
});
