import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import { z } from "zod";

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

// .env holds the operator and API keys; .env.accounts holds role accounts created by ops.
// Both are git-ignored. Real environment variables win over either file.
let loaded = false;
function loadFiles(): void {
  if (loaded) return;
  for (const name of [".env", ".env.accounts"]) {
    const path = resolve(REPO_ROOT, name);
    if (existsSync(path)) loadDotenv({ path, quiet: true });
  }
  loaded = true;
}

export const accountId = z.string().regex(/^0\.0\.[1-9]\d*$/, "expected a Hedera account id like 0.0.1234");
export const privateKeyHex = z
  .string()
  .transform((s) => s.trim().replace(/^0x/i, ""))
  .pipe(z.string().regex(/^[0-9a-fA-F]{64}$/, "expected a 32-byte hex ECDSA private key"));

/** Parses process env against a schema and fails fast with every problem listed, never the values. */
export function loadEnv<T extends z.ZodType>(schema: T): z.infer<T> {
  loadFiles();
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment:\n${problems}`);
  }
  return result.data;
}

export const operatorEnv = z.object({
  HEDERA_ACCOUNT_ID: accountId,
  HEDERA_PRIVATE_KEY_HEX: privateKeyHex,
  HEDERA_MIRROR: z.url().default("https://testnet.mirrornode.hedera.com"),
});
