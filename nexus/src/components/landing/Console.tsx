"use client";

import { AGENTS } from "@/lib/agents";
import type { Hearing } from "@/lib/council";
import type { Frame } from "@/lib/frame";
import { HASHSCAN, type Trade, deployment } from "@/lib/hedera";
import { SIGNAL, type State } from "@/lib/states";
import { MEANING, type Status, clockTime, countdown, short, statusOf } from "@/lib/words";
import { Ledger } from "./Ledger";
import { Proof, REPO, txUrl } from "./links";

export const DRILLS = [
  { id: "decoy", label: "Fake headline", when: "4 Dec 2026 · 17:11 UTC" },
  { id: "drop", label: "Real crash", when: "5 Dec 2026 · 05:26 UTC" },
  { id: "hbar2024", label: "HBAR 2024", when: "23 Apr 2024 · the real price path" },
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

const COLOR: Record<State, string> = {
  Dawn: "text-emerald-hi glow",
  Dusk: "text-amber [text-shadow:0_0_40px_rgba(245,158,11,0.5)]",
  Eclipse: "text-crimson glow-crimson",
  Midnight: "text-crimson glow-crimson",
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

/** The real Clock, now: what the story showed, read live from Hedera testnet (or a saved run, replayed). */
export function Console({ frame, hearing, replay, canReplay, stale, gaveUp, onPlay, onLive }: Props) {
  const sell = frame?.herd.sell;
  const share = sell?.shareBps === undefined ? undefined : sell.shareBps / 100;
  const line = frame ? frame.rules.herdShareBps / 100 : 50;
  const trades = (frame?.records ?? []).filter((r): r is Trade => r.type === "trade").slice(0, 4);

  return (
    <section id="live" data-shot className="relative min-h-screen px-[6vw] pt-28 pb-16">
      <div className="max-w-[560px]">
        <p className="over-scene flex items-center gap-3 font-mono text-xs tracking-[0.28em] text-emerald-hi">
          <span className={`size-2 animate-beacon rounded-full ${replay ? "bg-amber" : "bg-emerald-hi"}`} />
          {replay ? `REPLAY · ${DRILLS.find((d) => d.id === replay.id)?.label.toUpperCase()}` : "07 · LIVE FROM HEDERA TESTNET"}
        </p>

        <div className="smoke mt-5 p-7">
          {frame ? (
            <>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-mute">THE CLOCK IS AT</p>
                  <p className={`stamp mt-1 text-[clamp(56px,6vw,92px)] leading-[0.85] ${COLOR[frame.state]}`}>{frame.state.toUpperCase()}</p>
                  <p className="mt-2 font-serif text-lg text-frost/90 italic">{MEANING[frame.state]}</p>
                </div>
                <div className="text-right font-mono text-xs text-mute">
                  <p className="text-ink">{SIGNAL[frame.state]}</p>
                  {frame.state !== "Dawn" && frame.relaxesAt > frame.nowS && (
                    <p className="mt-1">
                      eases in <span className="num text-ink">{countdown(frame.relaxesAt, frame.nowS)}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-7">
                <div className="flex justify-between font-mono text-xs text-mute">
                  <span>
                    HERD · <span className="text-ink">{sell?.agents ?? 0}</span> of 5 selling
                  </span>
                  <span className="num text-ink">{share === undefined ? "—" : `${share.toFixed(1)}%`}</span>
                </div>
                <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/6">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald to-amber transition-[width] duration-700"
                    style={{ width: `${Math.min(100, share ?? 0)}%` }}
                  />
                  <div className="absolute inset-y-0 w-px bg-crimson shadow-[0_0_8px_#EF4444]" style={{ left: `${line}%` }} title={`trips at ${line}%`} />
                </div>
              </div>

              <ul className="mt-6 divide-y divide-white/6">
                {frame.agents.map((a) => {
                  const status = a.trade ? statusOf(a.trade, a.trade.txHash ? frame.settledIn[a.trade.txHash.toLowerCase()] : undefined) : undefined;
                  return (
                    <li key={a.key} className="flex items-center justify-between gap-3 py-2 font-mono text-xs">
                      <span className="flex items-center gap-2.5">
                        <span className={`size-1.5 rounded-full ${a.heading === "sell" ? "bg-amber shadow-[0_0_8px_#F59E0B]" : a.heading === "buy" ? "bg-emerald-hi shadow-[0_0_8px_#34D399]" : "bg-metal/50"}`} />
                        <span className="text-ink">{a.persona.toUpperCase()}</span>
                        <span className="text-mute">{a.vendor?.family ?? ""}</span>
                      </span>
                      <span className={status ? TONE[status.tone] : "text-mute"} title={status?.onChain}>
                        {status && a.trade ? `${status.label} · ${clockTime(a.trade.at).slice(0, 5)}` : a.heading === "idle" ? "watching" : a.heading}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {hearing && (
                <div className={`mt-5 rounded-2xl border px-4 py-3 font-mono text-xs ${VERDICT[hearing.verdict.tone]}`}>
                  {hearing.incursion !== undefined && <p className="mb-1 text-[11px] tracking-[0.2em] text-mute">LAST COUNCIL RULING · INCURSION {hearing.incursion}</p>}
                  <p className="font-semibold tracking-wide">{hearing.verdict.title}</p>
                  <p className="mt-1 text-mute">{hearing.verdict.detail}</p>
                </div>
              )}

              {trades.length > 0 && (
                <ul className="mt-5 space-y-1.5 font-mono text-[12px] text-mute">
                  {trades.map((t) => {
                    const who = AGENTS.find((a) => a.key === t.agent.toLowerCase());
                    return (
                      <li key={`${t.agent}-${t.at}-${t.attempt ?? 0}`} className="flex justify-between gap-3">
                        <span>
                          {clockTime(t.at)} · {who?.persona ?? t.agent} {t.side}
                        </span>
                        {t.txHash ? (
                          <a className="text-metal underline decoration-white/15 underline-offset-4 hover:text-emerald-hi" href={txUrl(t.txHash)} target="_blank" rel="noreferrer">
                            {short(t.txHash)} ↗
                          </a>
                        ) : (
                          <span>no tx</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : (
            <p className="font-mono text-sm text-mute" role="status">
              {gaveUp ? "Hedera's mirror node hasn't answered yet. This page keeps asking every 4 s." : "Reading the Clock from Hedera testnet…"}
            </p>
          )}
          {stale && frame && <p className="mt-4 font-mono text-[12px] text-amber">The last read failed; showing the one before it.</p>}
        </div>

        <div className="mt-6">
          <p className="over-scene font-mono text-xs tracking-[0.2em] text-mute">REPLAY A RECORDED DRILL</p>
          <div className="mt-3 flex flex-wrap gap-2.5" role="group" aria-label="Drill replays">
            {DRILLS.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={!canReplay}
                onClick={() => onPlay(d.id)}
                title={d.when}
                className={`pill ${replay?.id === d.id ? "pill-amber" : "pill-quiet"} disabled:opacity-40`}
              >
                {d.label}
              </button>
            ))}
            {replay && (
              <button type="button" onClick={onLive} className="pill">
                <span className="size-2 rounded-full bg-emerald-hi shadow-[0_0_10px_#34D399]" />
                Back to live
              </button>
            )}
          </div>
          {replay && (
            <div className="mt-4">
              <div className="h-1 overflow-hidden rounded-full bg-white/6">
                <div className="h-full rounded-full bg-amber shadow-[0_0_10px_#F59E0B]" style={{ width: `${replay.progress * 100}%` }} />
              </div>
              <p className="over-scene mt-2 font-mono text-[12px] text-mute">
                {replay.ended ? "Run complete." : replay.skipping ? "Skipping a quiet stretch…" : "Playing the run as recorded."}{" "}
                <a className="underline decoration-white/15 underline-offset-4 hover:text-ink" href={`${REPO}/drills/runs/${replay.file}`} target="_blank" rel="noreferrer">
                  run file ↗
                </a>
              </p>
            </div>
          )}
        </div>

        <Ledger />
      </div>

      <footer className="mt-20 flex flex-wrap items-center gap-2">
        <Proof href={`${HASHSCAN}/contract/${deployment.clock}`}>Clock contract</Proof>
        <Proof href={`${HASHSCAN}/topic/${deployment.topics.chronicle}`}>Chronicle topic</Proof>
        <Proof href={`${HASHSCAN}/topic/${deployment.topics.verdicts}`}>Verdicts topic</Proof>
        <Proof href="https://github.com/Nixon-CSE/doomsday">Source</Proof>
        <p className="over-scene w-full pt-3 font-mono text-[12px] text-mute">
          Read in your browser from Hedera testnet&apos;s public mirror node. Nothing here is simulated, and nothing can trade from this page.
        </p>
      </footer>
    </section>
  );
}
