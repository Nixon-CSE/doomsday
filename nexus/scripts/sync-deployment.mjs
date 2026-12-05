/**
 * Copies the public addresses Nexus needs out of contracts/deployments into src/deployment.json,
 * so the app needs nothing else at runtime. On Vercel, the Root Directory is `nexus` with files outside it
 * included, so this script can read them at build time. No keys are involved.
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
  topics: { chronicle: topics.chronicle, verdicts: topics.verdicts, heraldLog: topics.heraldLog },
};
writeFileSync(new URL("../src/deployment.json", import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.log("nexus: deployment synced", out.clock);
