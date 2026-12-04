import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseFeed } from "../src/rss.ts";

describe("parseFeed", () => {
  it("keeps title and link, drops entries missing either", () => {
    const xml = `<?xml version="1.0"?><rss><channel>
      <item><title>One</title><link>https://a.example/1</link><description>body</description></item>
      <item><title>No link</title></item>
      <item><title>Two</title><link>https://a.example/2</link></item>
    </channel></rss>`;
    assert.deepEqual(parseFeed(xml), [
      { title: "One", url: "https://a.example/1" },
      { title: "Two", url: "https://a.example/2" },
    ]);
  });

  it("handles a feed with one item and an empty feed", () => {
    assert.equal(parseFeed("<rss><channel><item><title>Solo</title><link>https://a.example</link></item></channel></rss>").length, 1);
    assert.deepEqual(parseFeed("<rss><channel></channel></rss>"), []);
  });
});
