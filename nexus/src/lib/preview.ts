/**
 * Development only: `?preview=midnight` (or dawn, dusk, eclipse) sets the Clock's state and a herd of
 * four sellers on top of the live reading, so the Chamber's states can be checked while testnet sits at
 * Dawn. A halt plays out the way a drill does: the herd runs at Dawn for STRIKE_AFTER_S, then the
 * Clock strikes. page.tsx loads this only when NODE_ENV isn't "production", so a built site can't show it.
 */
import { type ClockView, STATES, type State } from "./hedera";

export function previewState(search: string): State | undefined {
  const asked = new URLSearchParams(search).get("preview")?.toLowerCase();
  return STATES.find((s) => s.toLowerCase() === asked);
}

const STRIKE_AFTER_S = 8;

export function previewClock(real: ClockView, state: State, nowS: number, sinceS: number): ClockView {
  const sellers = state === "Dawn" ? 2 : 4;
  return {
    ...real,
    state: nowS - sinceS < STRIKE_AFTER_S ? "Dawn" : state,
    relaxesAt: 0,
    herd: { sell: { agents: sellers, shareBps: sellers === 2 ? 4100 : 9400 }, buy: { agents: 0, shareBps: 0 } },
    bunkers: real.bunkers.map((b, i) => ({ ...b, lastBuyAt: 0, lastSellAt: i < sellers ? nowS - 8 - i * 3 : 0 })),
  };
}
