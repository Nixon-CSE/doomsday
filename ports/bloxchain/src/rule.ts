/**
 * The watcher's whole policy, kept pure so it can be tested without a chain.
 *
 * The Hedera Clock is the single source of truth. Midnight withdraws the agent's swap grant on its
 * Bloxchain account; only a full return to Dawn gives it back. Dusk and Eclipse leave the grant as it
 * is, so a Clock that relaxes Midnight → Eclipse → Dusk keeps the agent suspended until Dawn
 * (hysteresis), and a Clock that rises Dawn → Dusk doesn't suspend anyone early.
 */
export const STATES = ["Dawn", "Dusk", "Eclipse", "Midnight"] as const;
export type ClockState = (typeof STATES)[number];

export type GrantAction = "suspend" | "restore" | null;

export function grantAction(state: ClockState, granted: boolean): GrantAction {
  if (state === "Midnight" && granted) return "suspend";
  if (state === "Dawn" && !granted) return "restore";
  return null;
}

/** Decodes the Clock's `state()` result; anything outside the enum is a bug upstream, not a state. */
export function clockState(raw: number | bigint): ClockState {
  const s = STATES[Number(raw)];
  if (!s) throw new Error(`unknown Clock state ${raw}`);
  return s;
}
