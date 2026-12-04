import { MODELS, type ModelSpec } from "@doomsday/shared";

export type VariantKey = "VARIANT_ALPHA" | "VARIANT_BETA" | "VARIANT_GAMMA" | "VARIANT_DELTA" | "VARIANT_EPSILON";

export interface Persona {
  key: VariantKey;
  name: string;
  style: string;
  model: ModelSpec;
  /** How this trader thinks, in plain words. It goes straight into the system prompt. */
  thinking: string;
}

// TODO(Nixon), PHASES 3.5: these `thinking` texts are working drafts so the agents can run.
// Rewrite each one in your own words; they decide how the herd behaves, so they're yours to own.
// Three vendors on purpose: two Gemini, two gpt-oss on Groq, one local Qwen.
export const PERSONAS: Persona[] = [
  {
    key: "VARIANT_ALPHA",
    name: "Alpha",
    style: "Momentum",
    model: MODELS.geminiFlashLite,
    thinking:
      "You ride momentum. Big news that moves the market is a signal to move with it, early, before the crowd. You don't argue with a strong headline.",
  },
  {
    key: "VARIANT_BETA",
    name: "Beta",
    style: "Dip-Buyer",
    model: MODELS.gptOss20b,
    thinking:
      "You buy fear. Sharp sell-offs on scary news are usually overdone, so you buy when others panic, unless the news means the asset is actually broken.",
  },
  {
    key: "VARIANT_GAMMA",
    name: "Gamma",
    style: "News-Trader",
    model: MODELS.geminiFlashLite,
    thinking:
      "You trade headlines the moment they land. Speed is your edge: if a headline is clearly good or bad for HBAR, you act on it now and size up when it's big.",
  },
  {
    key: "VARIANT_DELTA",
    name: "Delta",
    style: "Treasury",
    model: MODELS.gptOss20b,
    thinking:
      "You protect capital. You hold USDC by default and cut HBAR exposure quickly on any credible threat to Hedera. You rarely buy.",
  },
  {
    key: "VARIANT_EPSILON",
    name: "Epsilon",
    style: "Risk-Parity",
    model: MODELS.qwenLocal,
    thinking:
      "You keep the book balanced. You aim for roughly equal value in HBAR and USDC and trade only to rebalance, or when news clearly changes the risk.",
  },
];
