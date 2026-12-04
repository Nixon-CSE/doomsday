/**
 * Posts one signed item to Herald as a registered publisher (Mirage, the labelled drill publisher).
 *
 *   npm run publish -- "headline" https://source.example/story [source-name]
 */
import { createLogger, loadEnv, privateKeyHex } from "@doomsday/shared";
import { privateKeyToAccount } from "viem/accounts";
import { z } from "zod";
import { publishMessage } from "../../herald/src/publish.ts";

const log = createLogger("publish");
const env = loadEnv(z.object({ MIRAGE_PRIVATE_KEY_HEX: privateKeyHex, HERALD_URL: z.url().default("http://localhost:4021") }));

const [title, url, source = "drill-desk"] = process.argv.slice(2);
if (!title || !url) {
  log.error('usage: npm run publish -- "headline" https://url [source]');
  process.exit(1);
}

const mirage = privateKeyToAccount(`0x${env.MIRAGE_PRIVATE_KEY_HEX}`);
const body = { title, url, source, issuedAt: Math.floor(Date.now() / 1000) };
const res = await fetch(`${env.HERALD_URL}/publish`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ ...body, signature: await mirage.signMessage({ message: publishMessage(body) }) }),
});
const out = await res.json();
if (!res.ok) {
  log.error("publish rejected", { status: res.status, ...out });
  process.exit(1);
}
log.info("published", { seq: out.seq, drill: out.drill, title: out.title });
