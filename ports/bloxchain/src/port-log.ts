/**
 * The port log: every suspend and restore the watcher makes on Base Sepolia is also written to a
 * Hedera topic (`portLog` in contracts/deployments/hcs-topics.json). So the Clock's Midnight, the
 * judges' verdicts and the halt on the other chain read in one place, on Hedera, in order.
 *
 * Only the port-watcher role's key may submit (ops/src/create-topics.ts). That account holds a few
 * HBAR for fees and nothing else, and it stays on the laptop with the watcher.
 *
 * The halt comes first: a message is queued after the Base transaction lands, and a failed submit is
 * retried in the background, oldest first, so the topic's order matches the halts' order.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";
import { REPO_ROOT, accountId, createLogger, loadEnv, privateKeyHex, testnetClient } from "@doomsday/shared";
import { z } from "zod";

const log = createLogger("port-log");
const RETRY_MS = 5_000;

export interface Halt {
  account: string;
  accountAddress: string;
  action: "suspend" | "restore";
  clock: string;
  baseTx: string;
  at: string;
}

/** The message, small and stable: one line of JSON a reader can match to its BaseScan transaction. */
export function portLogMessage(h: Halt): string {
  return JSON.stringify({ v: 1, chain: "base-sepolia", account: h.accountAddress, name: h.account, action: h.action, clock: h.clock, tx: h.baseTx, at: h.at });
}

export interface Logged {
  halt: Halt;
  topicId: string;
  sequence: number;
}

export interface PortLog {
  topicId: string;
  record(h: Halt): void;
  /** Resolves once everything queued so far is on the topic. */
  flush(): Promise<Logged[]>;
  close(): void;
}

export function startPortLog(): PortLog {
  const env = loadEnv(z.object({ PORT_WATCHER_ACCOUNT_ID: accountId, PORT_WATCHER_PRIVATE_KEY_HEX: privateKeyHex }));
  const topics = JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/deployments/hcs-topics.json"), "utf8")) as { portLog?: string };
  if (!topics.portLog) throw new Error("hcs-topics.json has no portLog topic: run `npm run accounts -- port-watcher` then `npm run topics`");
  const topicId = topics.portLog;
  const client = testnetClient(env.PORT_WATCHER_ACCOUNT_ID, env.PORT_WATCHER_PRIVATE_KEY_HEX);
  const queue: Halt[] = [];
  const logged: Logged[] = [];
  let draining: Promise<void> | undefined;

  async function drain(): Promise<void> {
    while (queue.length > 0) {
      const halt = queue[0]!;
      try {
        const receipt = await (await new TopicMessageSubmitTransaction({ topicId, message: portLogMessage(halt) }).execute(client)).getReceipt(client);
        const sequence = Number(receipt.topicSequenceNumber);
        logged.push({ halt, topicId, sequence });
        log.info(`logged on Hedera: ${halt.account} ${halt.action}`, { topicId, sequence });
        queue.shift();
      } catch (err) {
        log.warn("port log submit failed, retrying", { account: halt.account, action: halt.action, error: (err as Error).message });
        await new Promise((r) => setTimeout(r, RETRY_MS));
      }
    }
  }

  const kick = () => {
    draining ??= drain().finally(() => {
      draining = undefined;
    });
    return draining;
  };

  return {
    topicId,
    record(h) {
      queue.push(h);
      void kick();
    },
    async flush() {
      while (queue.length > 0) await kick();
      return [...logged];
    },
    close: () => client.close(),
  };
}
