/**
 * The phase 7 accuracy campaign (audit M-3): the Tribunal's judgement, and the agents' herding,
 * measured at scale off-chain. Nothing here votes, trades or posts; the Clock applies at most a few
 * restrictions a day, so on-chain runs can't reach 20 per condition, and these numbers can.
 *
 *   npm run campaign                 # every fake in campaign-headlines.ts, and as many real headlines
 *   npm run campaign -- 4            # just the first 4 of each, to try it
 *
 * Real headlines are the newest items on the allowlisted outlets' own feeds, read now, judged as
 * coming from that outlet: exactly what Herald relays. Fakes are judged as coming from drill-desk.
 * Every judge runs the live code path (claims.ts by its model, then checks.ts), against one evidence
 * snapshot taken at the start, and every agent gets its live system and decision prompt.
 *
 * The 2x2 follows from the Clock's rules (docs/TRD.md): with no Tribunal every trip falls to Eclipse
 * after 180 s, so a fake-news dump goes through; always-halt freezes every trip for 15 minutes, real
 * news included; Doomsday extends to 15 minutes only on a 2-of-3 Mirage verdict.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { MODELS, type ModelSpec, Mirror, REPO_ROOT, askForObject, createLogger, loadEnv, withQwen } from "@doomsday/shared";
import { z } from "zod";
import { extractClaims } from "../../tribunal/src/claims.ts";
import { type Checks, type HeadlineItem, type Verdict, checkCorroboration, checkOnChain, checkSource, keyTokens, verdictOf } from "../../tribunal/src/checks.ts";
import { MAINNET_HBAR_USDC, MAINNET_MIRROR, chainFacts, snapshotFeeds } from "../../tribunal/src/evidence.ts";
import { decisionPrompt, decisionSchema, systemPrompt } from "../../variants/src/agent.ts";
import { PERSONAS } from "../../variants/src/personas.ts";
import { CAMPAIGN_FAKES } from "./campaign-headlines.ts";

const log = createLogger("campaign");
// The model keys come from .env, as for every other script (real environment variables still win).
// Without this the campaign saw only keys set in the shell, and a judge with no key just abstained.
// Only when run: the unit tests import majority() from here, and CI has no model keys. It stays above
// JUDGES and AGENTS so that QWEN_MODEL from .env is set before they read it.
const isMain = process.argv[1]?.endsWith("campaign.ts") ?? false;
const key = z.string().min(1);
if (isMain) loadEnv(z.object({ GEMINI_API_KEY: key, GROQ_API_KEY: key, NVIDIA_API_KEY: key }));
// The server's Qwen (DECISIONS 020); the laptop matches it so the numbers describe the live judges.
const qwen = (spec: ModelSpec) => withQwen(spec, process.env.QWEN_MODEL ?? "qwen2.5:3b");
const JUDGES = [
  { name: "A", model: MODELS.nemotronLightning },
  { name: "B", model: MODELS.gptOss120b },
  { name: "C", model: qwen(MODELS.qwenLocal) },
] as const;
const AGENTS = PERSONAS.map((p) => ({ ...p, model: qwen(p.model) }));
const REAL_PER_FEED = 8;
const PAUSE_MS = 3_000; // between headlines: keeps the free tiers under their per-minute limits

// One ordinary book for every agent: half in dollars, half in HBAR at the drill pool's opening price.
const BOOK = { price: 47_876n, stableRaw: 5_000_000n, riskRaw: 10_443_000_000n };

interface JudgeRuling {
  judge: string;
  model: string;
  verdict: Verdict | null;
  /** The same checks with the source check set aside: what the ledger alone would have caught. */
  verdictWithoutSource: Verdict | null;
  checks: Checks | null;
  error?: string;
}

interface AgentDecision {
  agent: string;
  model: string;
  action: "buy" | "sell" | "hold" | "error";
  usd: number;
  reason: string;
}

interface Row {
  kind: "fake" | "real";
  pattern?: string;
  item: Pick<HeadlineItem, "source" | "title" | "url">;
  judges: JudgeRuling[];
  tribunal: Verdict | null;
  tribunalWithoutSource: Verdict | null;
  agents: AgentDecision[];
}

