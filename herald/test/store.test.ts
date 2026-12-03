import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ItemStore } from "../src/store.ts";

const item = (title = "HBAR ETF filing confirmed") => ({
  title,
  url: "https://example.com/a",
  source: "example",
  drill: false,
});

describe("ItemStore", () => {
  it("numbers items from 1 and lists them after a cursor", () => {
    const store = new ItemStore();
    store.publish(item("a"));
    store.publish(item("b"));
    store.publish(item("c"));

    assert.equal(store.latestSeq, 3);
    assert.deepEqual(store.list(0, 10).map((i) => i.seq), [1, 2, 3]);
    assert.deepEqual(store.list(1, 1).map((i) => i.title), ["b"]);
    assert.deepEqual(store.list(3, 10), []);
    assert.deepEqual(store.list(99, 10), []);
  });

  it("hashes the canonical item so the same input at a different seq hashes differently", () => {
    const store = new ItemStore();
    const now = new Date("2026-12-04T00:00:00Z");
    const a = store.publish(item(), now);
    const b = store.publish(item(), now);
    assert.match(a.hash, /^[0-9a-f]{64}$/);
    assert.notEqual(a.hash, b.hash);
  });

  it("trims and normalises input", () => {
    const store = new ItemStore();
    const saved = store.publish({ ...item("  spaced  "), source: " src " });
    assert.equal(saved.title, "spaced");
    assert.equal(saved.source, "src");
  });

  for (const [name, input] of [
    ["empty title", item("   ")],
    ["oversized title", item("x".repeat(281))],
    ["non-http url", { ...item(), url: "javascript:alert(1)" }],
    ["garbage url", { ...item(), url: "not a url" }],
    ["blank source", { ...item(), source: "  " }],
  ] as const) {
    it(`rejects ${name}`, () => {
      assert.throws(() => new ItemStore().publish(input));
    });
  }
});
