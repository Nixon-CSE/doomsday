import { XMLParser } from "fast-xml-parser";
import type { Logger } from "@doomsday/shared";
import type { ItemStore } from "./store.ts";

/** Real headlines only: title and link, never the article body. */
export const FEEDS = [
  { source: "cointelegraph", url: "https://cointelegraph.com/rss" },
  { source: "decrypt", url: "https://decrypt.co/feed" },
  { source: "theblock", url: "https://www.theblock.co/rss.xml" },
] as const;

const parser = new XMLParser({ ignoreAttributes: true, trimValues: true });

interface RssItem {
  title?: unknown;
  link?: unknown;
}

export function parseFeed(xml: string): { title: string; url: string }[] {
  const doc = parser.parse(xml) as { rss?: { channel?: { item?: RssItem | RssItem[] } } };
  const raw = doc.rss?.channel?.item;
  const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return items
    .filter((i): i is { title: string; link: string } => typeof i.title === "string" && typeof i.link === "string")
    .map((i) => ({ title: i.title, url: i.link }));
}

/**
 * Polls the allowlisted feeds and relays new headlines into the store. Each feed's first successful
 * read only records what's already there, so a restart, or a feed that was down at startup, never
 * replays a backlog as "news".
 */
export function startRssRelay(
  store: ItemStore,
  log: Logger,
  everyMs = 60_000,
  fetchFeed: (url: string) => Promise<Response> = (url) =>
    fetch(url, {
      headers: { "user-agent": "doomsday-herald/0.1 (+https://github.com/Nixon-CSE/doomsday)" },
      signal: AbortSignal.timeout(15_000),
    }),
): { stop: () => void; poll: () => Promise<void> } {
  const seen = new Set<string>();
  const primed = new Set<string>();

  async function poll(): Promise<void> {
    for (const feed of FEEDS) {
      try {
        const res = await fetchFeed(feed.url);
        if (!res.ok) {
          log.warn("feed unavailable", { source: feed.source, status: res.status });
          continue;
        }
        const relay = primed.has(feed.source);
        // Feeds list newest first; publish oldest first so sequence numbers follow time.
        for (const item of parseFeed(await res.text()).reverse()) {
          if (seen.has(item.url)) continue;
          seen.add(item.url);
          if (!relay) continue;
          try {
            store.publish({ ...item, source: feed.source, drill: false });
          } catch (err) {
            log.warn("feed item rejected", { source: feed.source, error: (err as Error).message });
          }
        }
        if (!relay) {
          primed.add(feed.source);
          log.info("feed primed", { source: feed.source, known: seen.size });
        }
      } catch (err) {
        log.warn("feed poll failed", { source: feed.source, error: (err as Error).message });
      }
    }
  }

  void poll();
  const timer = setInterval(() => void poll(), everyMs);
  return { stop: () => clearInterval(timer), poll };
}
