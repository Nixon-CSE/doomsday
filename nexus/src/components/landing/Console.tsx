"use client";

import type { ReactNode } from "react";
import { AGENTS } from "@/lib/agents";
import type { Hearing } from "@/lib/council";
import type { Frame } from "@/lib/frame";
import { HASHSCAN, type Trade, deployment } from "@/lib/hedera";
import { ago } from "@/lib/ledger";
import { STATES, type State } from "@/lib/states";
import { MEANING, type Status, clockTime, countdown, short, statusOf } from "@/lib/words";
import { Ledger } from "./Ledger";
import { REPO, txUrl } from "./links";

export const DRILLS = [
  { id: "decoy", label: "Fake headline", when: "4 Dec 2026 · 17:11 UTC", what: "a fake headline trips the herd; the judges rule it fake" },
  { id: "drop", label: "Real crash", when: "5 Dec 2026 · 05:26 UTC", what: "a real 35% crash with no news; exits are paced" },
  { id: "hbar2024", label: "HBAR 2024", when: "23 Apr 2024 · the real price path", what: "the BlackRock misread replayed; no herd, so no halt" },
] as const;
export type DrillId = (typeof DRILLS)[number]["id"];

export interface ReplayInfo {
  id: DrillId;
  file: string;
  progress: number;
  skipping: boolean;
  ended: boolean;
}

interface Props {
  frame?: Frame;
  hearing?: Hearing;
  replay?: ReplayInfo;
  canReplay: boolean;
  stale: boolean;
  gaveUp: boolean;
  onPlay: (id: DrillId) => void;
  onLive: () => void;
}

const STATE_TEXT: Record<State, string> = {
  Dawn: "text-emerald-hi glow",
  Dusk: "text-amber [text-shadow:0_0_40px_rgba(245,158,11,0.5)]",
  Eclipse: "text-crimson glow-crimson",
  Midnight: "text-crimson glow-crimson",
};
const STATE_BAR: Record<State, string> = {
  Dawn: "bg-emerald-hi shadow-[0_0_10px_#34d399]",
  Dusk: "bg-amber shadow-[0_0_10px_#f59e0b]",
  Eclipse: "bg-crimson shadow-[0_0_10px_#ef4444]",
  Midnight: "bg-crimson shadow-[0_0_12px_#ef4444]",
};

const TONE: Record<Status["tone"], string> = {
  ok: "text-emerald-hi",
  paced: "text-emerald-hi",
  refused: "text-crimson",
  muted: "text-mute",
};

const VERDICT: Record<Hearing["verdict"]["tone"], string> = {
  decoy: "border-crimson/60 text-crimson",
  real: "border-emerald/60 text-emerald-hi",
  open: "border-amber/60 text-amber",
  idle: "border-white/10 text-mute",
};
const VOTE: Record<Hearing["seats"][number]["vote"], string> = {
  DECOY: "text-crimson",
  REAL: "text-emerald-hi",
  ABSTAIN: "text-amber",
  STANDBY: "text-mute",
};
const VOTE_WORD: Record<Hearing["seats"][number]["vote"], string> = { DECOY: "FAKE", REAL: "REAL", ABSTAIN: "NO VOTE", STANDBY: "—" };

const topic = (id: string) => `${HASHSCAN}/topic/${id}`;
const CLOCK_URL = `${HASHSCAN}/contract/${deployment.clock}`;

/** A link to where a figure can be checked, in the same small style everywhere on the page. */
function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group/src inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-mute uppercase transition-colors hover:text-emerald-hi">
      <span className="underline decoration-white/15 underline-offset-4 group-hover/src:decoration-emerald/60">{children}</span>
      <span className="transition-transform duration-300 group-hover/src:translate-x-0.5 group-hover/src:-translate-y-0.5">↗</span>
    </a>
  );
}

