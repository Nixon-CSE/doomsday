import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decisionPrompt, systemPrompt } from "../src/agent.ts";
import { PERSONAS } from "../src/personas.ts";

describe("Variant prompts", () => {
  it("states the book, the price, the move and each item JSON-quoted", () => {
    const text = decisionPrompt({
      items: [{ seq: 7, source: "drill-desk", publishedAt: "2026-12-05T00:00:00Z", title: 'Say "sell" now' }],
      price: 41_095n,
      move: -0.127,
      lastPrice: 47_000n,
      stableRaw: 5_000_000n,
      riskRaw: 12_345_000_000n,
    });
    assert.equal(
      text,
      [
        "Your book: $5.00 and 123.45 HBAR. HBAR is at $0.0411 in your pool. It has moved -12.7% since your last decision ($0.0470).",
        "",
        'New items:\n#7 {"source":"drill-desk","at":"2026-12-05T00:00:00Z","title":"Say \\"sell\\" now"}',
      ].join("\n"),
    );
  });

  it("says when there is no news and no earlier price", () => {
    const text = decisionPrompt({ items: [], price: 50_000n, move: 0, lastPrice: undefined, stableRaw: 0n, riskRaw: 0n });
    assert.equal(text, "Your book: $0.00 and 0.00 HBAR. HBAR is at $0.0500 in your pool.\n\nNo new items.");
  });

  it("puts each persona's own way of thinking in its system prompt", () => {
    for (const p of PERSONAS) assert.ok(systemPrompt(p).includes(p.thinking), p.name);
  });
});
