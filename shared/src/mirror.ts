import type { Hex } from "viem";

/** Hedera consensus timestamps are "seconds.nanos" strings; the mirror node takes them as filters. */
export type ConsensusTimestamp = string;

export interface MirrorLog {
  timestamp: ConsensusTimestamp;
  topics: Hex[];
  data: Hex;
  txHash: Hex;
}

export interface TopicMessage {
  timestamp: ConsensusTimestamp;
  payer: string;
  text: string;
}

export const toSeconds = (ts: ConsensusTimestamp): number => Number(ts);

/** Thin, read-only client for the parts of the mirror node REST API we use. */
export class Mirror {
  constructor(readonly baseUrl: string) {}

  /**
   * Logs emitted by `address`, oldest first, in (after, upTo]. The mirror node only filters on
   * topics inside an explicit time range, so both ends are always sent.
   */
  async logs(address: string, after: ConsensusTimestamp, upTo: ConsensusTimestamp, topic0?: Hex): Promise<MirrorLog[]> {
    const filter = topic0 ? `&topic0=${topic0}` : "";
    const rows = await this.#pages<RawLog>(
      `/api/v1/contracts/${address}/results/logs?timestamp=gt:${after}&timestamp=lte:${upTo}${filter}&order=asc&limit=100`,
      "logs",
    );
    return rows.map((l) => ({ timestamp: l.timestamp, topics: l.topics, data: l.data, txHash: l.transaction_hash }));
  }

  /** The newest log from `address` at or before `at` whose first topic is `topic0`, looking back 6 days. */
  async lastLogBefore(address: string, at: ConsensusTimestamp, topic0: Hex): Promise<MirrorLog | undefined> {
    // Topic searches must span at most 7 days, measured to the nanosecond; 6 keeps clear of the edge.
    const from = (toSeconds(at) - 6 * 86_400).toFixed(0);
    const body = await this.#get<{ logs: RawLog[] }>(
      `/api/v1/contracts/${address}/results/logs?timestamp=gt:${from}&timestamp=lte:${at}&topic0=${topic0}&order=desc&limit=1`,
    );
    const l = body.logs[0];
    return l && { timestamp: l.timestamp, topics: l.topics, data: l.data, txHash: l.transaction_hash };
  }

  /** Single-chunk messages on `topic` in [from, to], oldest first, decoded as UTF-8. */
  async messages(topic: string, from: ConsensusTimestamp, to: ConsensusTimestamp): Promise<TopicMessage[]> {
    const rows = await this.#pages<RawMessage>(
      `/api/v1/topics/${topic}/messages?timestamp=gte:${from}&timestamp=lte:${to}&order=asc&limit=100`,
      "messages",
    );
    return rows
      .filter((m) => (m.chunk_info?.total ?? 1) === 1)
      .map((m) => ({
        timestamp: m.consensus_timestamp,
        payer: m.payer_account_id,
        text: Buffer.from(m.message, "base64").toString("utf8"),
      }));
  }

  /** Seconds since the newest record file the mirror node has seen. */
  async latestBlockAge(nowS = Date.now() / 1000): Promise<number> {
    const body = await this.#get<{ blocks: { timestamp: { to: string } }[] }>("/api/v1/blocks?order=desc&limit=1");
    const block = body.blocks[0];
    if (!block) throw new Error("mirror node returned no blocks");
    return nowS - toSeconds(block.timestamp.to);
  }

  async #pages<T>(path: string, key: string, maxPages = 10): Promise<T[]> {
    const out: T[] = [];
    let next: string | null = path;
    for (let page = 0; next && page < maxPages; page++) {
      const body: Record<string, unknown> & { links?: { next: string | null } } = await this.#get(next);
      out.push(...((body[key] as T[] | undefined) ?? []));
      next = body.links?.next ?? null;
    }
    return out;
  }

  async #get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { _status?: { messages?: { message: string }[] } };
      throw new Error(`mirror ${res.status} on ${path.split("?")[0]}: ${body._status?.messages?.[0]?.message ?? "no detail"}`);
    }
    return (await res.json()) as T;
  }
}

interface RawLog {
  timestamp: string;
  topics: Hex[];
  data: Hex;
  transaction_hash: Hex;
}

interface RawMessage {
  consensus_timestamp: string;
  payer_account_id: string;
  message: string;
  chunk_info?: { total: number };
}
