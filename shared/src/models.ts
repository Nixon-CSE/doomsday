import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { Output, generateText, type LanguageModel } from "ai";
import { createOllama } from "ollama-ai-provider-v2";
import type { z } from "zod";

/**
 * Several model families on purpose: the Tribunal and the herd should not share one model's blind spots.
 *   google  Gemini (free tier, API key): the agents Alpha and Gamma
 *   groq    OpenAI's open-weight gpt-oss models, served by Groq (free tier, API key)
 *   nvidia  NVIDIA's own Nemotron, served by its NIM API (free developer tier, API key): judge A
 *   ollama  Alibaba's open-weight Qwen, running locally
 */
export type Vendor = "google" | "groq" | "nvidia" | "ollama";

export interface ModelSpec {
  vendor: Vendor;
  model: string;
}

export const MODELS = {
  geminiFlashLite: { vendor: "google", model: "gemini-3.5-flash-lite" },
  gptOss120b: { vendor: "groq", model: "openai/gpt-oss-120b" },
  gptOss20b: { vendor: "groq", model: "openai/gpt-oss-20b" },
  nemotronLightning: { vendor: "nvidia", model: "nvidia/nemotron-3.5-lightning-30b-a3b" },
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
    case "nvidia": {
      const apiKey = process.env.NVIDIA_API_KEY;
      if (!apiKey) throw new Error("NVIDIA_API_KEY is not set");
      // NIM speaks the OpenAI API and honours a JSON schema in response_format, which the judges
      // need. Nemotron reasons before answering unless told not to: a claim extraction doesn't need
      // it, and with it a call took seconds longer and could run out of tokens before any answer.
      return createOpenAICompatible({
        name: "nvidia",
        baseURL: "https://integrate.api.nvidia.com/v1",
        apiKey,
        supportsStructuredOutputs: true,
        transformRequestBody: (body) => ({ ...body, chat_template_kwargs: { enable_thinking: false } }),
      })(spec.model);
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
 * How long a call may take. Ollama runs on the server's two CPUs and answers one call at a time, so a
 * judge C call can queue behind Epsilon's call on the same headline: on 6 Dec judge C waited ~40 s
 * behind it and hit 60 s (DECISIONS 037). 120 s still leaves a vote well inside the Clock's 180 s.
 */
const TIMEOUT_MS: Record<Vendor, number> = { google: 60_000, groq: 60_000, nvidia: 60_000, ollama: 120_000 };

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
    abortSignal: AbortSignal.timeout(opts.timeoutMs ?? TIMEOUT_MS[spec.vendor]),
  });
  return { value: output as z.infer<S>, model: modelLabel(spec), latencyMs: Date.now() - started };
}
