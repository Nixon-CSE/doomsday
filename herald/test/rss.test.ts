import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Logger } from "@doomsday/shared";
import { FEEDS, parseFeed, startRssRelay } from "../src/rss.ts";
import { ItemStore } from "../src/store.ts";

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

describe("startRssRelay", () => {
  const quiet: Logger = { debug() {}, info() {}, warn() {}, error() {} };
  const feed = (...links: string[]) =>
    `<rss><channel>${links.map((l) => `<item><title>t ${l}</title><link>https://x.example/${l}</link></item>`).join("")}</channel></rss>`;

  it("never relays a backlog, even from a feed that was down at startup", async () => {
    const [up, flaky] = [FEEDS[0].url, FEEDS[1].url];
    const pages = new Map<string, string[]>([
      [up, [feed("a1"), feed("a1"), feed("a2", "a1")]],
      [flaky, ["DOWN", feed("b3", "b2", "b1"), feed("b4", "b3", "b2", "b1")]],
    ]);
    const fetchFeed = async (url: string) => {
      const queue = pages.get(url);
      const body = queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? feed());
      return body === "DOWN" ? new Response("", { status: 503 }) : new Response(body);
    };

    const store = new ItemStore();
    const relay = startRssRelay(store, quiet, 3_600_000, fetchFeed);
    await new Promise((r) => setTimeout(r, 10)); // first pass: everything is backlog
    assert.equal(store.latestSeq, 0);

    await relay.poll(); // the flaky feed comes back: still backlog
    assert.equal(store.latestSeq, 0);

    await relay.poll(); // genuinely new items from both feeds
    relay.stop();
    assert.deepEqual(
      store.list(0, 10).map((i) => i.url),
      ["https://x.example/a2", "https://x.example/b4"],
    );
  });
});
