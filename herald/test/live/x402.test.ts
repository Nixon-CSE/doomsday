/**
 * Live: a paid Herald read on Hedera testnet. Costs the payer 0.001 HBAR per run. The payment is
 * checked on the mirror node, not just in the response header.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { accountId, loadEnv, paidFetcher, privateKeyHex } from "@doomsday/shared";
import { z } from "zod";
import { PRICE_TINYBARS, mirrorTransaction, startHerald } from "./herald.ts";

const env = loadEnv(
  z.object({ HERALD_ACCOUNT_ID: accountId, JUDGE_C_ACCOUNT_ID: accountId, JUDGE_C_PRIVATE_KEY_HEX: privateKeyHex }),
);

describe("x402 paid read, live", { timeout: 120_000 }, () => {
  let herald: Awaited<ReturnType<typeof startHerald>>;

  before(async () => {
    herald = await startHerald(env.HERALD_ACCOUNT_ID);
    herald.store.publish({ title: "Live test item", url: "https://drill.doomsday.invalid/live-test", source: "drill-desk", drill: true });
  });
  after(() => herald.close());

  it("pays Herald 0.001 HBAR and gets the page; the transfer is on the ledger", async () => {
    const read = paidFetcher(env.JUDGE_C_ACCOUNT_ID, env.JUDGE_C_PRIVATE_KEY_HEX, PRICE_TINYBARS);
    const { res, settlement } = await read(`${herald.url}/items?since=0&limit=1`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { items: { seq: number; title: string }[] };
    assert.equal(body.items[0]?.title, "Live test item");

    assert.match(settlement ?? "", /^0\.0\.\d+@\d+\.\d+$/);
    const tx = await mirrorTransaction(settlement!);
    assert.equal(tx.result, "SUCCESS");
    const credited = tx.transfers.find((t) => t.account === env.HERALD_ACCOUNT_ID)?.amount;
    assert.equal(credited, Number(PRICE_TINYBARS));
    const debited = tx.transfers.find((t) => t.account === env.JUDGE_C_ACCOUNT_ID)?.amount;
    assert.equal(debited, -Number(PRICE_TINYBARS));
  });

  it("refuses to pay more than its cap", async () => {
    const stingy = paidFetcher(env.JUDGE_C_ACCOUNT_ID, env.JUDGE_C_PRIVATE_KEY_HEX, PRICE_TINYBARS - 1n);
    const outcome = await stingy(`${herald.url}/items?since=0&limit=1`).then(
      ({ res, settlement }) => ({ status: res.status, settlement }),
      (err: Error) => ({ status: 0, settlement: undefined, error: err.message }),
    );
    assert.notEqual(outcome.status, 200);
    assert.equal(outcome.settlement, undefined);
  });

  it("refuses a malformed query for free, before any payment", async () => {
    const res = await fetch(`${herald.url}/items?limit=0`);
    assert.equal(res.status, 400);
  });
});
