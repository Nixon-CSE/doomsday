import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Decision, PRICE_TRIGGER, afterTrade, isStaleQuote, isWaitable, nextStep, priceMove } from "../src/agent.ts";
import { tradeLimit } from "@doomsday/shared";

const DAWN = 0;
const DUSK = 1;
const ECLIPSE = 2;
const MIDNIGHT = 3;
const cap = 500_000n; // 0.5 DUSD
// A 2.7 DUSD book, 10% exit pace per 5-minute window.
const exit = { windowStart: 1_000n, base: 2_700_000n, exited: 0n, holdings: 2_700_000n, window: 300n, paceBps: 1_000n };

describe("tradeLimit", () => {
  it("is the full cap at Dawn, either way", () => {
    assert.equal(tradeLimit({ side: "buy", state: DAWN, perTradeCap: cap, exit, nowS: 1_100n }), cap);
    assert.equal(tradeLimit({ side: "sell", state: DAWN, perTradeCap: cap, exit, nowS: 1_100n }), cap);
  });

  it("is a quarter of the cap for buys at Dusk, as the vault allows", () => {
    assert.equal(tradeLimit({ side: "buy", state: DUSK, perTradeCap: cap, exit, nowS: 1_100n }), 125_000n);
  });

  it("is what's left of the exit pace for sells in Eclipse, with 5% headroom", () => {
    // 10% of 2.7 DUSD is 0.27; 0.1 already went out this window, so 0.17 is left.
    const used = { ...exit, exited: 100_000n };
    assert.equal(tradeLimit({ side: "sell", state: ECLIPSE, perTradeCap: cap, exit: used, nowS: 1_100n }), (170_000n * 95n) / 100n);
  });

  it("starts a fresh window from current holdings once the last one has passed", () => {
    const old = { ...exit, exited: 270_000n, holdings: 2_000_000n };
    assert.equal(tradeLimit({ side: "sell", state: ECLIPSE, perTradeCap: cap, exit: old, nowS: 1_300n }), (200_000n * 95n) / 100n);
  });

  it("leaves outright refusals to the Clock: Midnight, buys in Eclipse, a spent pace", () => {
    assert.equal(tradeLimit({ side: "sell", state: MIDNIGHT, perTradeCap: cap, exit, nowS: 1_100n }), cap);
    assert.equal(tradeLimit({ side: "buy", state: ECLIPSE, perTradeCap: cap, exit, nowS: 1_100n }), cap);
    const spent = { ...exit, exited: 270_000n };
    assert.equal(tradeLimit({ side: "sell", state: ECLIPSE, perTradeCap: cap, exit: spent, nowS: 1_100n }), cap);
  });
});

describe("waiting on the Clock", () => {
  it("waits out Midnight, sealed buys and a spent exit pace", () => {
    assert.ok(isWaitable({ txHash: "0x1", outcome: "refused", reason: "Sealed(3, 1796398527, 1)" }));
    assert.ok(isWaitable({ txHash: "0x1", outcome: "refused", reason: "Sealed(2, 1796398827, 2)" }));
    assert.ok(isWaitable({ txHash: "0x1", outcome: "refused", reason: "Sealed(2, 1796398827, 5)" }));
    assert.ok(isWaitable({ txHash: "0x1", outcome: "held", reason: "Held(1)" }));
  });

  it("doesn't wait on the owner's caps, settlements, errors or unknown reverts", () => {
    assert.equal(isWaitable({ txHash: "0x1", outcome: "refused", reason: "Sealed(0, 0, 3)" }), false); // OverTradeCap
    assert.equal(isWaitable({ txHash: "0x1", outcome: "refused", reason: "Sealed(0, 0, 4)" }), false); // OverDailyCap
    assert.equal(isWaitable({ txHash: "0x1", outcome: "settled", amountOut: "1" }), false);
    assert.equal(isWaitable({ error: "no HBAR to sell" }), false);
    assert.equal(isWaitable({ txHash: "0x1", outcome: "refused", reason: "Error: Too little received" }), false);
  });
});

describe("price trigger", () => {
  it("measures moves as fractions, and a 35% collapse clears the trigger", () => {
    assert.equal(priceMove(56_000n, 56_000n), 0);
    assert.ok(Math.abs(priceMove(56_000n, 36_400n) + 0.35) < 1e-9);
    assert.ok(Math.abs(priceMove(56_000n, 36_400n)) >= PRICE_TRIGGER);
    assert.ok(Math.abs(priceMove(56_000n, 53_000n)) < PRICE_TRIGGER);
    assert.equal(priceMove(0n, 1n), 0);
  });
});

