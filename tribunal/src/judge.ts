import { type Logger, type ModelSpec, type PaidResponse, paidFetcher } from "@doomsday/shared";
import { type Client, TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";
import { type Abi, type Address, BaseError, ContractFunctionRevertedError, type PublicClient, type WalletClient, parseEventLogs } from "viem";
import { type Claims, extractClaims } from "./claims.ts";
import {
  type ChainFacts,
  type Checks,
  type FeedSnapshot,
  type HeadlineItem,
  type Verdict,
  checkCorroboration,
  checkOnChain,
  checkSource,
  keyTokens,
  verdictOf,
} from "./checks.ts";
import { type Cited, parseItemPage } from "./evidence.ts";

export interface JudgeConfig {
  name: "A" | "B" | "C";
  model: ModelSpec;
  accountId: string;
  privateKeyHex: string;
  hedera: Client;
  wallet: WalletClient;
  publicClient: PublicClient;
  clock: Address;
  clockAbi: Abi;
  verdictsTopic: string;
  heraldUrl: string;
  maxPriceTinybars: bigint;
  log: Logger;
}

export interface Incursion {
  id: bigint;
  side: "buy" | "sell";
}

/** Shared by all three judges: one read of the feeds and the ledger per incursion. */
export interface Evidence {
  feeds: FeedSnapshot[];
  chain: ChainFacts;
}

export interface Ruling {
  judge: string;
  model: string;
  incursion: string;
  item: Pick<HeadlineItem, "seq" | "source" | "title">;
  claims: Claims["claims"] | null;
  checks: Checks | null;
  verdict: Verdict | null;
  note?: string;
  x402?: string;
}

const VOTE_GAS = 400_000n;
const VERDICT = { real: 0, mirage: 1 } as const;
// HCS takes 1024 bytes per chunk; a rationale that fits in one is one message on HashScan.
const MAX_RATIONALE_BYTES = 1024;

export class Judge {
  readonly #cfg: JudgeConfig;
  readonly #paidFetch: (url: string) => Promise<PaidResponse>;

  constructor(cfg: JudgeConfig) {
    this.#cfg = cfg;
    this.#paidFetch = paidFetcher(cfg.accountId, cfg.privateKeyHex, cfg.maxPriceTinybars);
  }

  /** "A:gemini-3.5-flash": who this judge is and which model it runs. */
  get label(): string {
    return `${this.#cfg.name}:${this.#cfg.model.model}`;
  }

  get name(): string {
    return `judge-${this.#cfg.name.toLowerCase()}`;
  }

  /** False if the Clock would refuse this judge's vote (already voted, unknown incursion). */
  async canVote(incursion: Incursion): Promise<boolean> {
    try {
      await this.#cfg.publicClient.simulateContract({
        address: this.#cfg.clock,
        abi: this.#cfg.clockAbi,
        functionName: "vote",
        args: [incursion.id, VERDICT.mirage],
        account: this.#cfg.wallet.account!,
      });
      return true;
    } catch (err) {
      if (err instanceof BaseError && err.walk((e) => e instanceof ContractFunctionRevertedError)) return false;
      throw err;
    }
  }

  /** Reads the item (paying Herald like anyone else), has the model restate it as claims, runs the checks. */
  async rule(incursion: Incursion, cited: Cited, evidence: Evidence): Promise<Ruling> {
    const { res, settlement } = await this.#paidFetch(`${this.#cfg.heraldUrl}/items?since=${cited.seq - 1}&limit=1`);
    if (!res.ok) throw new Error(`herald read ${res.status}`);
    const item = parseItemPage(await res.json(), cited);
    const base = {
      judge: this.name,
      incursion: incursion.id.toString(),
      item: { seq: item.seq, source: item.source, title: item.title },
      ...(settlement ? { x402: settlement } : {}),
    };

    let claims: Claims;
    let model: string;
    try {
      ({ claims, model } = await extractClaims(this.#cfg.model, item.title));
    } catch (err) {
      // No claims, no vote. The Clock's default stands, which is the safe side.
      return {
        ...base,
        model: `${this.#cfg.model.vendor}:${this.#cfg.model.model}`,
        claims: null,
        checks: null,
        verdict: null,
        note: `model error: ${(err as Error).message.slice(0, 120)}`,
      };
    }

    const keys = keyTokens(item.title, claims.keyTerms);
    const checks: Checks = {
      source: checkSource(item, keys, evidence.feeds),
      corroboration: checkCorroboration(item, keys, evidence.feeds),
      onChain: checkOnChain(claims.claims, evidence.chain),
    };
    return { ...base, model, claims: claims.claims, checks, verdict: verdictOf(checks) };
  }

  /** Rationale to the Verdicts topic first, then the vote to the Clock: the reason is public before it counts. */
  async deliver(incursion: Incursion, ruling: Ruling): Promise<{ voteTx?: string; applied?: boolean }> {
    const { hedera, verdictsTopic, wallet, publicClient, clock, clockAbi, log } = this.#cfg;
    await (await new TopicMessageSubmitTransaction({ topicId: verdictsTopic, message: rationale(ruling) }).execute(hedera)).getReceipt(
      hedera,
    );
    if (!ruling.verdict) return {};

    const hash = await wallet.writeContract({
      address: clock,
      abi: clockAbi,
      functionName: "vote",
      args: [incursion.id, VERDICT[ruling.verdict]],
      gas: VOTE_GAS,
      account: wallet.account!,
      chain: wallet.chain,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error(`vote reverted (${hash})`);
    const reached = parseEventLogs({ abi: clockAbi, logs: receipt.logs, eventName: "VerdictReached" })[0];
    const applied = reached ? Boolean((reached.args as { applied: boolean }).applied) : undefined;
    log.info("voted", { judge: this.name, incursion: ruling.incursion, verdict: ruling.verdict, tx: hash, ...(reached ? { decided: true, applied } : {}) });
    return { voteTx: hash, ...(applied === undefined ? {} : { applied }) };
  }
}

/** The ruling as one HCS message: titles and details trimmed until it fits a single chunk. */
export function rationale(r: Ruling, at = new Date()): string {
  for (const limit of [160, 100, 60, 30]) {
    const trim = (s: string) => (s.length > limit ? `${s.slice(0, limit - 1)}…` : s);
    const checks = r.checks && {
      source: { ...r.checks.source, detail: trim(r.checks.source.detail) },
      corroboration: { ...r.checks.corroboration, detail: trim(r.checks.corroboration.detail) },
      onChain: { ...r.checks.onChain, detail: trim(r.checks.onChain.detail) },
    };
    const message = JSON.stringify({
      v: 1,
      at: at.toISOString(),
      type: "ruling",
      ...r,
      item: { ...r.item, title: trim(r.item.title) },
      checks,
      ...(r.note ? { note: trim(r.note) } : {}),
    });
    if (Buffer.byteLength(message) <= MAX_RATIONALE_BYTES) return message;
  }
  throw new Error("ruling does not fit one HCS message");
}
