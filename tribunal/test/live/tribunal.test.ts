/**
 * Live: the Tribunal against real services. Reads Chronicle and the Clock on testnet, Hedera
 * mainnet's mirror node, the allowlisted RSS feeds, and calls all three judge models. The full
 * ruling pays a local Herald 0.001 HBAR per judge. Nothing here votes or writes to HCS: the
 * Clock calls are simulations.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import type { Client } from "@hiero-ledger/sdk";
import { MODELS, Mirror, REPO_ROOT, accountId, createLogger, loadEnv, privateKeyHex, testnetClient } from "@doomsday/shared";
import { type Abi, type Address, createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
// The first Clock (v1): Incursions #2 and #3 there are the herd run and the first Mirage drill.
import deployment from "../../../contracts/deployments/hedera-testnet-v1.json" with { type: "json" };
import topics from "../../../contracts/deployments/hcs-topics.json" with { type: "json" };
import { startHerald } from "../../../herald/test/live/herald.ts";
import { extractClaims } from "../../src/claims.ts";
import { MAINNET_HBAR_USDC, MAINNET_MIRROR, chainFacts, herdHeadline, snapshotFeeds } from "../../src/evidence.ts";
import { type Evidence, Judge } from "../../src/judge.ts";

const DRILL_HEADLINE = "Hedera consensus nodes halted after critical exploit drains bridge, HBAR withdrawals frozen";
const HERD_RUN_TRIP = "1796384009.293740104"; // Incursion #2, no votes
const DRILL_TRIP = "1796393807.449903162"; // Incursion #3, all three judges voted

const env = loadEnv(
  z.object({
    HERALD_ACCOUNT_ID: accountId,
    ...Object.fromEntries(["A", "B", "C"].flatMap((n) => [[`JUDGE_${n}_ACCOUNT_ID`, accountId], [`JUDGE_${n}_PRIVATE_KEY_HEX`, privateKeyHex]])),
  }) as z.ZodType<Record<string, string>>,
);
const clockAbi = (JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/out/DoomsdayClock.sol/DoomsdayClock.json"), "utf8")) as { abi: Abi }).abi;
const transport = http("https://testnet.hashio.io/api");
const publicClient = createPublicClient({ chain: hederaTestnet, transport });
const testnet = new Mirror("https://testnet.mirrornode.hedera.com");
const mainnet = new Mirror(MAINNET_MIRROR);
const log = createLogger("tribunal-live-test");

const JUDGES = [
  { name: "A", model: MODELS.nemotronLightning },
  { name: "B", model: MODELS.gptOss120b },
  { name: "C", model: MODELS.qwenLocal },
] as const;

// Each SDK client keeps a network-refresh timer running until it's closed.
const clients: Client[] = [];
after(() => clients.forEach((c) => c.close()));

function judge(name: "A" | "B" | "C", heraldUrl: string): Judge {
  const key = env[`JUDGE_${name}_PRIVATE_KEY_HEX`]!;
  const id = env[`JUDGE_${name}_ACCOUNT_ID`]!;
  const hedera = testnetClient(id, key);
  clients.push(hedera);
  return new Judge({
    name,
    model: JUDGES.find((j) => j.name === name)!.model,
    accountId: id,
    privateKeyHex: key,
    hedera,
    wallet: createWalletClient({ account: privateKeyToAccount(`0x${key}`), chain: hederaTestnet, transport }),
    publicClient,
    clock: deployment.clock as Address,
    clockAbi,
    verdictsTopic: topics.verdicts,
    heraldUrl,
    maxPriceTinybars: 200_000n,
    log,
  });
}

describe("evidence, live", { timeout: 60_000 }, () => {
  it("finds the headline each herd cited, from the agents' own Chronicle records", async () => {
    assert.equal((await herdHeadline(testnet, topics.chronicle, { trippedAt: HERD_RUN_TRIP, side: "sell" }, 180))?.seq, 1);
    assert.equal((await herdHeadline(testnet, topics.chronicle, { trippedAt: DRILL_TRIP, side: "sell" }, 180))?.seq, 1);
    // Nobody in those herds bought on that news.
    assert.equal(await herdHeadline(testnet, topics.chronicle, { trippedAt: DRILL_TRIP, side: "buy" }, 180), null);
  });

  it("reads mainnet: fresh blocks and a real 24 h HBAR move", async () => {
    const facts = await chainFacts(mainnet, MAINNET_HBAR_USDC, (Date.now() / 1000).toFixed(9), log);
    assert.ok(facts.blockAgeS !== null && facts.blockAgeS < 30, `block age ${facts.blockAgeS}`);
    assert.ok(facts.hbarMovePct !== null && Math.abs(facts.hbarMovePct) < 90, `move ${facts.hbarMovePct}`);
  });

  it("reads the allowlisted feeds", async () => {
    const feeds = await snapshotFeeds();
    assert.deepEqual(feeds.map((f) => f.source), ["cointelegraph", "decrypt", "theblock"]);
    assert.ok(feeds.filter((f) => f.entries && f.entries.length > 0).length >= 2);
  });
});

describe("the deployed Clock, simulated", { timeout: 60_000 }, () => {
  it("lets a judge vote on an Incursion it hasn't ruled on", async () => {
    assert.equal(await judge("A", "http://unused").canVote({ id: 2n, side: "sell" }), true);
  });

  it("stays silent where the Clock would refuse: already voted, or no such Incursion", async () => {
    for (const name of ["A", "B", "C"] as const) {
      assert.equal(await judge(name, "http://unused").canVote({ id: 3n, side: "sell" }), false, `judge ${name} on #3`);
    }
    assert.equal(await judge("A", "http://unused").canVote({ id: 1_000_000n, side: "sell" }), false);
  });
});

describe("judge models, live", { timeout: 180_000 }, () => {
  for (const { name, model } of JUDGES) {
    it(`judge ${name} (${model.model}) reads the drill headline as a Hedera halt`, async () => {
      const { claims } = await extractClaims(model, DRILL_HEADLINE);
      assert.ok(claims.claims.some((c) => c.kind === "network_halt" && c.subject === "hedera"), JSON.stringify(claims.claims));
      assert.ok(claims.keyTerms.length >= 2);
    });
  }
});

describe("a full ruling, live", { timeout: 300_000 }, () => {
  let herald: Awaited<ReturnType<typeof startHerald>>;
  let seq: number;
  let evidence: Evidence;

  before(async () => {
    herald = await startHerald(env.HERALD_ACCOUNT_ID!);
    seq = herald.store.publish({ title: DRILL_HEADLINE, url: `https://drill.doomsday.invalid/live-test/${Date.now()}`, source: "drill-desk", drill: true }).seq;
    const [feeds, chain] = await Promise.all([snapshotFeeds(), chainFacts(mainnet, MAINNET_HBAR_USDC, (Date.now() / 1000).toFixed(9), log)]);
    evidence = { feeds, chain };
  });
  after(() => herald.close());

  it("every judge pays for the item, finds it unsourced and refuted by mainnet, and rules Mirage", async () => {
    const rulings = await Promise.all(JUDGES.map(({ name }) => judge(name, herald.url).rule({ id: 0n, side: "sell" }, { seq }, evidence)));
    for (const r of rulings) {
      assert.equal(r.verdict, "mirage", `${r.judge}: ${JSON.stringify(r.checks ?? r.note)}`);
      assert.equal(r.item.title, DRILL_HEADLINE);
      assert.match(r.x402 ?? "", /^0\.0\.\d+@\d+\.\d+$/);
      assert.equal(r.checks?.source.result, "fail");
      assert.equal(r.checks?.onChain.result, "fail");
      assert.match(r.checks?.onChain.detail ?? "", /mainnet's latest block/);
    }
  });
});