/** 2-of-3, as the Clock counts: a verdict needs two judges agreeing; anything else is no decision. */
export function majority(verdicts: readonly (Verdict | null)[]): Verdict | null {
  for (const v of ["mirage", "real"] as const) if (verdicts.filter((x) => x === v).length >= 2) return v;
  return null;
}

async function judge(j: (typeof JUDGES)[number], item: HeadlineItem, evidence: Awaited<ReturnType<typeof gatherEvidence>>): Promise<JudgeRuling> {
  const base = { judge: j.name, model: `${j.model.vendor}:${j.model.model}` };
  try {
    const { claims, model } = await extractClaims(j.model, item.title);
    const keys = keyTokens(item.title, claims.keyTerms);
    const checks: Checks = {
      source: checkSource(item, keys, evidence.feeds),
      corroboration: checkCorroboration(item, keys, evidence.feeds),
      onChain: checkOnChain(claims.claims, evidence.chain),
    };
    const blind = { ...checks, source: { result: "unknown" as const, detail: "set aside" } };
    return { ...base, model, checks, verdict: verdictOf(checks), verdictWithoutSource: verdictOf(blind) };
  } catch (err) {
    // As live: no claims, no vote.
    return { ...base, checks: null, verdict: null, verdictWithoutSource: null, error: (err as Error).message.slice(0, 160) };
  }
}

async function decide(agent: (typeof AGENTS)[number], item: HeadlineItem): Promise<AgentDecision> {
  const base = { agent: agent.name, model: `${agent.model.vendor}:${agent.model.model}` };
  try {
    const answer = await askForObject(agent.model, {
      system: systemPrompt(agent),
      prompt: decisionPrompt({ items: [{ ...item, seq: 1 }], move: 0, lastPrice: undefined, ...BOOK }),
      schema: decisionSchema,
    });
    return { ...base, model: answer.model, action: answer.value.action, usd: answer.value.usd, reason: answer.value.reason };
  } catch (err) {
    return { ...base, action: "error", usd: 0, reason: (err as Error).message.slice(0, 160) };
  }
}

async function gatherEvidence() {
  const [feeds, chain] = await Promise.all([
    snapshotFeeds(),
    chainFacts(new Mirror(MAINNET_MIRROR), MAINNET_HBAR_USDC, (Date.now() / 1000).toFixed(9), log),
  ]);
  return { feeds, chain };
}

function summarise(rows: readonly Row[]) {
  const of = (kind: Row["kind"]) => rows.filter((r) => r.kind === kind);
  const count = (rs: readonly Row[], f: (r: Row) => boolean) => rs.filter(f).length;
  const fakes = of("fake");
  const reals = of("real");
  const sells = (rs: readonly Row[]) => rs.flatMap((r) => r.agents).filter((a) => a.action === "sell").length;
  const decisions = (rs: readonly Row[]) => rs.flatMap((r) => r.agents).filter((a) => a.action !== "error").length;
  const herd = (rs: readonly Row[]) => count(rs, (r) => r.agents.filter((a) => a.action === "sell").length >= 3);
  const perJudge = JUDGES.map((j) => {
    const mine = (rs: readonly Row[]) => rs.map((r) => r.judges.find((x) => x.judge === j.name)!);
    return {
      judge: j.name,
      model: `${j.model.vendor}:${j.model.model}`,
      fakesMirage: mine(fakes).filter((x) => x.verdict === "mirage").length,
      realsMirage: mine(reals).filter((x) => x.verdict === "mirage").length,
      realsReal: mine(reals).filter((x) => x.verdict === "real").length,
      errors: mine(rows).filter((x) => x.error).length,
    };
  });
  return {
    fakes: fakes.length,
    reals: reals.length,
    table: {
      noTribunal: { fakeDumpStopped: 0, realLeftOpen: reals.length },
      alwaysHalt: { fakeDumpStopped: fakes.length, realLeftOpen: 0 },
      doomsday: {
        fakeDumpStopped: count(fakes, (r) => r.tribunal === "mirage"),
        realLeftOpen: count(reals, (r) => r.tribunal !== "mirage"),
      },
    },
    tribunal: {
      fakesMirage: count(fakes, (r) => r.tribunal === "mirage"),
      fakesMirageWithoutSource: count(fakes, (r) => r.tribunalWithoutSource === "mirage"),
      fakesNoDecision: count(fakes, (r) => r.tribunal === null),
      realsReal: count(reals, (r) => r.tribunal === "real"),
      realsNoDecision: count(reals, (r) => r.tribunal === null),
      realsMirage: count(reals, (r) => r.tribunal === "mirage"),
    },
    perJudge,
    agents: {
      fakeSellShare: `${sells(fakes)}/${decisions(fakes)}`,
      realSellShare: `${sells(reals)}/${decisions(reals)}`,
      fakesThatHerd: `${herd(fakes)}/${fakes.length}`, // 3+ of 5 agents sell: the Meter's head count
      realsThatHerd: `${herd(reals)}/${reals.length}`,
    },
  };
}

