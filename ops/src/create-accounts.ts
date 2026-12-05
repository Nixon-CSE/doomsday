/**
 * Creates the testnet accounts each Doomsday role signs with, funded from the operator.
 *
 *   npm run accounts -- herald            # one role
 *   npm run accounts -- all               # every role
 *
 * Keys go to .env.accounts (git-ignored, mode 0600) and are never printed.
 * Re-running skips roles that already have an account.
 */
import { appendFileSync, chmodSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AccountCreateTransaction, Hbar, PrivateKey } from "@hiero-ledger/sdk";
import { REPO_ROOT, createLogger, hashscanTx, loadEnv, operatorEnv, testnetClient } from "@doomsday/shared";

// Initial balances are sized for ~72h of testnet use: Variants pay per read and per swap,
// judges only submit HCS messages and votes, Herald just receives, the port watcher only logs halts.
const ROLES = {
  herald: 2,
  mirage: 2,
  "variant-alpha": 15,
  "variant-beta": 15,
  "variant-gamma": 15,
  "variant-delta": 15,
  "variant-epsilon": 15,
  "judge-a": 5,
  "judge-b": 5,
  "judge-c": 5,
  // Pays only for the Base Sepolia port log's HCS messages (ports/bloxchain/src/port-log.ts).
  "port-watcher": 3,
} as const satisfies Record<string, number>;
type Role = keyof typeof ROLES;

const ACCOUNTS_FILE = resolve(REPO_ROOT, ".env.accounts");
const log = createLogger("ops");

const envPrefix = (role: Role) => role.toUpperCase().replace(/-/g, "_");

function existingRoles(): Set<string> {
  if (!existsSync(ACCOUNTS_FILE)) return new Set();
  const ids = readFileSync(ACCOUNTS_FILE, "utf8").matchAll(/^([A-Z_]+)_ACCOUNT_ID=0\.0\.\d+$/gm);
  return new Set([...ids].map((m) => m[1]!));
}

function parseRoles(args: string[]): Role[] {
  if (args.length === 0) throw new Error(`Name the roles to create, or "all". Roles: ${Object.keys(ROLES).join(", ")}`);
  if (args.includes("all")) return Object.keys(ROLES) as Role[];
  const unknown = args.filter((a) => !(a in ROLES));
  if (unknown.length) throw new Error(`Unknown role(s): ${unknown.join(", ")}`);
  return [...new Set(args)] as Role[];
}

async function main(): Promise<void> {
  const env = loadEnv(operatorEnv);
  const wanted = parseRoles(process.argv.slice(2));
  const have = existingRoles();
  const todo = wanted.filter((r) => !have.has(envPrefix(r)));
  if (todo.length === 0) {
    log.info("nothing to do: every requested role already has an account");
    return;
  }

  const client = testnetClient(env.HEDERA_ACCOUNT_ID, env.HEDERA_PRIVATE_KEY_HEX);
  try {
    for (const role of todo) {
      const key = PrivateKey.generateECDSA();
      const response = await new AccountCreateTransaction()
        .setECDSAKeyWithAlias(key)
        .setInitialBalance(new Hbar(ROLES[role]))
        .setMaxAutomaticTokenAssociations(-1)
        .setAccountMemo(`doomsday:${role}`)
        .execute(client);
      const receipt = await response.getReceipt(client);
      const id = receipt.accountId?.toString();
      if (!id) throw new Error(`No account id in receipt for ${role}`);

      // The id is public, so log it first: if the write below fails, the account can still be found.
      log.info("account created", { role, id, hbar: ROLES[role], tx: hashscanTx(response.transactionId.toString()) });
      // Write before moving on, so a crash mid-run never loses a funded key.
      const prefix = envPrefix(role);
      appendFileSync(ACCOUNTS_FILE, `${prefix}_ACCOUNT_ID=${id}\n${prefix}_PRIVATE_KEY_HEX=${key.toStringRaw()}\n`);
      chmodSync(ACCOUNTS_FILE, 0o600);
    }
  } finally {
    client.close();
  }
}

main().catch((err: unknown) => {
  log.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
