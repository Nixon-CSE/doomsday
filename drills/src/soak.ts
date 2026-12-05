/**
 * The soak: polls the live server from outside, the way a judge or an agent reaches it, and saves
 * every poll (PHASES 7.3). Two endpoints, both over public HTTPS:
 *   - Herald's /health must answer 200 with ok: true;
 *   - the Dawn attester's /dawn must either serve a proof that really is the recorded attester's,
 *     for the live ClockGatedSwap and not yet expired, or refuse with 409 and the Clock's state.
 *     A 503 (it can't vouch) is a failure: it means agents on Base Sepolia couldn't trade at Dawn.
 *
 *   npm run drill:soak -- https://<server>      # 30 min, one poll of each every 30 s
 *   SOAK_MINUTES=5 npm run drill:soak -- https://<server>
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Address } from "viem";
import { z } from "zod";
import { REPO_ROOT, createLogger, loadEnv } from "@doomsday/shared";
import { dawnProofSchema, dawnSigner } from "../../ports/bloxchain/src/dawn.ts";
import { saveRun } from "./run.ts";
import { type Endpoint, type Poll, passed, summarise } from "./soak-summary.ts";

const log = createLogger("soak");
const env = loadEnv(z.object({ SOAK_MINUTES: z.coerce.number().positive().default(30) }));
const EVERY_MS = 30_000;
const TIMEOUT_MS = 10_000;

const base = z.url().parse(process.argv[2]).replace(/\/$/, "");
const deployment = JSON.parse(readFileSync(resolve(REPO_ROOT, "ports/bloxchain/base-sepolia.json"), "utf8")) as { gatedSwap: Address; attester: Address };
const planned = Math.floor((env.SOAK_MINUTES * 60_000) / EVERY_MS);

async function poll(endpoint: Endpoint): Promise<Poll> {
  const at = new Date().toISOString();
  const started = performance.now();
  let status = 0;
  let body: unknown;
  try {
    const res = await fetch(`${base}/${endpoint === "herald" ? "health" : "dawn"}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    status = res.status;
    body = await res.json().catch(() => undefined);
  } catch (err) {
    return { at, endpoint, status, ms: Math.round(performance.now() - started), healthy: false, note: String(err) };
  }
  const ms = Math.round(performance.now() - started);
  const [healthy, note] = endpoint === "herald" ? heraldVerdict(status, body) : await attesterVerdict(status, body);
  return { at, endpoint, status, ms, healthy, note };
}

function heraldVerdict(status: number, body: unknown): [boolean, string] {
  const ok = status === 200 && z.object({ ok: z.literal(true) }).safeParse(body).success;
  return [ok, ok ? "ok" : `unexpected answer: ${JSON.stringify(body)}`];
}

async function attesterVerdict(status: number, body: unknown): Promise<[boolean, string]> {
  if (status === 409) {
    const refused = z.object({ clock: z.enum(["Dusk", "Eclipse", "Midnight"]) }).safeParse(body);
    return refused.success ? [true, `refuses: Clock is ${refused.data.clock}`] : [false, `409 without a Clock state: ${JSON.stringify(body)}`];
  }
  if (status !== 200) return [false, `can't vouch: ${JSON.stringify(body)}`];
  const proof = dawnProofSchema.safeParse(body);
  if (!proof.success) return [false, "malformed proof"];
  // Check the proof the way ClockGatedSwap would, not just that something came back.
  if (proof.data.gatedSwap.toLowerCase() !== deployment.gatedSwap.toLowerCase()) return [false, `proof for another contract: ${proof.data.gatedSwap}`];
  const signer = await dawnSigner(proof.data);
  if (signer.toLowerCase() !== deployment.attester.toLowerCase()) return [false, `signed by ${signer}, not the attester`];
  const left = proof.data.validUntil - Math.floor(Date.now() / 1000);
  return left > 0 ? [true, `Dawn proof, ${left} s left`] : [false, `expired proof (${left} s)`];
}

const startedS = Date.now() / 1000;
log.info("soak started", { base, minutes: env.SOAK_MINUTES, planned });
const polls: Poll[] = [];
for (let i = 0; i < planned; i++) {
  const due = startedS * 1000 + i * EVERY_MS;
  await new Promise((r) => setTimeout(r, Math.max(0, due - Date.now())));
  const round = await Promise.all([poll("herald"), poll("attester")]);
  polls.push(...round);
  for (const p of round) if (!p.healthy) log.warn("unhealthy poll", { ...p });
}

const summary = { herald: summarise(polls, "herald"), attester: summarise(polls, "attester") };
const ok = passed(polls, planned);
const file = saveRun("soak", startedS, { base, everySeconds: EVERY_MS / 1000, planned, summary, passed: ok, polls });
log.info("soak finished", { passed: ok, ...summary, file });
process.exitCode = ok ? 0 : 1;
