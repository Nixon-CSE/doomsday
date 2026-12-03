import { HTTPFacilitatorClient } from "@x402/core/server";
import { x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { NETWORK, accountId, createLogger, loadEnv } from "@doomsday/shared";
import { z } from "zod";
import { createApp } from "./app.ts";
import { ItemStore } from "./store.ts";

const env = loadEnv(
  z.object({
    HERALD_ACCOUNT_ID: accountId,
    HERALD_PORT: z.coerce.number().int().min(1).max(65535).default(4021),
    // 0.001 HBAR a page. Cheap enough for five agents polling, real enough to show on HashScan.
    HERALD_PRICE_TINYBARS: z.coerce.bigint().positive().default(100_000n),
    X402_FACILITATOR_URL: z.url().default("https://api.testnet.blocky402.com"),
  }),
);
const log = createLogger("herald");

const resourceServer = new x402ResourceServer(new HTTPFacilitatorClient({ url: env.X402_FACILITATOR_URL })).register(
  NETWORK,
  new ExactHederaScheme(),
);

const store = new ItemStore();
store.publish({ title: "Herald online", url: "https://github.com/Nixon-CSE/doomsday", source: "herald", drill: false });

const app = createApp({ store, resourceServer, payTo: env.HERALD_ACCOUNT_ID, priceTinybars: env.HERALD_PRICE_TINYBARS });
const server = app.listen(env.HERALD_PORT, () => {
  log.info("listening", {
    port: env.HERALD_PORT,
    payTo: env.HERALD_ACCOUNT_ID,
    priceTinybars: env.HERALD_PRICE_TINYBARS,
    facilitator: env.X402_FACILITATOR_URL,
  });
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    log.info("shutting down", { signal });
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5_000).unref();
  });
}
