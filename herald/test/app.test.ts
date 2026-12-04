import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { createApp } from "../src/app.ts";
import { PublisherRegistry, publishMessage } from "../src/publish.ts";
import { ItemStore } from "../src/store.ts";

// No facilitator is reachable here: these tests only cover what Herald does before payment.
// The paid path is exercised against testnet by scripts/paid-read.ts.
const mirage = privateKeyToAccount(generatePrivateKey());
const stranger = privateKeyToAccount(generatePrivateKey());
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
    publishers: new PublisherRegistry([{ address: mirage.address, name: "mirage", drill: true }]),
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

  it("accepts a signed post from a registered publisher and labels it as a drill", async () => {
    const res = await post(await signed(mirage, "HBAR bridge drained"));
    assert.equal(res.status, 201);
    const item = (await res.json()) as { seq: number; drill: boolean; publisher: string };
    assert.equal(item.drill, true);
    assert.equal(item.publisher, "mirage");
  });

  it("rejects unknown publishers, replays, stale timestamps and bad bodies", async () => {
    assert.equal((await post(await signed(stranger, "x"))).status, 403);

    const once = await signed(mirage, "only once");
    assert.equal((await post(once)).status, 201);
    assert.equal((await post(once)).status, 409);

    const stale = await signed(mirage, "old news", Math.floor(Date.now() / 1000) - 3_600);
    assert.equal((await post(stale)).status, 401);

    assert.equal((await post({ title: "no signature" })).status, 400);
  });

  it("does not advertise the framework", async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.headers.get("x-powered-by"), null);
  });
});

async function signed(account: typeof mirage, title: string, issuedAt = Math.floor(Date.now() / 1000)) {
  const body = { title, url: "https://example.com/drill", source: "drill-desk", issuedAt };
  return { ...body, signature: await account.signMessage({ message: publishMessage(body) }) };
}

function post(body: unknown) {
  return fetch(`${base}/publish`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
