/**
 * Copies the public addresses Nexus needs out of contracts/deployments into src/deployment.json, and
 * the recorded drill runs it replays out of drills/runs into src/replays.json, so the app needs nothing
 * else at runtime. On Vercel, the Root Directory is `nexus` with files outside it included, so this
 * script can read them at build time. No keys are involved.
 */
import { readFileSync, writeFileSync } from "node:fs";

const read = (file) => JSON.parse(readFileSync(new URL(`../../contracts/deployments/${file}`, import.meta.url), "utf8"));
const deployment = read("hedera-testnet.json");
const topics = read("hcs-topics.json");
const pool = read("drill-pool.json");

const out = {
  network: "testnet",
  // Topics outlive deployments; Nexus shows what happened on this Clock, from when it was deployed.
  deployedAt: deployment.deployedAt,
  clock: deployment.clock,
  pool: deployment.pool,
  stable: { address: deployment.stable, tokenId: pool.dusd.tokenId, symbol: "DUSD" },
  bunkers: Object.fromEntries(
    Object.entries(deployment.bunkers).map(([key, address]) => [key.replace("VARIANT_", "").toLowerCase(), address]),
  ),
  topics: { chronicle: topics.chronicle, verdicts: topics.verdicts, heraldLog: topics.heraldLog, portLog: topics.portLog },
};
writeFileSync(new URL("../src/deployment.json", import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.log("nexus: deployment synced", out.clock);

// The saved drill runs the page can replay. Copied as recorded (drills/runs is never edited by hand);
// only the fields the replay reads are kept, so the bundle stays small.
const RUNS = {
  decoy: "mirage-2026-12-04T17-11-52-312Z.json",
  drop: "collapse-2026-12-05T05-26-28-317Z.json",
  hbar2024: "replay-2026-12-04T17-58-15-125Z.json",
};
const KEEP = ["drill", "startedAt", "headline", "replayOf", "outcome", "dump", "events", "clockEvents", "vaultEvents", "chronicle"];
const replays = Object.fromEntries(
  Object.entries(RUNS).map(([id, file]) => {
    const run = JSON.parse(readFileSync(new URL(`../../drills/runs/${file}`, import.meta.url), "utf8"));
    return [id, { file, ...Object.fromEntries(KEEP.filter((k) => k in run).map((k) => [k, run[k]])) }];
  }),
);
writeFileSync(new URL("../src/replays.json", import.meta.url), `${JSON.stringify(replays)}\n`);
console.log("nexus: replays synced", Object.keys(replays).join(", "));

// The "another chain" chapter: one Bloxchain port demo on Base Sepolia and the spike drill that struck
// Midnight during it. Copied as recorded; only the fields the chapter reads are kept.
const CHAIN = { run: "demo-2026-12-05T19-05-12-202Z.json", spike: "spike-2026-12-05T19-05-40-344Z.json" };
const STEP = ["at", "step", "account", "tx", "error", "settled", "attester", "agentsLastProofUntil", "accounts", "topic", "messages"];
const portRun = JSON.parse(readFileSync(new URL(`../../ports/bloxchain/runs/${CHAIN.run}`, import.meta.url), "utf8"));
const spikeRun = JSON.parse(readFileSync(new URL(`../../drills/runs/${CHAIN.spike}`, import.meta.url), "utf8"));
const chain = {
  run: { file: CHAIN.run, steps: portRun.steps.map((s) => Object.fromEntries(STEP.filter((k) => k in s).map((k) => [k, s[k]]))) },
  spike: { file: CHAIN.spike, events: spikeRun.events },
};
writeFileSync(new URL("../src/chain.json", import.meta.url), `${JSON.stringify(chain)}\n`);
console.log("nexus: chain synced", CHAIN.run);

// The measured campaign the landing page quotes: its summary only, copied as recorded.
const CAMPAIGN = "campaign-2026-12-05T23-44-59-839Z.json";
const campaignRun = JSON.parse(readFileSync(new URL(`../../drills/runs/${CAMPAIGN}`, import.meta.url), "utf8"));
const campaign = { file: CAMPAIGN, startedAt: campaignRun.startedAt, summary: { fakes: campaignRun.summary.fakes, reals: campaignRun.summary.reals, table: campaignRun.summary.table, tribunal: campaignRun.summary.tribunal } };
writeFileSync(new URL("../src/campaign.json", import.meta.url), `${JSON.stringify(campaign)}
`);
console.log("nexus: campaign synced", CAMPAIGN);
