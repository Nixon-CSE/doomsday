import { HTTPFacilitatorClient } from "@x402/core/server";
import { x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { NETWORK, accountId, createLogger, loadEnv, privateKeyHex, testnetClient } from "@doomsday/shared";
import { getAddress } from "viem";
import { z } from "zod";
import topics from "../../contracts/deployments/hcs-topics.json" with { type: "json" };
import { startAnchoring } from "./anchor.ts";
import { createApp } from "./app.ts";
import { PublisherRegistry } from "./publish.ts";
import { startRssRelay } from "./rss.ts";
import { ItemStore } from "./store.ts";

const env = loadEnv(
  z.object({
    HERALD_ACCOUNT_ID: accountId,
    HERALD_PRIVATE_KEY_HEX: privateKeyHex, // signs Herald-log anchors only; payments need no key
    MIRAGE_EVM_ADDRESS: z.string().transform((a) => getAddress(a)),
    HERALD_PORT: z.coerce.number().int().min(1).max(65535).default(4021),
    // 0.001 HBAR a page. Cheap enough for five agents polling, real enough to show on HashScan.
    HERALD_PRICE_TINYBARS: z.coerce.bigint().positive().default(100_000n),
    HERALD_RSS: z.enum(["on", "off"]).default("on"),
    X402_FACILITATOR_URL: z.url().default("https://api.testnet.blocky402.com"),
  }),
);
const log = createLogger("herald");

const store = new ItemStore();
store.onPublish((item) =>
  log.info("item", { seq: item.seq, source: item.source, drill: item.drill, title: item.title.slice(0, 80) }),
);

const hedera = testnetClient(env.HERALD_ACCOUNT_ID, env.HERALD_PRIVATE_KEY_HEX);
startAnchoring(store, hedera, topics.heraldLog, log);
const stopRss = env.HERALD_RSS === "on" ? startRssRelay(store, log) : () => {};

const resourceServer = new x402ResourceServer(new HTTPFacilitatorClient({ url: env.X402_FACILITATOR_URL })).register(
  NETWORK,
  new ExactHederaScheme(),
);
const publishers = new PublisherRegistry([{ address: env.MIRAGE_EVM_ADDRESS, name: "mirage", drill: true }]);

const app = createApp({
  store,
  publishers,
  resourceServer,
  payTo: env.HERALD_ACCOUNT_ID,
  priceTinybars: env.HERALD_PRICE_TINYBARS,
});
const server = app.listen(env.HERALD_PORT, () => {
  log.info("listening", {
    port: env.HERALD_PORT,
    payTo: env.HERALD_ACCOUNT_ID,
    priceTinybars: env.HERALD_PRICE_TINYBARS,
    heraldLog: topics.heraldLog,
    rss: env.HERALD_RSS,
  });
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    log.info("shutting down", { signal });
    stopRss();
    server.close(() => {
      hedera.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5_000).unref();
  });
}
