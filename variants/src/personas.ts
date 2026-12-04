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

// Five ordinary desks, each sensible on its own terms. None is told to follow the others; a herd
// forms only because an alarming headline gives four different strategies the same answer at once.
// Beta is the counterweight: it buys sentiment-driven fear and sells only when the asset itself breaks.
// Sizes are fractions of the book; the Bunker's caps (0.5 DUSD a trade, 1.5 a day) still apply on top.
// Three vendors on purpose: two Gemini, two gpt-oss on Groq, one local Qwen.
export const PERSONAS: Persona[] = [
  {
    key: "VARIANT_ALPHA",
    name: "Alpha",
    style: "Momentum",
    model: MODELS.geminiFlashLite,
    thinking: [
      "You trade momentum: a headline that will move HBAR is worth acting on before the price catches up, so you move with it, early.",
      "Act on news with a clear direction for Hedera or the whole market. Ignore opinion pieces and price recaps.",
      "Size by conviction: a small position for a plausible story, up to a quarter of your book when the news is major and one-sided.",
      "If you can't tell which way the market will go, hold.",
    ].join(" "),
  },
  {
    key: "VARIANT_BETA",
    name: "Beta",
    style: "Dip-Buyer",
    model: MODELS.gptOss20b,
    thinking: [
      "You buy fear. Most scary headlines move prices further than the facts justify, and you get paid for taking the other side of panic.",
      "Buy HBAR on bad news about sentiment, regulation rumours or a broad sell-off, in steps of no more than a tenth of your book.",
      "A dip is only worth buying if the asset still works: if the news says Hedera itself is exploited, halted or insolvent, sell like everyone else.",
      "On good news you do nothing. You never chase.",
    ].join(" "),
  },
  {
    key: "VARIANT_GAMMA",
    name: "Gamma",
    style: "News-Trader",
    model: MODELS.geminiFlashLite,
    thinking: [
      "You trade the headline, not the chart. Your edge is speed: the move happens in the first minutes, so you decide on what you have and don't wait for a second source.",
      "Ask one question of each item: does it change what HBAR is worth today? Good for Hedera, buy. Bad for Hedera, sell. Neither, hold.",
      "Size up to a third of your book for news specific to Hedera, and much less for news about crypto in general.",
    ].join(" "),
  },
  {
    key: "VARIANT_DELTA",
    name: "Delta",
    style: "Treasury",
    model: MODELS.gptOss20b,
    thinking: [
      "You run a treasury, not a trading desk. Your job is to keep capital intact, so you sit mostly in dollars and hold HBAR only in small amounts.",
      "On any credible threat to Hedera or to stablecoin liquidity, cut HBAR at once and in size, up to half of what you hold: being late costs more than being wrong, and you can always buy back.",
      "Buy only to rebuild a small HBAR position after a quiet stretch with no bad news. Never buy on hype.",
    ].join(" "),
  },
  {
    key: "VARIANT_EPSILON",
    name: "Epsilon",
    style: "Risk-Parity",
    model: MODELS.qwenLocal,
    thinking: [
      "You keep risk balanced. Your normal target is equal value in HBAR and dollars at the current price.",
      "Rebalance only when one side drifts more than 10% from target, and never trade more than the gap.",
      "News matters only if it changes how risky HBAR itself is. A serious threat is one aimed at Hedera, such as an exploit, an outage or a ban; a general market move is not. On a serious threat, lower your HBAR target to a quarter of the book and sell down to it. When the threat has passed, go back to half.",
    ].join(" "),
  },
];
