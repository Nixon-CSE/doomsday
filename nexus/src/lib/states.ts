/** The Clock's states in contract order (DoomsdayClock.State), and the words the page uses for them. */
export const STATES = ["Dawn", "Dusk", "Eclipse", "Midnight"] as const;
export type State = (typeof STATES)[number];

/** The signal a viewer reads first. The contract's own name is always shown beside it (docs/UX.md). */
export const SIGNAL: Record<State, "GREEN" | "AMBER" | "RED" | "HALT"> = {
  Dawn: "GREEN",
  Dusk: "AMBER",
  Eclipse: "RED",
  Midnight: "HALT",
};
