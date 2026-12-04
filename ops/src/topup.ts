/**
 * Tops role accounts up to a target HBAR balance from the operator, so services and drills don't
 * stall on gas. Infrastructure first (Herald, then the judges), then the agents, and the operator
 * never goes below its reserve: it pays for drills and deployments. Re-running is safe.
 *
 *   npm run topup                        # default targets, 30 HBAR operator reserve
 *   npm run topup -- VARIANT_ALPHA=60    # override one role
 *   npm run topup -- --reserve=50        # keep more on the operator
 */
import { AccountId, Hbar, HbarUnit, TransferTransaction } from "@hiero-ledger/sdk";
import { createLogger, hashscanTx, loadEnv, operatorEnv, testnetClient } from "@doomsday/shared";
import { fundingPlan } from "./funding.ts";

// In funding order.
const TARGETS: Record<string, number> = {
  HERALD: 25, // an HCS anchor per item (~0.005 HBAR), and the keeper's pokes (~0.065 HBAR, at most ~8 HBAR a day)
  JUDGE_A: 10,
  JUDGE_B: 10,
  JUDGE_C: 10,
  VARIANT_ALPHA: 40,
  VARIANT_BETA: 40,
  VARIANT_GAMMA: 40,
  VARIANT_DELTA: 40,
  VARIANT_EPSILON: 40,
};
let reserveHbar = 30;

const log = createLogger("ops");
const env = loadEnv(operatorEnv);

for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--reserve=")) {
    reserveHbar = Number(arg.slice("--reserve=".length));
    if (!Number.isFinite(reserveHbar) || reserveHbar < 0) throw new Error(`bad reserve: ${arg}`);
    continue;
  }
  const [role, hbar] = arg.split("=");
  if (!role || !hbar || !(role in TARGETS) || !Number.isFinite(Number(hbar))) throw new Error(`bad override: ${arg}`);
  TARGETS[role] = Number(hbar);
}

async function balanceTinybars(id: string): Promise<bigint> {
  const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/accounts/${id}`);
  if (!res.ok) throw new Error(`mirror node ${res.status} for ${id}`);
  return BigInt(((await res.json()) as { balance: { balance: number } }).balance.balance);
}

const ids = Object.fromEntries(
  Object.keys(TARGETS).map((role) => {
    const id = process.env[`${role}_ACCOUNT_ID`];
    if (!id) throw new Error(`${role}_ACCOUNT_ID missing; run npm run accounts first`);
    return [role, id];
  }),
);
const needs = await Promise.all(
  Object.entries(TARGETS).map(async ([role, target]) => ({ role, balance: await balanceTinybars(ids[role]!), target: BigInt(Math.round(target * 1e8)) })),
);
const plan = fundingPlan(needs, await balanceTinybars(env.HEDERA_ACCOUNT_ID), BigInt(Math.round(reserveHbar * 1e8)));

const client = testnetClient(env.HEDERA_ACCOUNT_ID, env.HEDERA_PRIVATE_KEY_HEX);
try {
  for (const { role, amount, short } of plan) {
    if (amount > 0n) {
      const hbar = Hbar.from(amount.toString(), HbarUnit.Tinybar);
      const response = await new TransferTransaction()
        .addHbarTransfer(AccountId.fromString(env.HEDERA_ACCOUNT_ID), hbar.negated())
        .addHbarTransfer(AccountId.fromString(ids[role]!), hbar)
        .execute(client);
      await response.getReceipt(client);
      log.info("topped up", { role, hbar: hbar.toString(), tx: hashscanTx(response.transactionId.toString()) });
    }
    if (short > 0n) log.warn("short of target: the operator is at its reserve", { role, shortHbar: Number(short) / 1e8 });
  }
  if (plan.length === 0) log.info("every role is at its target");
} finally {
  client.close();
}
