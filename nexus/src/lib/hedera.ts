/**
 * Everything Nexus shows, read in the browser from Hedera testnet's public mirror node: the Clock
 * through `contracts/call`, and what the agents and judges wrote to HCS. Read-only, no keys.
 */
import { type Address, type Hex, decodeFunctionResult, encodeFunctionData, parseAbi } from "viem";
import deployment from "@/deployment.json";

export const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";
export const HASHSCAN = "https://hashscan.io/testnet";
export { deployment };

export const STATES = ["Dawn", "Dusk", "Eclipse", "Midnight"] as const;
export type State = (typeof STATES)[number];

const clockAbi = parseAbi([
  "function state() view returns (uint8)",
  "function relaxesAt() view returns (uint64)",
  "function totalValue() view returns (uint256)",
  "function incursionCount() view returns (uint64)",
  "function herdMin() view returns (uint8)",
  "function herdShareBps() view returns (uint16)",
  "function herdWindow() view returns (uint32)",
  "function quoteStable(uint256) view returns (uint256)",
  "function votesFor(uint64) view returns (uint256 real, uint256 mirage)",
  "function bunkers(address) view returns (bool bound, uint8 index, uint64 lastIncreaseAt, uint64 lastReduceAt, uint128 value)",
]);
type ClockFn = (typeof clockAbi)[number]["name"];

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${MIRROR}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`mirror ${res.status}`);
  return (await res.json()) as T;
}

async function call<const F extends ClockFn>(functionName: F, args: readonly unknown[] = []): Promise<unknown> {
  const data = encodeFunctionData({ abi: clockAbi, functionName, args } as never) as Hex;
  const res = await fetch(`${MIRROR}/contracts/call`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ data, to: deployment.clock, block: "latest" }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`mirror call ${functionName}: ${res.status}`);
  const { result } = (await res.json()) as { result: Hex };
  return decodeFunctionResult({ abi: clockAbi, functionName, data: result } as never);
}

export interface Herd {
  agents: number;
  shareBps: number;
}

export interface ClockView {
  state: State;
  relaxesAt: number;
  usdPerHbar: number;
  incursions: number;
  rules: { herdMin: number; herdShareBps: number; herdWindow: number };
  herd: { sell: Herd; buy: Herd };
  bunkers: { agent: string; valueUsd: number; lastBuyAt: number; lastSellAt: number }[];
}

// Fixed at deploy, so read once; a failed read isn't cached.
let rulesOnce: Promise<ClockView["rules"]> | undefined;
const readRules = () =>
  (rulesOnce ??= Promise.all([call("herdMin"), call("herdShareBps"), call("herdWindow")])
    .then(([a, b, c]) => ({ herdMin: Number(a), herdShareBps: Number(b), herdWindow: Number(c) }))
    .catch((err: unknown) => {
      rulesOnce = undefined;
      throw err;
    }));

/** The Clock now, and the Incursion Meter computed the way the Clock computes it. */
export async function readClock(nowS = Date.now() / 1000): Promise<ClockView> {
  const fixed = await readRules();
  const agents = Object.entries(deployment.bunkers);
  const [state, relaxesAt, total, price, incursions, ...books] = await Promise.all([
    call("state"),
    call("relaxesAt"),
    call("totalValue"),
    call("quoteStable", [100_000_000n]),
    call("incursionCount"),
    ...agents.map(([, address]) => call("bunkers", [address as Address])),
  ]);

  const herd = (side: "sell" | "buy"): Herd => {
    let count = 0;
    let value = 0n;
    for (const book of books as readonly [boolean, number, bigint, bigint, bigint][]) {
      const last = Number(side === "buy" ? book[2] : book[3]);
      if (last !== 0 && nowS - last < fixed.herdWindow) {
        count++;
        value += book[4];
      }
    }
    const totalValue = total as bigint;
    return { agents: count, shareBps: totalValue === 0n ? 0 : Number((value * 10_000n) / totalValue) };
  };

  return {
    state: STATES[Number(state)] ?? "Dawn",
    relaxesAt: Number(relaxesAt),
    usdPerHbar: Number(price) / 1e6,
    incursions: Number(incursions),
    rules: fixed,
    herd: { sell: herd("sell"), buy: herd("buy") },
    bunkers: agents.map(([agent], i) => {
      const book = books[i] as readonly [boolean, number, bigint, bigint, bigint];
      return { agent, valueUsd: Number(book[4]) / 1e6, lastBuyAt: Number(book[2]), lastSellAt: Number(book[3]) };
    }),
  };
}

export async function votesFor(incursion: number): Promise<{ real: number; mirage: number }> {
  const [real, mirage] = (await call("votesFor", [BigInt(incursion)])) as readonly [bigint, bigint];
  return { real: Number(real), mirage: Number(mirage) };
}

interface TopicMessage {
  consensus_timestamp: string;
  payer_account_id: string;
  message: string;
  sequence_number: number;
}

/** Newest first. Messages that aren't JSON (the Agent Kit's own audit lines) are skipped. */
async function topicJson<T>(topic: string, limit: number): Promise<(T & { at: number; seq: number; payer: string })[]> {
  const { messages } = await get<{ messages: TopicMessage[] }>(`/topics/${topic}/messages?order=desc&limit=${limit}`);
  return messages.flatMap((m) => {
    try {
      const body = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m.message), (c) => c.charCodeAt(0)))) as T;
      return [{ ...body, at: Number(m.consensus_timestamp), seq: m.sequence_number, payer: m.payer_account_id }];
    } catch {
      return [];
    }
  });
}

export interface Check {
  result: "pass" | "fail" | "unknown";
  detail: string;
}

export interface Ruling {
  type: "ruling";
  judge: string;
  model: string;
  incursion: string;
  verdict: "real" | "mirage" | null;
  item: { seq: number; source: string; title: string };
  checks: { source: Check; corroboration: Check; onChain: Check } | null;
  note?: string;
  at: number;
}

export const rulings = async (): Promise<Ruling[]> =>
  (await topicJson<Ruling>(deployment.topics.verdicts, 24)).filter((r) => r.type === "ruling");

export interface Decision {
  type: "decision";
  agent: string;
  model: string;
  action: "buy" | "sell" | "hold";
  usd?: number;
  usdc?: number; // records from before the drill dollar (Chronicle v1)
  trigger?: "news" | "price";
  priceMovePct?: number;
  basisItemIds: number[];
  reason: string;
  x402?: string;
  at: number;
}

export interface Trade {
  type: "trade";
  agent: string;
  side: "buy" | "sell";
  attempt?: number;
  txHash?: Hex;
  outcome?: "settled" | "held" | "refused";
  reason?: string;
  error?: string;
  at: number;
}

export async function chronicle(): Promise<(Decision | Trade)[]> {
  const records = await topicJson<Decision | Trade>(deployment.topics.chronicle, 60);
  return records.filter((r) => r.type === "decision" || r.type === "trade");
}
