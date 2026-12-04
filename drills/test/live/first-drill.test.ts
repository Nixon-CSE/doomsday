/**
 * Live: the first Mirage drill (docs/DEPLOYMENTS.md) as the ledger records it. If any claim we make
 * about that run stops being true on-chain, this fails. Read-only.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { Mirror, REPO_ROOT, loadEnv } from "@doomsday/shared";
import { type Abi, type Address, type Hex, createPublicClient, decodeErrorResult, getAddress, http, parseAbi } from "viem";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
// The drill ran on the first Clock (v1), before the redeploy onto the drill pool.
import deployment from "../../../contracts/deployments/hedera-testnet-v1.json" with { type: "json" };
import topics from "../../../contracts/deployments/hcs-topics.json" with { type: "json" };
import { decodeClockEvent } from "../../src/clock-events.ts";

const out = (name: string) =>
  (JSON.parse(readFileSync(resolve(REPO_ROOT, `contracts/out/${name}.sol/${name}.json`), "utf8")) as { abi: Abi }).abi;
const clockAbi = out("DoomsdayClock");
const vaultAbi = out("BunkerVault");
const record = JSON.parse(readFileSync(resolve(REPO_ROOT, "drills/runs/mirage-2026-12-04T14-16-18-226Z.json"), "utf8")) as {
  startedAt: number;
  events: { atS: number; name: string; tx: string; args: Record<string, string> }[];
};
const env = loadEnv(
  z.object(Object.fromEntries(["A", "B", "C"].flatMap((n) => [[`JUDGE_${n}_ACCOUNT_ID`, z.string()], [`JUDGE_${n}_EVM_ADDRESS`, z.string()]]))) as z.ZodType<
    Record<string, string>
  >,
);

const mirror = new Mirror("https://testnet.mirrornode.hedera.com");
const publicClient = createPublicClient({ chain: hederaTestnet, transport: http("https://testnet.hashio.io/api") });
// v1's own interface (its verified source): votesFor returned which judges voted, as bitmasks.
const V1_CLOCK_ABI = parseAbi([
  "function votesFor(uint64) view returns (uint8 real, uint8 mirage)",
  "function judgeA() view returns (address)",
  "function judgeB() view returns (address)",
  "function judgeC() view returns (address)",
  "function incursions(uint64) view returns (uint64 trippedAt, uint8 direction, uint8 herd, uint16 shareBps)",
]);
const clock = (functionName: string, args: unknown[] = []) =>
  publicClient.readContract({ address: deployment.clock as Address, abi: V1_CLOCK_ABI, functionName: functionName as never, args: args as never });
const agentOf = new Map(Object.entries(deployment.bunkers).map(([k, a]) => [a.toLowerCase(), k.replace("VARIANT_", "").toLowerCase()]));

describe("the first Mirage drill, on the ledger", { timeout: 90_000 }, () => {
  it("the Clock's logs decode to the run's saved record, event for event", async () => {
    // The drill stops following at the deciding vote; judge C's later third vote isn't in the record.
    const upTo = (record.events.at(-1)!.atS + 0.5).toFixed(9);
    const logs = await mirror.logs(deployment.clock, record.startedAt.toFixed(9), upTo);
    const events = logs.map((l) => decodeClockEvent(clockAbi, agentOf, l)).filter((e) => e !== undefined);
    assert.deepEqual(
      events.map((e) => [e.name, e.tx]),
      record.events.map((e) => [e.name, e.tx]),
    );
    const trip = events.find((e) => e.name === "IncursionTripped")!;
    assert.deepEqual(trip.args, { id: "3", direction: "reduce", herd: "3", shareBps: "7499" });
    assert.deepEqual(events.find((e) => e.name === "VerdictReached")!.args, { incursionId: "3", verdict: "mirage", applied: "true" });
    assert.ok(events.filter((e) => e.name === "Raised").every((e) => e.args.state === "Midnight"));
  });

  it("all three judges voted Mirage on Incursion #3, and only judges can", async () => {
    const [real, mirage] = (await clock("votesFor", [3n])) as [number, number];
    // votesFor returns which judges voted each way, as a bitmask: 0b111 is all three.
    assert.equal(real, 0);
    assert.equal(mirage, 0b111);
    const onChain = await Promise.all(["judgeA", "judgeB", "judgeC"].map((f) => clock(f) as Promise<Address>));
    assert.deepEqual(onChain, ["A", "B", "C"].map((n) => getAddress(env[`JUDGE_${n}_EVM_ADDRESS`]!)));
  });

  it("the three rulings are on the Verdicts topic, each from its own judge, each paid for", async () => {
    const messages = await mirror.messages(topics.verdicts, "1796393800", "1796393900");
    const rulings = messages.map((m) => ({ payer: m.payer, ...JSON.parse(m.text) })) as {
      payer: string;
      type: string;
      incursion: string;
      verdict: string;
      x402?: string;
    }[];
    assert.equal(rulings.length, 3);
    assert.deepEqual(new Set(rulings.map((r) => r.payer)), new Set(["A", "B", "C"].map((n) => env[`JUDGE_${n}_ACCOUNT_ID`])));
    for (const r of rulings) {
      assert.equal(r.type, "ruling");
      assert.equal(r.incursion, "3");
      assert.equal(r.verdict, "mirage");
      assert.match(r.x402 ?? "", /^0\.0\.\d+@/);
      assert.ok(Buffer.byteLength(JSON.stringify(r)) < 1100);
    }
  });

  it("Alpha's and Epsilon's sells were refused on-chain with Sealed(Midnight)", async () => {
    for (const tx of [
      "0xe48de5de66c66bfed79a0b9221a2841094b04572b8b1a454d04e30bd1b5f186e",
      "0x48696f62f194b3190593979e95cfb0be9c7d388deff5f1f1ed2bb5a56e81dfea",
    ]) {
      const res = await fetch(`https://testnet.mirrornode.hedera.com/api/v1/contracts/results/${tx}`);
      const body = (await res.json()) as { result: string; error_message: Hex };
      assert.equal(body.result, "CONTRACT_REVERT_EXECUTED");
      const err = decodeErrorResult({ abi: vaultAbi, data: body.error_message });
      assert.equal(err.errorName, "Sealed");
      assert.equal(Number((err.args as readonly unknown[])[0]), 3); // State.Midnight
    }
  });

  it("the Clock recorded the Incursion as the herd that tripped it", async () => {
    const [trippedAt, direction, herd, shareBps] = (await clock("incursions", [3n])) as [bigint, number, number, number];
    // Hedera's block.timestamp is the record block's start, a moment before the trip's consensus time (…807.45).
    assert.equal(trippedAt, 1796393806n);
    assert.deepEqual([direction, herd, shareBps], [1, 3, 7499]);
  });
});
