/**
 * One paid read of the Herald, the way a Variant will do it: hit /items, get a 402,
 * sign an HBAR transfer, retry, and print the settlement tx.
 *
 *   npm run herald                 # in one terminal
 *   npm run herald:paid-read       # in another; pays as variant-alpha by default
 */
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { NETWORK, accountId, createLogger, hashscanTx, loadEnv, parseKey, privateKeyHex } from "@doomsday/shared";
import { z } from "zod";

const env = loadEnv(
  z.object({
    VARIANT_ALPHA_ACCOUNT_ID: accountId,
    VARIANT_ALPHA_PRIVATE_KEY_HEX: privateKeyHex,
    HERALD_URL: z.url().default("http://localhost:4021"),
    // The payer refuses anything above this, whatever the 402 asks for.
    HERALD_MAX_PRICE_TINYBARS: z.coerce.bigint().positive().default(200_000n),
  }),
);
const log = createLogger("paid-read");

const signer = createClientHederaSigner(env.VARIANT_ALPHA_ACCOUNT_ID, parseKey(env.VARIANT_ALPHA_PRIVATE_KEY_HEX), {
  network: NETWORK,
});
const client = new x402Client().register(NETWORK, new ExactHederaScheme(signer)).setSpendControls({
  allowedAssets: [{ network: NETWORK, asset: "0.0.0", maxAmountPerPayment: env.HERALD_MAX_PRICE_TINYBARS.toString() }],
});
const fetchWithPayment = wrapFetchWithPayment(fetch, client);

const res = await fetchWithPayment(`${env.HERALD_URL}/items?since=0&limit=5`);
if (!res.ok) {
  log.error("read failed", { status: res.status, body: await res.text() });
  process.exit(1);
}
const body = (await res.json()) as { items: unknown[]; latestSeq: number };

const settlement = res.headers.get("PAYMENT-RESPONSE")
  ? new x402HTTPClient(client).getPaymentSettleResponse((name) => res.headers.get(name))
  : undefined;

log.info("paid read ok", {
  payer: env.VARIANT_ALPHA_ACCOUNT_ID,
  items: body.items.length,
  latestSeq: body.latestSeq,
  tx: settlement?.transaction,
  hashscan: settlement?.transaction ? hashscanTx(settlement.transaction) : undefined,
});
