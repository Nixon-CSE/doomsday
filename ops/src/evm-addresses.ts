/**
 * Writes each role's EVM address to .env.accounts (public values, derived from the role keys) and
 * checks every one against the mirror node, so contracts are configured with addresses Hedera agrees on.
 *
 *   npm run evm-addresses
 */
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { privateKeyToAccount } from "viem/accounts";
import { REPO_ROOT, createLogger, loadEnv, operatorEnv } from "@doomsday/shared";

const ROLES = [
  "HERALD",
  "MIRAGE",
  "VARIANT_ALPHA",
  "VARIANT_BETA",
  "VARIANT_GAMMA",
  "VARIANT_DELTA",
  "VARIANT_EPSILON",
  "JUDGE_A",
  "JUDGE_B",
  "JUDGE_C",
] as const;

const FILE = resolve(REPO_ROOT, ".env.accounts");
const log = createLogger("ops");

async function mirrorEvmAddress(mirror: string, accountId: string): Promise<string> {
  const res = await fetch(`${mirror}/api/v1/accounts/${accountId}`);
  if (!res.ok) throw new Error(`mirror node ${res.status} for ${accountId}`);
  const body = (await res.json()) as { evm_address?: string };
  if (!body.evm_address) throw new Error(`no evm_address for ${accountId}`);
  return body.evm_address.toLowerCase();
}

async function main(): Promise<void> {
  const env = loadEnv(operatorEnv);
  const existing = readFileSync(FILE, "utf8");
  const lines: string[] = [];

  for (const role of ROLES) {
    const id = process.env[`${role}_ACCOUNT_ID`];
    const key = process.env[`${role}_PRIVATE_KEY_HEX`];
    if (!id || !key) throw new Error(`${role} has no account in .env.accounts; run npm run accounts first`);

    const derived = privateKeyToAccount(`0x${key.replace(/^0x/i, "")}`).address;
    const onChain = await mirrorEvmAddress(env.HEDERA_MIRROR, id);
    if (derived.toLowerCase() !== onChain) throw new Error(`${role}: key gives ${derived}, mirror says ${onChain}`);

    if (!new RegExp(`^${role}_EVM_ADDRESS=`, "m").test(existing)) lines.push(`${role}_EVM_ADDRESS=${derived}`);
    log.info("role address checked", { role, id, evm: derived });
  }

  if (lines.length) appendFileSync(FILE, `${lines.join("\n")}\n`);
  log.info("done", { written: lines.length });
}

main().catch((err: unknown) => {
  log.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
