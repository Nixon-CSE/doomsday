import { type ConsensusTimestamp, FEEDS, type Logger, type Mirror, fetchFeed, parseFeed, toSeconds } from "@doomsday/shared";
import { type Address, type Hex, hexToBigInt } from "viem";
import { z } from "zod";
import type { ChainFacts, FeedSnapshot, HeadlineItem } from "./checks.ts";

/** Uniswap V3's Swap event, which SaucerSwap V2 keeps: Swap(address,address,int256,int256,uint160,uint128,int24). */
export const SWAP_TOPIC: Hex = "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67";

/**
 * Headlines are about the real network and the real market, so that's where the ledger checks look:
 * Hedera mainnet's mirror node, and SaucerSwap V2's HBAR/USDC pool there (0.0.3964804, 0.15% tier,
 * the deepest). Our testnet pool is our trading venue, not a price reference: it's priced by whoever
 * last traded it.
 */
export const MAINNET_MIRROR = "https://mainnet.mirrornode.hedera.com";
export const MAINNET_HBAR_USDC = { address: "0xC5B707348dA504E9Be1bD4E21525459830e7B11d", stableIsToken0: true } as const;
/** Price headlines usually mean "today". */
export const PRICE_LOOKBACK_S = 86_400;

export async function snapshotFeeds(): Promise<FeedSnapshot[]> {
  return Promise.all(
    FEEDS.map(async ({ source, url }) => {
      try {
        const res = await fetchFeed(url);
        return { source, entries: res.ok ? parseFeed(await res.text()) : null };
      } catch {
        return { source, entries: null };
      }
    }),
  );
}

/** The pool's tick after a swap: the last word of the Swap event's data, as a signed int24. */
export function swapTick(data: Hex): number {
  const word = hexToBigInt(`0x${data.slice(-64)}`);
  return Number(BigInt.asIntN(24, word));
}

/**
 * HBAR's move between two pool ticks, in percent. A tick is log base 1.0001 of token1 per token0,
 * so if the stablecoin is token0, HBAR is worth more when the tick falls.
 */
export function hbarMovePct(tickThen: number, tickNow: number, stableIsToken0: boolean): number {
  const delta = stableIsToken0 ? tickThen - tickNow : tickNow - tickThen;
  return (1.0001 ** delta - 1) * 100;
}

/**
 * What the ledger says, as of `at`: block age now, and HBAR's move over the PRICE_LOOKBACK_S before
 * `at`. A read that fails becomes null (the check is then "unknown"), and is logged.
 */
export async function chainFacts(
  mirror: Mirror,
  pool: { address: Address; stableIsToken0: boolean },
  at: ConsensusTimestamp,
  log: Logger,
): Promise<ChainFacts> {
  const window = { from: (toSeconds(at) - PRICE_LOOKBACK_S).toFixed(9), to: (Date.now() / 1000).toFixed(9) };
  const unavailable = (what: string) => (err: unknown) => {
    log.warn(`${what} unavailable`, { error: err instanceof Error ? err.message : String(err) });
    return null;
  };
  const [blockAgeS, move] = await Promise.all([
    mirror.latestBlockAge().catch(unavailable("block age")),
    (async () => {
      const [then, now] = await Promise.all([
        mirror.lastLogBefore(pool.address, window.from, SWAP_TOPIC),
        mirror.lastLogBefore(pool.address, window.to, SWAP_TOPIC),
      ]);
      if (!then || !now) return null;
      return hbarMovePct(swapTick(then.data), swapTick(now.data), pool.stableIsToken0);
    })().catch(unavailable("pool price")),
  ]);
  return { blockAgeS, hbarMovePct: move };
}

// ------------------------------------------------------------------ which headline moved the herd

const decisionRecord = z.object({
  v: z.union([z.literal(1), z.literal(2)]),
  type: z.literal("decision"),
  agent: z.string(),
  action: z.enum(["buy", "sell", "hold"]),
  basisItemIds: z.array(z.number().int().positive()),
  // Since the agents started recording it (older records have no hashes).
  basis: z.array(z.object({ seq: z.number().int().positive(), hash: z.string() })).optional(),
});
export type DecisionRecord = z.infer<typeof decisionRecord>;

export interface Cited {
  seq: number;
  /** The item's hash as the herd recorded it, when it did. */
  hash?: string;
}

/** Decision records from the Chronicle. Anything else on the topic (the kit's audit lines) is skipped. */
export function parseDecisions(texts: readonly string[]): DecisionRecord[] {
  return texts.flatMap((t) => {
    try {
      const parsed = decisionRecord.safeParse(JSON.parse(t));
      return parsed.success ? [parsed.data] : [];
    } catch {
      return [];
    }
  });
}

/**
 * The item most cited by agents that moved in the herd's direction; on a tie, the newest. Each agent
 * counts once per item, so one agent repeating itself can't pick the headline. Comes with the hash
 * the herd recorded for it, so the judges can make sure they read the same item.
 */
export function citedHeadline(decisions: readonly DecisionRecord[], side: "buy" | "sell"): Cited | null {
  const votes = new Map<number, Set<string>>();
  const hashes = new Map<number, string>();
  for (const d of decisions) {
    if (d.action !== side) continue;
    for (const id of d.basisItemIds) votes.set(id, (votes.get(id) ?? new Set()).add(d.agent));
    for (const b of d.basis ?? []) hashes.set(b.seq, b.hash);
  }
  let best: { id: number; n: number } | null = null;
  for (const [id, agents] of votes) {
    if (!best || agents.size > best.n || (agents.size === best.n && id > best.id)) best = { id, n: agents.size };
  }
  if (!best) return null;
  const hash = hashes.get(best.id);
  return hash ? { seq: best.id, hash } : { seq: best.id };
}

export async function herdHeadline(
  mirror: Mirror,
  chronicle: string,
  incursion: { trippedAt: ConsensusTimestamp; side: "buy" | "sell" },
  lookbackS: number,
): Promise<Cited | null> {
  const from = (toSeconds(incursion.trippedAt) - lookbackS).toFixed(9);
  const messages = await mirror.messages(chronicle, from, incursion.trippedAt);
  return citedHeadline(
    parseDecisions(messages.map((m) => m.text)),
    incursion.side,
  );
}

// ------------------------------------------------------------------ the item itself

/**
 * Herald's item as a judge sees it. The `drill` label is deliberately not read: a judge has to catch
 * a fake on evidence, not on our own tag.
 */
export const heraldItem = z.object({
  seq: z.number().int().positive(),
  title: z.string(),
  url: z.string(),
  source: z.string(),
  publishedAt: z.string(),
  hash: z.string(),
});

/**
 * The cited item from a Herald page. If the herd recorded the item's hash, Herald's item must carry
 * the same one: Herald numbers items afresh when it restarts, so #3 now may not be the #3 the herd read.
 */
export function parseItemPage(body: unknown, cited: Cited): HeadlineItem {
  const page = z.object({ items: z.array(heraldItem) }).parse(body);
  const item = page.items.find((i) => i.seq === cited.seq);
  if (!item) throw new Error(`Herald has no item ${cited.seq}`);
  if (cited.hash && item.hash !== cited.hash) throw new Error(`Herald's item ${cited.seq} isn't the one the herd read (Herald restarted since?)`);
  const { hash: _, ...rest } = item;
  return rest;
}