/** One numbered card: what it is in plain words, the reading, and where the reading comes from. */
function Card({ n, title, hint, source, children }: { n: string; title: string; hint: string; source: ReactNode; children: ReactNode }) {
  return (
    <section className="smoke relative p-6">
      <header className="flex items-baseline justify-between gap-4">
        <h3 className="flex items-baseline gap-3 font-mono text-[11px] tracking-[0.22em] text-ink uppercase">
          <span className="text-emerald-hi">{n}</span>
          {title}
        </h3>
        {source}
      </header>
      <p className="mt-1.5 text-[13px] leading-snug text-mute">{hint}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** The live system, read from Hedera testnet each 4 s (or a saved run, replayed), as four cards a judge can check. */
export function Console({ frame, hearing, replay, canReplay, stale, gaveUp, onPlay, onLive }: Props) {
  const playing = replay ? DRILLS.find((d) => d.id === replay.id) : undefined;

  return (
    <section id="live" data-shot className="relative min-h-screen px-[6vw] pt-28 pb-16">
      <div className="max-w-[600px] space-y-4">
        <div className="over-scene">
          <p className={`flex items-center gap-3 font-mono text-xs tracking-[0.28em] ${replay ? "text-amber" : "text-emerald-hi"}`}>
            <span className={`size-1.5 rotate-45 animate-beacon ${replay ? "bg-amber" : "bg-emerald-hi"}`} />
            {replay ? `REPLAY · ${playing?.label.toUpperCase()} · NOT LIVE` : "LIVE FROM HEDERA TESTNET"}
          </p>
          <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-steel">
            {replay
              ? `A saved run from ${playing?.when}, played back from its run file. Every transaction in it is on HashScan.`
              : "Five AI agents trade through on-chain vaults. When they stampede, the Clock contract halts every trade, and three AI judges rule on the headline. Everything below is read from Hedera's public mirror node every 4 s."}
          </p>
        </div>

        {frame ? (
          <>
            <ClockCard frame={frame} />
            <HerdCard frame={frame} />
            <AgentsCard frame={frame} />
            {hearing && <JudgesCard frame={frame} hearing={hearing} />}
          </>
        ) : (
          <p className="smoke p-6 font-mono text-sm text-mute" role="status">
            {gaveUp ? "Hedera's mirror node hasn't answered yet. This page keeps asking every 4 s." : "Reading the Clock from Hedera testnet…"}
          </p>
        )}
        {stale && frame && <p className="over-scene font-mono text-[12px] text-amber">The last read failed; showing the one before it.</p>}

        <div className="pt-6">
          <p className="over-scene font-mono text-xs tracking-[0.2em] text-ink">REPLAY A RECORDED DRILL</p>
          <p className="over-scene mt-1.5 text-[13px] text-mute">Saved runs of the real system, replayed at speed. Not live.</p>
          <div className="mt-5 flex flex-wrap gap-4" role="group" aria-label="Drill replays">
            {DRILLS.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={!canReplay}
                onClick={() => onPlay(d.id)}
                title={`${d.when}: ${d.what}`}
                className={`pill py-3! text-[11px]! ${replay?.id === d.id ? "pill-amber" : "pill-quiet"} disabled:opacity-40`}
              >
                {d.label}
              </button>
            ))}
            {replay && (
              <button type="button" onClick={onLive} className="pill py-3! text-[11px]!">
                <span className="size-1.5 rotate-45 bg-emerald-hi shadow-[0_0_10px_#34D399]" />
                Back to live
              </button>
            )}
          </div>
          {replay && (
            <div className="mt-4">
              <div className="h-px bg-white/10">
                <div className="h-full bg-amber shadow-[0_0_10px_#F59E0B]" style={{ width: `${replay.progress * 100}%` }} />
              </div>
              <p className="over-scene mt-2 flex flex-wrap items-center gap-x-4 font-mono text-[12px] text-mute">
                {replay.ended ? "Run complete." : replay.skipping ? "Skipping a quiet stretch…" : `Playing: ${playing?.what}.`}
                <Source href={`${REPO}/drills/runs/${replay.file}`}>run file</Source>
              </p>
            </div>
          )}
        </div>

        <Ledger />
      </div>

      <p className="over-scene mt-16 max-w-[600px] font-mono text-[12px] leading-relaxed text-mute">
        Read in your browser from Hedera testnet&apos;s public mirror node. Nothing here is simulated, and nothing can trade from this page.{" "}
        <a className="underline decoration-white/15 underline-offset-4 hover:text-ink" href="https://github.com/Nixon-CSE/doomsday" target="_blank" rel="noreferrer">
          Source ↗
        </a>
      </p>
    </section>
  );
}

