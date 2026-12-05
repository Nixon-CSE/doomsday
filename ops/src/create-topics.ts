/**
 * Creates Doomsday's HCS topics with real submit keys, so only the right roles can write to each:
 *   chronicle   agent decisions   any one of the five Variants
 *   verdicts    Tribunal verdicts any one of the three judges
 *   herald-log  news item hashes  Herald only
 *   port-log    Base halts        the port watcher only (laptop; ports/bloxchain/src/port-log.ts)
 * The operator holds the admin key. Topic ids are public and go to contracts/deployments/hcs-topics.json.
 *
 *   npm run topics
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { KeyList, PrivateKey, TopicCreateTransaction, type Key } from "@hiero-ledger/sdk";
import { REPO_ROOT, createLogger, loadEnv, operatorEnv, parseKey, privateKeyHex, testnetClient } from "@doomsday/shared";
import { z } from "zod";

const OUT = resolve(REPO_ROOT, "contracts/deployments/hcs-topics.json");
const log = createLogger("ops");

const VARIANTS = ["VARIANT_ALPHA", "VARIANT_BETA", "VARIANT_GAMMA", "VARIANT_DELTA", "VARIANT_EPSILON"] as const;
const JUDGES = ["JUDGE_A", "JUDGE_B", "JUDGE_C"] as const;

const env = loadEnv(
  operatorEnv.extend(
    Object.fromEntries([...VARIANTS, ...JUDGES, "HERALD", "PORT_WATCHER"].map((r) => [`${r}_PRIVATE_KEY_HEX`, privateKeyHex])) as Record<
      string,
      typeof privateKeyHex
    >,
  ),
) as z.infer<typeof operatorEnv> & Record<string, string>;

const publicKey = (role: string) => parseKey(env[`${role}_PRIVATE_KEY_HEX`]!).publicKey;
const anyOf = (roles: readonly string[]): Key => new KeyList(roles.map(publicKey), 1);

const TOPICS: Record<string, { memo: string; submitKey: Key }> = {
  chronicle: { memo: "doomsday:chronicle (agent decisions)", submitKey: anyOf(VARIANTS) },
  verdicts: { memo: "doomsday:verdicts (tribunal)", submitKey: anyOf(JUDGES) },
  heraldLog: { memo: "doomsday:herald-log (news item hashes)", submitKey: publicKey("HERALD") },
  portLog: { memo: "doomsday:port-log (Base Sepolia suspends and restores)", submitKey: publicKey("PORT_WATCHER") },
};

async function main(): Promise<void> {
  const existing: Record<string, string> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  const client = testnetClient(env.HEDERA_ACCOUNT_ID, env.HEDERA_PRIVATE_KEY_HEX);
  const admin: PrivateKey = parseKey(env.HEDERA_PRIVATE_KEY_HEX);
  try {
    for (const [name, spec] of Object.entries(TOPICS)) {
      if (existing[name]) {
        log.info("topic exists", { name, topicId: existing[name] });
        continue;
      }
      const tx = await new TopicCreateTransaction()
        .setTopicMemo(spec.memo)
        .setAdminKey(admin.publicKey)
        .setSubmitKey(spec.submitKey)
        .freezeWith(client)
        .sign(admin);
      const receipt = await (await tx.execute(client)).getReceipt(client);
      const topicId = receipt.topicId?.toString();
      if (!topicId) throw new Error(`no topic id for ${name}`);
      existing[name] = topicId;
      writeFileSync(OUT, `${JSON.stringify(existing, null, 2)}\n`); // after each, so a crash loses nothing
      log.info("topic created", { name, topicId, hashscan: `https://hashscan.io/testnet/topic/${topicId}` });
    }
  } finally {
    client.close();
  }
}

main().catch((err: unknown) => {
  log.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
