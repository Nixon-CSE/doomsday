/** A real Herald, in-process on a free port, settling x402 payments through the live Blocky402 facilitator. */
import type { AddressInfo } from "node:net";
import { NETWORK } from "@doomsday/shared";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { createApp } from "../../src/app.ts";
import { PublisherRegistry } from "../../src/publish.ts";
import { ItemStore } from "../../src/store.ts";

export const PRICE_TINYBARS = 100_000n;

export async function startHerald(payTo: string): Promise<{ url: string; store: ItemStore; close: () => Promise<void> }> {
  const store = new ItemStore();
  const resourceServer = new x402ResourceServer(new HTTPFacilitatorClient({ url: "https://api.testnet.blocky402.com" })).register(
    NETWORK,
    new ExactHederaScheme(),
  );
  const app = createApp({ store, publishers: new PublisherRegistry([]), resourceServer, payTo, priceTinybars: PRICE_TINYBARS });
  const server = app.listen(0);
  await new Promise<void>((r) => server.once("listening", () => r()));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    store,
    close: () => new Promise((r) => server.close(() => r())),
  };
}

/** Waits for the mirror node to index a transaction (given as `0.0.x@seconds.nanos`) and returns it. */
export async function mirrorTransaction(
  txId: string,
  mirror = "https://testnet.mirrornode.hedera.com",
): Promise<{ result: string; transfers: { account: string; amount: number }[] }> {
  const [payer, validStart] = txId.split("@");
  const id = `${payer}-${validStart!.replace(".", "-")}`;
  for (let attempt = 0; attempt < 20; attempt++) {
    const res = await fetch(`${mirror}/api/v1/transactions/${id}`);
    if (res.ok) {
      const body = (await res.json()) as { transactions: { result: string; transfers: { account: string; amount: number }[] }[] };
      if (body.transactions[0]) return body.transactions[0];
    }
    await new Promise((r) => setTimeout(r, 2_000));
  }
  throw new Error(`mirror node never indexed ${txId}`);
}