/** 01: the Clock's state, where it sits on the four-step scale, and when it next steps down. */
function ClockCard({ frame }: { frame: Frame }) {
  const at = STATES.indexOf(frame.state);
  const easing = frame.state !== "Dawn" && frame.relaxesAt > frame.nowS;
  return (
    <Card n="01" title="The Clock" hint="The contract every trade must pass. It has four states; the higher it is, the less can trade." source={<Source href={CLOCK_URL}>contract</Source>}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className={`stamp text-[clamp(52px,5.4vw,84px)] leading-[0.85] ${STATE_TEXT[frame.state]}`}>{frame.state.toUpperCase()}</p>
          <p className="mt-2 font-serif text-lg text-frost/90 italic">{MEANING[frame.state]}</p>
        </div>
        {easing && (
          <p className="text-right font-mono text-xs text-mute">
            steps down in
            <span className="num mt-1 block text-xl text-ink">{countdown(frame.relaxesAt, frame.nowS)}</span>
          </p>
        )}
      </div>
      <ol className="mt-6 grid grid-cols-4 gap-1.5">
        {STATES.map((s, i) => (
          <li key={s} title={MEANING[s]}>
            <span className={`block h-1 transition-colors duration-700 ${i === at ? STATE_BAR[s] : i < at ? "bg-white/25" : "bg-white/8"}`} />
            <span className={`mt-2 block font-mono text-[10px] tracking-[0.16em] uppercase ${i === at ? "text-ink" : "text-mute"}`}>{s}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** One side of the Incursion Meter against the two lines the Clock trips on. */
function Meter({ side, agents, shareBps, frame }: { side: string; agents: number; shareBps: number | undefined; frame: Frame }) {
  const { herdMin, herdShareBps } = frame.rules;
  const share = shareBps === undefined ? undefined : shareBps / 100;
  const tripped = agents >= herdMin && (shareBps ?? 0) >= herdShareBps;
  return (
    <div>
      <div className="flex items-baseline justify-between font-mono text-xs">
        <span className="text-mute">
          {side} · <span className="text-ink">{agents}</span> of {AGENTS.length} agents
        </span>
        <span className={`num ${tripped ? "text-crimson" : "text-ink"}`}>{share === undefined ? "—" : `${share.toFixed(1)}% of the money`}</span>
      </div>
      <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-3">
        <div className="flex gap-1" title={`trips at ${herdMin} or more agents`}>
          {AGENTS.map((a, i) => (
            <span key={a.key} className={`h-2 w-3 ${i < agents ? (tripped ? "bg-crimson" : "bg-amber") : i < herdMin ? "border border-white/25" : "border border-white/10"}`} />
          ))}
        </div>
        <div className="relative h-2 bg-white/6" title={`trips at ${herdShareBps / 100}% of the money`}>
          <div className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${tripped ? "bg-crimson" : "bg-gradient-to-r from-emerald to-amber"}`} style={{ width: `${Math.min(100, share ?? 0)}%` }} />
          <div className="absolute -inset-y-1 w-px bg-crimson shadow-[0_0_8px_#EF4444]" style={{ left: `${herdShareBps / 100}%` }} />
        </div>
      </div>
    </div>
  );
}

/** 02: the Incursion Meter, both ways, computed from the vaults' last trades exactly as the Clock does. */
function HerdCard({ frame }: { frame: Frame }) {
  const { herdMin, herdShareBps, herdWindow } = frame.rules;
  return (
    <Card
      n="02"
      title="Herd meter"
      hint={`Midnight strikes when ${herdMin} or more agents, holding ${herdShareBps / 100}% or more of the money, trade the same way within ${herdWindow} s. The red line is that limit.`}
      source={<Source href={CLOCK_URL}>vaults</Source>}
    >
      <div className="space-y-4">
        <Meter side="Selling" agents={frame.herd.sell.agents} shareBps={frame.herd.sell.shareBps} frame={frame} />
        <Meter side="Buying" agents={frame.herd.buy.agents} shareBps={frame.herd.buy.shareBps} frame={frame} />
      </div>
    </Card>
  );
}

const SIDE: Record<string, string> = { sell: "text-amber", buy: "text-emerald-hi" };

/** 03: each agent's newest trade from the Chronicle topic: what it tried, what the chain did, and the transaction. */
function AgentsCard({ frame }: { frame: Frame }) {
  return (
    <Card
      n="03"
      title="The five agents"
      hint="Each agent's newest trade, as it wrote it to Hedera. Refused means the Clock blocked it; not filled means the pool's price limit did."
      source={<Source href={topic(deployment.topics.chronicle)}>agents topic</Source>}
    >
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 border-b border-white/8 pb-2 font-mono text-[10px] tracking-[0.16em] text-mute uppercase">
        <span>Agent · model</span>
        <span>Newest trade</span>
        <span className="w-[88px] text-right">Proof</span>
      </div>
      <ul className="divide-y divide-white/6">
        {frame.agents.map((a) => {
          const t = a.trade;
          const status = t ? statusOf(t, t.txHash ? frame.settledIn[t.txHash.toLowerCase()] : undefined) : undefined;
          return (
            <li key={a.key} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 py-2.5 font-mono text-xs">
              <span className="min-w-0 truncate">
                <span className="text-ink">{a.persona.toUpperCase()}</span> <span className="text-mute">{a.vendor?.family ?? ""}</span>
              </span>
              <span className="text-right" title={status ? `${status.reason} · ${status.onChain}` : undefined}>
                {t && status ? (
                  <>
                    <span className={SIDE[t.side]}>{t.side}</span> <span className={TONE[status.tone]}>{status.label.toLowerCase()}</span>
                    <span className="block text-[10px] text-mute">{ago(t.at, frame.nowS)}</span>
                  </>
                ) : (
                  <span className="text-mute">no trade yet</span>
                )}
              </span>
              <span className="w-[88px] text-right">
                {t?.txHash ? (
                  <a className="text-metal underline decoration-white/15 underline-offset-4 transition-colors hover:text-emerald-hi" href={txUrl(t.txHash)} target="_blank" rel="noreferrer">
                    {short(t.txHash, 4, 4)} ↗
                  </a>
                ) : (
                  <span className="text-mute" title={t ? "this attempt never reached the chain" : undefined}>
                    {t ? "not sent" : "—"}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <Recent frame={frame} />
    </Card>
  );
}

/** The last few trades across all agents, so a burst is visible as one. */
function Recent({ frame }: { frame: Frame }) {
  const trades = frame.records.filter((r): r is Trade => r.type === "trade").slice(0, 4);
  if (trades.length === 0) return null;
  return (
    <details className="group mt-4 border-t border-white/6 pt-3">
      <summary className="flex cursor-pointer list-none items-center justify-between font-mono text-[10px] tracking-[0.16em] text-mute uppercase transition-colors hover:text-ink">
        Latest {trades.length} trades, all agents
        <span className="transition-transform duration-300 group-open:rotate-45">+</span>
      </summary>
      <ul className="mt-3 space-y-1.5 font-mono text-[12px] text-mute">
        {trades.map((t) => {
          const who = AGENTS.find((a) => a.key === t.agent.toLowerCase());
          return (
            <li key={`${t.agent}-${t.at}-${t.attempt ?? 0}`} className="flex justify-between gap-3">
              <span>
                {clockTime(t.at)} UTC · {who?.persona ?? t.agent} {t.side} · {statusOf(t).label.toLowerCase()}
              </span>
              {t.txHash ? (
                <a className="text-metal underline decoration-white/15 underline-offset-4 hover:text-emerald-hi" href={txUrl(t.txHash)} target="_blank" rel="noreferrer">
                  {short(t.txHash)} ↗
                </a>
              ) : (
                <span>not sent</span>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** 04: the newest hearing: the headline, each judge's vote and model, and what the Clock did with the votes. */
function JudgesCard({ frame, hearing }: { frame: Frame; hearing: Hearing }) {
  const heard = frame.rulings.filter((r) => Number(r.incursion) === hearing.incursion);
  const newest = heard.reduce<number | undefined>((t, r) => (t === undefined || r.at > t ? r.at : t), undefined);
  return (
    <Card
      n="04"
      title="The judges"
      hint="When the herd trips the Clock, three AI judges on three model families check the headline. Two votes of FAKE hold the halt; no vote can lift one."
      source={<Source href={topic(deployment.topics.verdicts)}>judges topic</Source>}
    >
      {hearing.headline && (
        <p className="font-serif text-[17px] leading-snug text-frost/90">
          &ldquo;{hearing.headline.title}&rdquo;
          <span className="mt-1 block font-mono text-[10px] tracking-[0.14em] text-mute uppercase">
            Incursion {hearing.incursion}
            {newest !== undefined && ` · ruled ${ago(newest, frame.nowS)}`}
          </span>
        </p>
      )}
      <ul className="mt-4 grid grid-cols-3 gap-px border border-white/8 bg-white/8">
        {hearing.seats.map((s) => (
          <li key={s.judge} className="bg-[#0c0f10] px-3 py-3 font-mono text-[11px]">
            <span className="block text-[10px] tracking-[0.16em] text-mute uppercase">Judge {s.judge.slice(-1).toUpperCase()}</span>
            <span className={`mt-1 block text-[13px] font-semibold ${VOTE[s.vote]}`}>{VOTE_WORD[s.vote]}</span>
            <span className="mt-0.5 block truncate text-mute">{s.vendor?.family ?? "waiting"}</span>
          </li>
        ))}
      </ul>
      <div className={`mt-4 border-l-2 py-1 pl-4 font-mono text-xs ${VERDICT[hearing.verdict.tone]}`}>
        <p className="font-semibold tracking-wide">{hearing.verdict.title}</p>
        <p className="mt-1 text-mute">{hearing.verdict.detail}</p>
      </div>
    </Card>
  );
}
