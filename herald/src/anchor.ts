import { type Client, TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";
import type { Logger } from "@doomsday/shared";
import type { Item, ItemStore } from "./store.ts";

/**
 * Anchors each item's hash on the Herald log topic, oldest first, one at a time, so the topic's
 * sequence order matches the feed's. A failed submit is retried before moving on: a gap would make
 * the log useless as evidence.
 */
export function startAnchoring(store: ItemStore, client: Client, topicId: string, log: Logger): void {
  const queue: Item[] = [];
  let busy = false;

  async function drain(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      while (queue.length > 0) {
        const item = queue[0]!;
        const message = JSON.stringify({ seq: item.seq, hash: item.hash, at: item.publishedAt, drill: item.drill });
        try {
          const receipt = await (
            await new TopicMessageSubmitTransaction({ topicId, message }).execute(client)
          ).getReceipt(client);
          store.setAnchor(item.seq, Number(receipt.topicSequenceNumber));
          queue.shift();
        } catch (err) {
          log.warn("anchor failed, retrying", { seq: item.seq, error: (err as Error).message });
          await new Promise((r) => setTimeout(r, 5_000));
        }
      }
    } finally {
      busy = false;
    }
  }

  store.onPublish((item) => {
    queue.push(item);
    void drain();
  });
}
