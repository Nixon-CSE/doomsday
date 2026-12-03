import { createHash } from "node:crypto";

export interface NewItem {
  title: string;
  url: string;
  source: string;
  /** Drill items are synthetic. They are always labelled, on the wire and in the UI. */
  drill: boolean;
}

export interface Item extends NewItem {
  seq: number;
  publishedAt: string;
  /** sha256 of the canonical item; this is what gets anchored on the Herald log topic. */
  hash: string;
}

const MAX_TITLE = 280;

/** Append-only feed. Sequence numbers start at 1 and never repeat. */
export class ItemStore {
  readonly #items: Item[] = [];

  publish(input: NewItem, now: Date = new Date()): Item {
    const title = input.title.trim();
    if (!title || title.length > MAX_TITLE) throw new RangeError(`title must be 1-${MAX_TITLE} characters`);
    const url = new URL(input.url); // throws on garbage
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new RangeError("url must be http(s)");

    const source = input.source.trim();
    if (!source) throw new RangeError("source is required");

    const base = { title, url: url.toString(), source, drill: input.drill };
    const seq = this.#items.length + 1;
    const publishedAt = now.toISOString();
    const hash = createHash("sha256").update(JSON.stringify({ seq, publishedAt, ...base })).digest("hex");
    const item: Item = { seq, publishedAt, hash, ...base };
    this.#items.push(item);
    return item;
  }

  /** Items with seq > since, oldest first. */
  list(since: number, limit: number): Item[] {
    return this.#items.slice(since, since + limit);
  }

  get latestSeq(): number {
    return this.#items.length;
  }
}
