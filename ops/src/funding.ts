/**
 * Who gets topped up, and by how much, without draining the operator. Infrastructure comes first:
 * Herald pays for anchors and the keeper's pokes, and the judges must be able to vote; the agents
 * only trade. The operator always keeps `reserveTinybars` for drills and deployments.
 */
export interface Need {
  role: string;
  balance: bigint;
  target: bigint;
}

export function fundingPlan(needs: readonly Need[], operatorBalance: bigint, reserveTinybars: bigint): { role: string; amount: bigint; short: bigint }[] {
  let spendable = operatorBalance > reserveTinybars ? operatorBalance - reserveTinybars : 0n;
  const plan: { role: string; amount: bigint; short: bigint }[] = [];
  for (const { role, balance, target } of needs) {
    const want = target - balance;
    if (want <= 0n) continue;
    const amount = want < spendable ? want : spendable;
    spendable -= amount;
    plan.push({ role, amount, short: want - amount });
  }
  return plan;
}
