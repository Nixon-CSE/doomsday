import { XMLParser } from "fast-xml-parser";

/**
 * The allowlisted outlets. Herald relays their headlines (title and link only); the Tribunal reads
 * the same feeds as evidence. CoinDesk is left out: it rate-limits automated readers (429).
 */
export const FEEDS = [
  { source: "cointelegraph", url: "https://cointelegraph.com/rss" },
  { source: "decrypt", url: "https://decrypt.co/feed" },
  { source: "theblock", url: "https://www.theblock.co/rss.xml" },
] as const;

export interface FeedEntry {
  title: string;
  url: string;
}

const parser = new XMLParser({ ignoreAttributes: true, trimValues: true });

interface RssItem {
  title?: unknown;
  link?: unknown;
}

/** Newest first, as the feed lists them. Entries without a string title and link are dropped. */
export function parseFeed(xml: string): FeedEntry[] {
  const doc = parser.parse(xml) as { rss?: { channel?: { item?: RssItem | RssItem[] } } };
  const raw = doc.rss?.channel?.item;
  const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return items
    .filter((i): i is { title: string; link: string } => typeof i.title === "string" && typeof i.link === "string")
    .map((i) => ({ title: i.title, url: i.link }));
}

export function fetchFeed(url: string): Promise<Response> {
  return fetch(url, {
    headers: { "user-agent": "doomsday/0.1 (+https://github.com/Nixon-CSE/doomsday)" },
    signal: AbortSignal.timeout(15_000),
  });
}