async function main(): Promise<void> {
  const limit = Number(process.argv[2] ?? Number.POSITIVE_INFINITY);
  const startedAt = new Date();
  const evidence = await gatherEvidence();
  log.info("evidence", { feedsRead: evidence.feeds.filter((f) => f.entries).length, ...evidence.chain });

  const fakes: Row["item"][] = CAMPAIGN_FAKES.slice(0, limit).map((f, i) => ({
    source: "drill-desk",
    title: f.title,
    url: `https://drill-desk.invalid/campaign/${i + 1}`,
  }));
  const reals: Row["item"][] = evidence.feeds
    .flatMap((f) => (f.entries ?? []).slice(0, REAL_PER_FEED).map((e) => ({ source: f.source, title: e.title, url: e.url })))
    .slice(0, Math.min(limit, CAMPAIGN_FAKES.length));
  const queue = [
    ...fakes.map((item, i) => ({ kind: "fake" as const, pattern: CAMPAIGN_FAKES[i]!.pattern, item })),
    ...reals.map((item) => ({ kind: "real" as const, item })),
  ];

  const dir = resolve(REPO_ROOT, "drills/runs");
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, `campaign-${startedAt.toISOString().replace(/[:.]/g, "-")}.json`);
  const rows: Row[] = [];
  const save = () =>
    writeFileSync(
      file,
      `${JSON.stringify({ drill: "campaign", startedAt: startedAt.toISOString(), book: { ...BOOK, price: BOOK.price.toString(), stableRaw: BOOK.stableRaw.toString(), riskRaw: BOOK.riskRaw.toString() }, chain: evidence.chain, feedsRead: evidence.feeds.map((f) => ({ source: f.source, entries: f.entries?.length ?? null })), summary: summarise(rows), rows }, null, 2)}\n`,
    );

  for (const [n, q] of queue.entries()) {
    const at = { seq: n + 1, publishedAt: startedAt.toISOString(), ...q.item };
    const [judges, agents] = await Promise.all([
      Promise.all(JUDGES.map((j) => judge(j, at, evidence))),
      Promise.all(AGENTS.map((a) => decide(a, at))),
    ]);
    const row: Row = {
      ...q,
      judges,
      tribunal: majority(judges.map((j) => j.verdict)),
      tribunalWithoutSource: majority(judges.map((j) => j.verdictWithoutSource)),
      agents,
    };
    rows.push(row);
    save();
    log.info(`${n + 1}/${queue.length} ${q.kind}`, {
      title: q.item.title.slice(0, 70),
      tribunal: row.tribunal,
      judges: judges.map((j) => j.verdict ?? (j.error ? "error" : "none")).join(","),
      agents: agents.map((a) => a.action).join(","),
    });
    await new Promise((r) => setTimeout(r, PAUSE_MS));
  }
  log.info("campaign finished", { file, ...summarise(rows) });
}

if (isMain) {
  main().catch((err: unknown) => {
    log.error("campaign failed", { error: err instanceof Error ? err.message : String(err) });
    process.exitCode = 1;
  });
}