describe("afterTrade", () => {
  const decision: Decision = { action: "buy", usd: 0.2, basisItemIds: [], reason: "dip" };
  const base = { decision, attempt: 0, decidedAtS: 1_000, relaxesAt: 1_180, nowS: 1_010, jitterS: 0 };

  it("is done once a trade settles, even a retry: never the same trade twice", () => {
    assert.equal(afterTrade({ ...base, attempt: 1, outcome: { txHash: "0x1", outcome: "settled", amountOut: "9" } }), undefined);
  });

  it("waits for the Clock to relax after a refusal for now", () => {
    const next = afterTrade({ ...base, outcome: { txHash: "0x1", outcome: "refused", reason: "Sealed(3, 1180, 1)" } });
    assert.deepEqual(next, { decision, attempts: 1, retryAtS: 1_183, decidedAtS: 1_000, requote: false });
  });

  it("spreads a waiting herd's retries instead of sending them all in one block", () => {
    const refused = { txHash: "0x1", outcome: "refused", reason: "Sealed(3, 1180, 1)" } as const;
    assert.equal(afterTrade({ ...base, outcome: refused, jitterS: 12.5 })?.retryAtS, 1_195.5);
  });

  it("re-quotes a stale-quote slippage revert soon, not at the Clock's pace, and still gives up after the last try", () => {
    const stale = { txHash: "0x1", outcome: "refused", reason: "Error(Too little received)" } as const;
    assert.deepEqual(afterTrade({ ...base, outcome: stale, jitterS: 4 }), { decision, attempts: 1, retryAtS: 1_019, decidedAtS: 1_000, requote: true });
    assert.equal(afterTrade({ ...base, attempt: 2, outcome: stale }), undefined);
    assert.equal(isStaleQuote(stale), true);
    assert.equal(isStaleQuote({ txHash: "0x1", outcome: "refused", reason: "Sealed(3, 1180, 1)" }), false);
  });

  it("gives up after the last try, and on refusals time won't fix", () => {
    assert.equal(afterTrade({ ...base, attempt: 2, outcome: { txHash: "0x1", outcome: "refused", reason: "Sealed(3, 1180, 1)" } }), undefined);
    assert.equal(afterTrade({ ...base, outcome: { txHash: "0x1", outcome: "refused", reason: "Sealed(1, 1180, 4)" } }), undefined);
    assert.equal(afterTrade({ ...base, outcome: { error: "no HBAR to sell" } }), undefined);
  });
});

describe("nextStep", () => {
  const decision: Decision = { action: "sell", usd: 0.4, basisItemIds: [3], reason: "exploit headline" };
  const stale = { txHash: "0x1", outcome: "refused", reason: "Error(Too little received)" } as const;
  // The 5 Dec 22:49 UTC Mirage: refused at +30 s for slippage, the pool 11.5% down by the next look.
  const requote = afterTrade({ decision, outcome: stale, attempt: 0, decidedAtS: 1_000, relaxesAt: 0, nowS: 1_010, jitterS: 4 })!;
  const herdMove = -0.115;

  it("lets the herd's own price impact wait for the re-quote, instead of re-deciding on it", () => {
    assert.equal(nextStep({ news: false, move: herdMove, pending: requote, nowS: 1_015 }), "idle");
    assert.equal(nextStep({ news: false, move: herdMove, pending: requote, nowS: 1_019 }), "retry");
  });

  it("still decides afresh on news, even with a re-quote waiting", () => {
    assert.equal(nextStep({ news: true, move: 0, pending: requote, nowS: 1_015 }), "decide");
  });

  it("decides afresh on a big move when nothing waits, or only the Clock does", () => {
    assert.equal(nextStep({ news: false, move: herdMove, pending: undefined, nowS: 1_015 }), "decide");
    const onClock = afterTrade({ decision, outcome: { txHash: "0x1", outcome: "refused", reason: "Sealed(3, 1180, 1)" }, attempt: 0, decidedAtS: 1_000, relaxesAt: 1_180, nowS: 1_010, jitterS: 0 })!;
    assert.equal(nextStep({ news: false, move: herdMove, pending: onClock, nowS: 1_015 }), "decide");
    assert.equal(nextStep({ news: false, move: 0, pending: onClock, nowS: 1_015 }), "idle");
    assert.equal(nextStep({ news: false, move: 0, pending: onClock, nowS: 1_183 }), "retry");
  });

  it("drops a trade that has waited past its expiry, and idles with nothing to do", () => {
    assert.equal(nextStep({ news: false, move: herdMove, pending: requote, nowS: 1_000 + 20 * 60 + 1 }), "drop");
    assert.equal(nextStep({ news: false, move: 0.02, pending: undefined, nowS: 1_015 }), "idle");
  });
});
