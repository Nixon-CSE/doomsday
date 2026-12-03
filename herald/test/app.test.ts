import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { createApp } from "../src/app.ts";
import { ItemStore } from "../src/store.ts";

// No facilitator is reachable here: these tests only cover what Herald does before payment.
// The paid path is exercised against testnet by scripts/paid-read.ts.
let base = "";
let close = () => {};

before(async () => {
  const store = new ItemStore();
  store.publish({ title: "seed", url: "https://example.com", source: "test", drill: false });
  const resourceServer = new x402ResourceServer(new HTTPFacilitatorClient({ url: "http://127.0.0.1:9" })).register(
    "hedera:testnet",
    new ExactHederaScheme(),
  );
  const app = createApp({
    store,
    resourceServer,
    payTo: "0.0.1234",
    priceTinybars: 100_000n,
    syncFacilitatorOnStart: false,
  });
  const server = app.listen(0);
  await new Promise<void>((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => server.close();
});

after(() => close());

describe("Herald HTTP", () => {
  it("serves /health for free", async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, latestSeq: 1 });
  });

  it("never serves /items without payment", async () => {
    const res = await fetch(`${base}/items`);
    assert.notEqual(res.status, 200);
    assert.doesNotMatch(await res.text(), /seed/);
  });

  it("refuses a malformed query for free, before asking for payment", async () => {
    for (const q of ["limit=999", "limit=0", "since=-1", "since=abc"]) {
      const res = await fetch(`${base}/items?${q}`);
      assert.equal(res.status, 400, q);
      assert.equal(res.headers.get("payment-required"), null, q);
    }
  });

  it("asks for payment on a valid query", async () => {
    const res = await fetch(`${base}/items?since=0&limit=5`);
    assert.notEqual(res.status, 400);
    assert.notEqual(res.status, 200);
  });

  it("does not advertise the framework", async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.headers.get("x-powered-by"), null);
  });
});
