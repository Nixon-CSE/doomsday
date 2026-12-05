/**
 * The watcher's whole policy, kept pure so it can be tested without a chain.
 *
 * The Hedera Clock is the single source of truth. Midnight withdraws the agent's swap grant on its
 * Bloxchain account; only a full return to Dawn gives it back. Dusk and Eclipse leave the grant as it
 * is, so a Clock that relaxes Midnight → Eclipse → Dusk keeps the agent suspended until Dawn
 * (hysteresis), and a Clock that rises Dawn → Dusk doesn't suspend anyone early.
 *
 * "Unreadable" fails closed: a watcher that can't see the Clock for a while can't vouch that it isn't
 * Midnight, so it suspends too. Only a Dawn it actually read restores the grant.
 */
export const STATES = ["Dawn", "Dusk", "Eclipse", "Midnight"] as const;
export type ClockState = (typeof STATES)[number];

export type GrantAction = "suspend" | "restore" | null;

export function grantAction(state: ClockState | "Unreadable", granted: boolean): GrantAction {
  if ((state === "Midnight" || state === "Unreadable") && granted) return "suspend";
  if (state === "Dawn" && !granted) return "restore";
  return null;
}

/** Decodes the Clock's `state()` result; anything outside the enum is a bug upstream, not a state. */
export function clockState(raw: number | bigint): ClockState {
  const s = STATES[Number(raw)];
  if (!s) throw new Error(`unknown Clock state ${raw}`);
  return s;
}

/** Failed Clock reads in a row before the watcher treats the Clock as unreadable (60 s at a 15 s poll). */
export const UNREADABLE_AFTER = 4;

/**
 * A grant change that reverts because the grant is already where the action wanted it is done, not
 * failed: a read just after our own tx can come from an RPC node that hasn't seen it yet.
 */
export function alreadyDone(action: Exclude<GrantAction, null>, errorName: string | undefined): boolean {
  return (action === "restore" && errorName === "ResourceAlreadyExists") || (action === "suspend" && errorName === "ResourceNotFound");
}

/**
 * Only a failed Clock read makes the watcher blind. A failed Base Sepolia call (grant read or grant
 * change) says nothing about the Clock: counting it once turned a real Dawn into "Unreadable" and
 * suspended the agent again right after a restore (5 Dec, 08:50 UTC, RPC timeouts).
 */
export function nextFailedReads(failedReads: number, step: "ok" | "clock-unreadable" | "base-failed"): number {
  if (step === "clock-unreadable") return failedReads + 1;
  if (step === "ok") return 0;
  return failedReads;
}
