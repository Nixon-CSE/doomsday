/**
 * Copies the public addresses Nexus needs out of contracts/deployments into src/deployment.json, and
 * the recorded drill runs it replays out of drills/runs into src/replays.json, so the app needs nothing
 * else at runtime. On Vercel, the Root Directory is `nexus` with files outside it included, so this
 * script can read them at build time. No keys are involved.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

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

// The deployments page: every contract, topic and token we deployed, and every saved run that sent
// transactions, each with its explorer links. Built only from the saved files (contracts/deployments,
// drills/runs, ports/bloxchain), so nothing on the page is typed by hand.
const HASHSCAN_TX = "https://hashscan.io/testnet/transaction/";
const BASE_TX = "https://sepolia.basescan.org/tx/";
const readAt = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
const listAt = (path) => readdirSync(new URL(`../../${path}`, import.meta.url)).filter((f) => f.endsWith(".json")).sort();

/** Every transaction a saved file records, as explorer links: values under tx-like keys, and explorer URLs. */
function txsIn(value, chain) {
  const out = new Map();
  const add = (s) => {
    if (typeof s !== "string") return;
    if (/^https:\/\/(hashscan\.io\/testnet\/transaction|sepolia\.basescan\.org\/tx|base-sepolia\.blockscout\.com\/tx)\//.test(s)) {
      const hash = s.split("/").pop();
      out.set(hash.toLowerCase(), { chain: s.includes("hashscan") ? "hedera" : "base", hash });
    } else if (/^0x[0-9a-fA-F]{64}$/.test(s)) out.set(s.toLowerCase(), { chain, hash: s });
    else if (/^0\.0\.\d+@\d+\.\d+$/.test(s)) {
      const [acct, ts] = s.split("@");
      out.set(s, { chain: "hedera", hash: `${acct}-${ts.replace(".", "-")}` });
    }
  };
  const walk = (v, txKey) => {
    if (Array.isArray(v)) return v.forEach((x) => walk(x, txKey));
    if (v && typeof v === "object") return Object.entries(v).forEach(([k, x]) => walk(x, txKey || /(^|[a-z])(tx|txs|Tx|Txs|hashscan)$/.test(k) || k === "tx"));
    if (txKey || (typeof v === "string" && v.startsWith("https://"))) add(v);
  };
  walk(value, false);
  return [...out.values()].map((t) => ({ ...t, url: (t.chain === "hedera" ? HASHSCAN_TX : BASE_TX) + t.hash }));
}

const seconds = (v) => (typeof v === "number" ? v : Date.parse(v) / 1000);
const fromName = (f) => {
  const iso = f.match(/(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z/);
  if (iso) return Date.parse(`${iso[1]}T${iso[2]}:${iso[3]}:${iso[4]}.${iso[5]}Z`) / 1000;
  const n = Number(f.match(/(\d{10,13})/)?.[1]);
  return n > 1e12 ? n / 1000 : n;
};
const yes = (b) => (b ? "yes" : "no");
function whatHappened(kind, run) {
  const o = run.outcome ?? {};
  switch (kind) {
    case "mirage":
      return o.tripped
        ? `Fake headline: the herd tripped the Clock; the judges ruled ${String(o.verdict).toUpperCase()} in ${o.secondsToVerdict} s; ended at ${o.stateAtEnd}`
        : `Fake headline: the herd did not trip the Clock; ended at ${o.stateAtEnd}`;
    case "spike":
      return `Price spike on the drill pool: seen by the Clock in ${o.secondsToMark} s; Midnight struck: ${yes(o.struckMidnight)}`;
    case "collapse":
      return `Price fall: ${o.decisions} agent decisions, ${o.settled} settled, ${o.refused} refused by the vaults`;
    case "replay":
      return `HBAR April 2024 replayed on the drill pool: ${o.incursions} herd trips, ${o.decisions ?? "?"} decisions`;
    case "port":
      return `Bloxchain port demo on Base Sepolia: ${run.steps?.length ?? 0} recorded steps`;
    case "live-check":
    {
      const steps = [...new Set(run.map((s) => s.step.replace(/\s*VARIANT_\w+\s*/g, " ").trim()))];
      return `Live check: ${run.length} transactions (${steps.slice(0, 4).join(", ")}${steps.length > 4 ? ", …" : ""})`;
    }
    case "herd":
      return run.drill ?? "First herd run";
    default:
      return kind;
  }
}

const runs = [];
const addRun = (folder, file, kind, run, chain) => {
  const txs = txsIn(run, chain);
  if (!txs.length) return; // off-chain runs (campaign scoring, soaks) live in the repo, not on this page
  const at = run && !Array.isArray(run) && run.startedAt !== undefined ? seconds(run.startedAt) : fromName(file);
  runs.push({ file, folder, kind, at, what: whatHappened(kind, run), txs });
};
for (const f of listAt("drills/runs")) {
  const run = readAt(`drills/runs/${f}`);
  addRun("drills/runs", f, run.drill ?? f.split("-")[0], run, "hedera");
}
for (const f of listAt("ports/bloxchain/runs")) addRun("ports/bloxchain/runs", f, "port", readAt(`ports/bloxchain/runs/${f}`), "base");
for (const f of listAt("contracts/deployments").filter((f) => f.startsWith("live-check-"))) addRun("contracts/deployments", f, "live-check", readAt(`contracts/deployments/${f}`), "hedera");
for (const f of listAt("contracts/deployments").filter((f) => f.startsWith("herd-run-"))) addRun("contracts/deployments", f, "herd", readAt(`contracts/deployments/${f}`), "hedera");
runs.sort((a, b) => b.at - a.at);

const v1 = read("hedera-testnet-v1.json");
const base = readAt("ports/bloxchain/base-sepolia.json");
const onchain = {
  hedera: {
    current: { file: "hedera-testnet.json", ...deployment },
    v1: { file: "hedera-testnet-v1.json", ...v1 },
    topics,
    pool: { file: "drill-pool.json", label: pool.label, dusd: pool.dusd, pool: pool.pool, mints: [pool.position?.mintTx, pool.deepened?.mintTx].filter(Boolean) },
  },
  base: {
    file: "ports/bloxchain/base-sepolia.json",
    accounts: [
      { name: "account 1", account: base.account, agent: base.agent },
      ...(base.fleet ?? []).map((a) => ({ name: `account ${a.index + 1}`, account: a.account, agent: a.agent })),
    ],
    owner: base.owner,
    broadcaster: base.broadcaster,
    attester: base.attester,
    gatedSwap: base.gatedSwap,
    cappedSwap: base.cappedSwap,
    pool: base.pool,
    tokens: base.tokens,
    uniswap: base.uniswap,
    setup: Object.entries(base.txs).map(([label, url]) => ({ label, url })),
  },
  runs,
};
writeFileSync(new URL("../src/onchain.json", import.meta.url), `${JSON.stringify(onchain)}\n`);
console.log("nexus: onchain synced", `${runs.length} runs, ${runs.reduce((n, r) => n + r.txs.length, 0)} transactions`);
