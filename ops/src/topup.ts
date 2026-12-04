/**
 * Tops role accounts up to a target HBAR balance from the operator, so drills don't stall on gas.
 * Only the shortfall is sent; re-running is safe.
 *
 *   npm run topup                       # default targets below
 *   npm run topup -- VARIANT_ALPHA=60   # override one role
 */
import { AccountId, Hbar, HbarUnit, TransferTransaction } from "@hiero-ledger/sdk";
import { createLogger, hashscanTx, loadEnv, operatorEnv, testnetClient } from "@doomsday/shared";

const TARGETS: Record<string, number> = {
  VARIANT_ALPHA: 40,
  VARIANT_BETA: 40,
  VARIANT_GAMMA: 40,
  VARIANT_DELTA: 40,
  VARIANT_EPSILON: 40,
  HERALD: 25, // an HCS anchor per item (~0.005 HBAR), and the keeper's pokes (~0.065 HBAR, at most ~8 HBAR a day)
  JUDGE_A: 10,
  JUDGE_B: 10,
  JUDGE_C: 10,
};

const log = createLogger("ops");
const env = loadEnv(operatorEnv);

for (const arg of process.argv.slice(2)) {
  const [role, hbar] = arg.split("=");
  if (!role || !hbar || !(role in TARGETS) || !Number.isFinite(Number(hbar))) throw new Error(`bad override: ${arg}`);
  TARGETS[role] = Number(hbar);
}

async function balanceTinybars(id: string): Promise<bigint> {
  const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/accounts/${id}`);
  if (!res.ok) throw new Error(`mirror node ${res.status} for ${id}`);
  return BigInt(((await res.json()) as { balance: { balance: number } }).balance.balance);
}

const client = testnetClient(env.HEDERA_ACCOUNT_ID, env.HEDERA_PRIVATE_KEY_HEX);
try {
  for (const [role, target] of Object.entries(TARGETS)) {
    const id = process.env[`${role}_ACCOUNT_ID`];
    if (!id) throw new Error(`${role}_ACCOUNT_ID missing; run npm run accounts first`);
    const shortfall = BigInt(Math.round(target * 1e8)) - (await balanceTinybars(id));
    if (shortfall <= 0n) {
      log.info("funded", { role, id });
      continue;
    }
    const amount = Hbar.from(shortfall.toString(), HbarUnit.Tinybar);
    const response = await new TransferTransaction()
      .addHbarTransfer(AccountId.fromString(env.HEDERA_ACCOUNT_ID), amount.negated())
      .addHbarTransfer(AccountId.fromString(id), amount)
      .execute(client);
    await response.getReceipt(client);
    log.info("topped up", { role, id, hbar: amount.toString(), tx: hashscanTx(response.transactionId.toString()) });
  }
} finally {
  client.close();
}
