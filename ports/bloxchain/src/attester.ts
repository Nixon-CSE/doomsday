/**
 * The Dawn attester: reads the Hedera Clock and, only while it is at Dawn, signs a short-lived proof
 * that ClockGatedSwap requires with every agent swap (dawn.ts, DECISIONS 029).
 *
 *   npm run attester        # GET http://localhost:4031/dawn → 200 proof | 409 not Dawn | 503 can't vouch
 *
 * It holds one key, DAWN_ATTESTER_PRIVATE_KEY, which can only say "Dawn": it owns nothing, holds no
 * role on any account and can't move funds. So unlike the Bloxchain keys it may run on the server.
 * It fails closed: a failed Clock read signs nothing new, and the last proof runs out by itself.
 */
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type Address, type Hex, createPublicClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { REPO_ROOT, createLogger, loadEnv } from "@doomsday/shared";
import { z } from "zod";
import { type AttesterState, answer, signDawn } from "./dawn.ts";
import { clockState } from "./rule.ts";

const log = createLogger("dawn-attester");
const env = loadEnv(
  z.object({
    DAWN_ATTESTER_PRIVATE_KEY: z.string().regex(/^0x[0-9a-fA-F]{64}$/).transform((s) => s as Hex),
    HEDERA_JSON_RPC: z.url(),
    ATTESTER_PORT: z.coerce.number().int().positive().default(4031),
  }),
);
const READ_EVERY_MS = 5_000;

const signer = privateKeyToAccount(env.DAWN_ATTESTER_PRIVATE_KEY);
const clock = (JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/deployments/hedera-testnet.json"), "utf8")) as { clock: Address }).clock;
const deployment = JSON.parse(readFileSync(resolve(REPO_ROOT, "ports/bloxchain/base-sepolia.json"), "utf8")) as { gatedSwap?: Address; attester?: Address };
if (!deployment.gatedSwap) throw new Error("ports/bloxchain/base-sepolia.json has no gatedSwap: run the port's setup first");
if (deployment.attester?.toLowerCase() !== signer.address.toLowerCase()) {
  // A proof from any other key is refused on-chain; better to say so now than serve useless proofs.
  throw new Error(`DAWN_ATTESTER_PRIVATE_KEY is ${signer.address}'s key, but ClockGatedSwap trusts ${deployment.attester}`);
}
const gatedSwap = deployment.gatedSwap;
const hedera = createPublicClient({ transport: http(env.HEDERA_JSON_RPC) });
const clockAbi = parseAbi(["function state() view returns (uint8)"]);
const nowS = () => Math.floor(Date.now() / 1000);

let state: AttesterState = { clock: "Starting" };

async function readOnce(): Promise<void> {
  const before = state.clock;
  try {
    const now = clockState(await hedera.readContract({ address: clock, abi: clockAbi, functionName: "state" }));
    state = now === "Dawn" ? { clock: now, proof: await signDawn(signer, gatedSwap, nowS()) } : { clock: now };
  } catch (err) {
    state = { ...state, clock: "Unreadable" }; // keep the last proof: it was true when signed, and it expires
    if (before !== "Unreadable") log.warn("Clock read failed", { error: String(err) });
  }
  if (state.clock !== before) log.info(`Clock is ${state.clock}`, { signing: state.clock === "Dawn" });
}

async function loop(): Promise<never> {
  for (;;) {
    await readOnce();
    await new Promise((r) => setTimeout(r, READ_EVERY_MS));
  }
}

const server = createServer((req, res) => {
  if (req.method !== "GET" || req.url?.split("?")[0] !== "/dawn") {
    res.writeHead(404).end();
    return;
  }
  const out = answer(state, nowS());
  res.writeHead(out.status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(out.status === 200 ? out.proof : { clock: out.clock }));
});

server.listen(env.ATTESTER_PORT, () => log.info("Dawn attester up", { port: env.ATTESTER_PORT, attester: signer.address, gatedSwap, clock }));
void loop();
