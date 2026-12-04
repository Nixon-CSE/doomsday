/** Live: the allowlisted outlets' real RSS feeds, through the same fetch and parser Herald and the Tribunal use. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FEEDS, fetchFeed, parseFeed } from "../../src/feeds.ts";

describe("allowlisted feeds, live", { timeout: 60_000 }, () => {
  for (const feed of FEEDS) {
    it(`${feed.source} answers with headlines and links`, async () => {
      const res = await fetchFeed(feed.url);
      assert.equal(res.status, 200);
      const entries = parseFeed(await res.text());
      assert.ok(entries.length >= 5, `${entries.length} entries`);
      for (const e of entries) {
        assert.ok(e.title.trim().length > 0);
        assert.match(e.url, /^https?:\/\//);
      }
    });
  }
});
