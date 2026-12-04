import { createHash } from "node:crypto";

export interface NewItem {
  title: string;
  url: string;
  source: string;
  /** Drill items are synthetic. They are always labelled, on the wire and in the UI. */
  drill: boolean;
  /** Registered publisher that signed the item; absent for relayed RSS headlines. */
  publisher?: string;
}

export interface Item extends NewItem {
  seq: number;
  publishedAt: string;
  /** sha256 of the canonical item; this is what gets anchored on the Herald log topic. */
  hash: string;
  /** Sequence number of the item's hash on the Herald log topic, once anchored. */
  anchorSeq?: number;
}

const MAX_TITLE = 280;

/** Append-only feed. Sequence numbers start at 1 and never repeat. */
export class ItemStore {
  readonly #items: Item[] = [];
  readonly #listeners: ((item: Item) => void)[] = [];

  publish(input: NewItem, now: Date = new Date()): Item {
    const title = input.title.trim();
    if (!title || title.length > MAX_TITLE) throw new RangeError(`title must be 1-${MAX_TITLE} characters`);
    const url = new URL(input.url); // throws on garbage
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new RangeError("url must be http(s)");

    const source = input.source.trim();
    if (!source) throw new RangeError("source is required");

    const base = {
      title,
      url: url.toString(),
      source,
      drill: input.drill,
      ...(input.publisher ? { publisher: input.publisher } : {}),
    };
    const seq = this.#items.length + 1;
    const publishedAt = now.toISOString();
    const hash = createHash("sha256").update(JSON.stringify({ seq, publishedAt, ...base })).digest("hex");
    const item: Item = { seq, publishedAt, hash, ...base };
    this.#items.push(item);
    for (const listener of this.#listeners) listener(item);
    return item;
  }

  onPublish(listener: (item: Item) => void): void {
    this.#listeners.push(listener);
  }

  setAnchor(seq: number, anchorSeq: number): void {
    const item = this.#items[seq - 1];
    if (item) item.anchorSeq = anchorSeq;
  }

  /** Items with seq > since, oldest first. */
  list(since: number, limit: number): Item[] {
    return this.#items.slice(since, since + limit);
  }

  get latestSeq(): number {
    return this.#items.length;
  }
}
