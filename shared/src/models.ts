import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { Output, generateText, type LanguageModel } from "ai";
import { createOllama } from "ollama-ai-provider-v2";
import type { z } from "zod";

/**
 * Three vendors on purpose: the Tribunal and the herd should not share one model's blind spots.
 *   google  Gemini (free tier, API key)
 *   groq    OpenAI's open-weight gpt-oss models, served by Groq (free tier, API key)
 *   ollama  Alibaba's open-weight Qwen, running locally
 */
export type Vendor = "google" | "groq" | "ollama";

export interface ModelSpec {
  vendor: Vendor;
  model: string;
}

export const MODELS = {
  geminiFlash: { vendor: "google", model: "gemini-3.5-flash" },
  geminiFlashLite: { vendor: "google", model: "gemini-3.5-flash-lite" },
  gptOss120b: { vendor: "groq", model: "openai/gpt-oss-120b" },
  gptOss20b: { vendor: "groq", model: "openai/gpt-oss-20b" },
  qwenLocal: { vendor: "ollama", model: "qwen2.5:7b" },
} as const satisfies Record<string, ModelSpec>;

export const modelLabel = (spec: ModelSpec) => `${spec.vendor}:${spec.model}`;

/**
 * The Qwen model Ollama serves here. A laptop runs qwen2.5:7b; a small always-on VM runs
 * qwen2.5:3b, which classified every test headline the same way at half the time (DECISIONS 020).
 * The family stays the same, so the judges and the herd keep three families either way.
 */
export function withQwen(spec: ModelSpec, model = process.env.QWEN_MODEL): ModelSpec {
  return spec.vendor === "ollama" && model ? { vendor: "ollama", model } : spec;
}

function languageModel(spec: ModelSpec): LanguageModel {
  switch (spec.vendor) {
    case "google": {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
      return createGoogleGenerativeAI({ apiKey })(spec.model);
    }
    case "groq": {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) throw new Error("GROQ_API_KEY is not set");
      return createGroq({ apiKey })(spec.model);
    }
    case "ollama":
      return createOllama({ baseURL: `${process.env.OLLAMA_URL ?? "http://localhost:11434"}/api` })(spec.model);
  }
}

export interface Decision<T> {
  value: T;
  model: string;
  latencyMs: number;
}

/**
 * Asks a model for an object matching `schema`. The SDK retries rate limits and 5xx with backoff;
 * a timeout or an answer that doesn't fit the schema throws, and the caller falls back to its safe
 * default (for a trader, hold; for a judge, no vote).
 */
export async function askForObject<S extends z.ZodType>(
  spec: ModelSpec,
  opts: { system: string; prompt: string; schema: S; timeoutMs?: number },
): Promise<Decision<z.infer<S>>> {
  const started = Date.now();
  const { output } = await generateText({
    model: languageModel(spec),
    output: Output.object({ schema: opts.schema }),
    system: opts.system,
    prompt: opts.prompt,
    temperature: 0,
    maxRetries: 2,
    abortSignal: AbortSignal.timeout(opts.timeoutMs ?? 60_000),
  });
  return { value: output as z.infer<S>, model: modelLabel(spec), latencyMs: Date.now() - started };
}
