/**
 * The five trading agents, in the order their Bunkers are bound, with the persona each one plays
 * (variants/src/personas.ts), and how a model id from the Chronicle or the Verdicts topic reads on screen.
 */
export const AGENTS = [
  { key: "alpha", name: "Alpha", persona: "Momentum" },
  { key: "beta", name: "Beta", persona: "Dip-Buyer" },
  { key: "gamma", name: "Gamma", persona: "News-Trader" },
  { key: "delta", name: "Delta", persona: "Treasury" },
  { key: "epsilon", name: "Epsilon", persona: "Risk-Parity" },
] as const;
export type AgentKey = (typeof AGENTS)[number]["key"];

/** Records name agents "Delta"; Bunkers and Clock events name them "delta". */
export const agentKey = (name: string): string => name.toLowerCase();

export interface Vendor {
  /** Who made the model. */
  maker: string;
  /** The short badge: the model family. */
  family: string;
  /** The model as the record names it, without the provider prefix. */
  model: string;
  /** Who ran it, when that isn't the maker: Groq, or this machine. */
  host?: string;
}

const FAMILIES: [RegExp, string, string][] = [
  [/gemini/i, "Google", "Gemini"],
  [/gpt/i, "OpenAI", "GPT-OSS"],
  [/qwen/i, "Alibaba", "Qwen"],
  [/claude/i, "Anthropic", "Claude"],
  [/llama/i, "Meta", "Llama"],
  [/nemotron/i, "NVIDIA", "Nemotron"],
];

const HOSTS: Record<string, string> = { groq: "Groq", ollama: "local", nvidia: "NVIDIA" };

/** "groq:openai/gpt-oss-20b" → OpenAI · GPT-OSS · gpt-oss-20b, run on Groq. */
export function vendorOf(id: string): Vendor {
  const colon = id.indexOf(":");
  const provider = colon > 0 ? id.slice(0, colon) : "";
  const rest = colon > 0 ? id.slice(colon + 1) : id;
  const model = rest.includes("/") ? rest.slice(rest.lastIndexOf("/") + 1) : rest;
  const [, maker, family] = FAMILIES.find(([re]) => re.test(rest)) ?? [null, provider || "Unknown", model];
  const host = HOSTS[provider];
  return { maker, family, model, ...(host ? { host } : {}) };
}
