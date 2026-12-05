import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { portLogMessage } from "../src/port-log.ts";

describe("port log message", () => {
  const halt = {
    account: "account 1",
    accountAddress: "0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5",
    action: "suspend" as const,
    clock: "Midnight",
    baseTx: "0x3015386c5f63738ca7135a752cbe3b236f5bb1f7a76cb3a2965cf6432f5a3759",
    at: "2026-12-05T18:44:42.822Z",
  };

  it("names the chain, the account, what happened, why and the Base transaction", () => {
    assert.deepEqual(JSON.parse(portLogMessage(halt)), {
      v: 1,
      chain: "base-sepolia",
      account: halt.accountAddress,
      name: "account 1",
      action: "suspend",
      clock: "Midnight",
      tx: halt.baseTx,
      at: halt.at,
    });
  });

  it("fits a single HCS message chunk (1024 bytes), so it never splits", () => {
    assert.ok(Buffer.byteLength(portLogMessage(halt)) < 1024);
  });
});
