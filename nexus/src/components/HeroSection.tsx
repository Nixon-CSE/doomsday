"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { type Frame, midnightTally } from "@/lib/frame";
import type { Trade } from "@/lib/hedera";
import { SIGNAL } from "@/lib/states";
import { DIAL_MINUTE, MEANING, countdown, pct, statusOf } from "@/lib/words";
import type { Beam } from "./DoomsdayClock3D";
import { Out, REPO, StatePill } from "./ui";

// three.js is the page's heaviest part: load it after the words, never on the server.
const DoomsdayClock3D = dynamic(() => import("./DoomsdayClock3D"), { ssr: false });

export const DRILLS = [
  { id: "decoy", label: "Run Decoy Drill", what: "Mirage drill · 4 Dec 2026 17:11 UTC · a fake exploit headline" },
  { id: "drop", label: "Run Real Drop", what: "Collapse drill · 5 Dec 2026 05:26 UTC · a real 35% crash" },
  { id: "hbar2024", label: "HBAR 2024 Replay", what: "23 Apr 2024 BlackRock misread · the real price path" },
] as const;
export type DrillId = (typeof DRILLS)[number]["id"];

export interface ReplayInfo {
  id: DrillId;
  file: string;
  /** Seconds into the run, by its own clock. */
  runT: number;
  progress: number;
  skipping: boolean;
  ended: boolean;
}

interface Props {
  frame?: Frame;
  replay?: ReplayInfo;
  canReplay: boolean;
  onPlay: (id: DrillId) => void;
  onReset: () => void;
  stale: boolean;
}

const TONE = { Dawn: "text-emerald-hi", Dusk: "text-amber", Eclipse: "text-crimson", Midnight: "text-crimson" } as const;

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const dial = (m: number) => (m >= 60 ? "12:00" : `11:${String(m).padStart(2, "0")}`);

function beamsOf(frame: Frame): Beam[] {
  return frame.records
    .filter((r): r is Trade => r.type === "trade")
    .map((t) => {
      const { tone } = statusOf(t, t.txHash ? frame.settledIn[t.txHash.toLowerCase()] : undefined);
      return { id: `${t.at}:${t.agent}:${t.attempt ?? 0}`, agent: t.agent.toLowerCase(), tone: tone === "ok" || tone === "paced" ? "ok" : tone === "refused" ? "refused" : "muted" };
    });
}

export function HeroSection({ frame, replay, canReplay, onPlay, onReset, stale }: Props) {
  const beams = useMemo(() => (frame ? beamsOf(frame) : []), [frame]);
  // The canvas re-renders only when something it draws changed, not on every countdown tick.
  const agentsKey = frame ? frame.agents.map((a) => `${a.key}:${a.heading}`).join("|") : "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on what the scene draws
  const agents = useMemo(() => frame?.agents.map(({ key, persona, name, heading }) => ({ key, persona, name, heading })) ?? [], [agentsKey]);
  const beamsKey = beams.map((b) => b.id).join("|");
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the trade ids
  const stableBeams = useMemo(() => beams, [beamsKey]);

  const side = frame && (frame.herd.buy.shareBps ?? 0) > (frame.herd.sell.shareBps ?? 0) ? "buy" : "sell";
  const herd = frame?.herd[side];
  const tally = frame ? midnightTally(frame) : undefined;
  const threshold = frame ? frame.rules.herdShareBps / 100 : 50;

  return (
    <section id="live-clock" className="relative mx-auto grid min-h-[calc(100vh-56px)] max-w-[1440px] grid-cols-12 gap-x-6 px-6">
      <div className="blueprint pointer-events-none absolute inset-y-0 right-0 left-[38%] opacity-70" aria-hidden />

      <div className="relative z-10 col-span-12 flex flex-col justify-center gap-5 py-6 lg:col-span-5">
        <span className="w-fit rounded-xs border border-emerald/40 bg-emerald/8 px-2.5 py-1 font-mono text-xs font-medium tracking-[0.1em] text-emerald-hi">
          ON-CHAIN CIRCUIT BREAKER // HEDERA + BLOXCHAIN
        </span>
        <h1 className="font-display text-[clamp(44px,3.9vw,60px)] leading-[1.05] font-bold tracking-tightest text-ink">
          Stop AI trading stampedes before they drain the pool.
        </h1>
        <p className="max-w-[46ch] text-base leading-relaxed text-mute">
          When 3+ bound agents rush the same headline, Doomsday strikes Midnight on-chain and locks their vaults while a 3-vendor council verifies the source.
        </p>

        <div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Drill replays">
            {DRILLS.map((d) => {
              const on = replay?.id === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  disabled={!canReplay}
                  onClick={() => onPlay(d.id)}
                  title={d.what}
                  aria-pressed={on}
                  className={`relative overflow-hidden rounded-xs border px-3 py-2 font-mono text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-50 ${
                    on ? "border-emerald bg-emerald/10 text-ink" : "border-hairline bg-surface text-ink hover:border-metal"
                  }`}
                >
                  {on && <span className="absolute inset-y-0 left-0 bg-emerald/20" style={{ width: `${(replay?.progress ?? 0) * 100}%` }} aria-hidden />}
                  <span className="relative">{d.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onReset}
              disabled={!replay}
              className="rounded-xs border border-hairline px-3 py-2 font-mono text-xs font-semibold text-mute transition-colors hover:border-metal hover:text-ink disabled:opacity-40"
            >
              Reset
            </button>
          </div>
          <p className="mt-3 font-mono text-xs leading-relaxed text-mute" aria-live="polite">
            {replay ? (
              <>
                <span className="text-amber">▶ REPLAY</span> · {DRILLS.find((d) => d.id === replay.id)?.what} · <span className="text-ink">T+{mmss(replay.runT)}</span>
                {replay.skipping && <span className="text-metal"> · skipping a quiet stretch</span>}
                {replay.ended && <span className="text-ink"> · run complete, Reset to go live</span>} · <Out href={`${REPO}/drills/runs/${replay.file}`}>run file</Out>
              </>
            ) : (
              <>
                <span className={stale ? "text-crimson" : "text-emerald-hi"}>● {stale ? "LIVE · LAST READ FAILED" : "LIVE"}</span>{" "}
                <span title="This page holds no keys, so it can't start a drill; a new drill runs from the CLI (npm run drill:mirage).">· drills replay saved testnet runs, tx by tx</span>
              </>
            )}
          </p>
        </div>

        <div className="grid grid-cols-[1fr_1fr_1.18fr] gap-2">
          <div className="panel flex min-w-0 flex-col gap-1.5 px-3 py-3">
            <span className="label whitespace-nowrap tracking-[0.04em]">Clock state</span>
            <span className={`kpi ${frame ? TONE[frame.state] : "text-ink"}`}>{frame ? SIGNAL[frame.state] : "—"}</span>
            <span className="num text-[13px] text-ink">
              {frame ? `${dial(DIAL_MINUTE[frame.state])} · ${frame.state}` : "reading the Clock…"}
              {frame && frame.relaxesAt > frame.nowS && <span className="text-mute"> · eases {countdown(frame.relaxesAt, frame.nowS)}</span>}
            </span>
            <span className="text-[13px] leading-snug text-mute">{frame ? MEANING[frame.state] : ""}</span>
          </div>

          <div className="panel flex min-w-0 flex-col gap-1.5 px-3 py-3">
            <span className="label whitespace-nowrap tracking-[0.04em]">Herd meter</span>
            <span className={`kpi ${herd && herd.agents >= (frame?.rules.herdMin ?? 3) ? "text-crimson" : "text-ink"}`}>
              {herd ? `${herd.agents} / 5` : "—"}
              <span className="ml-2 font-mono text-[13px] font-semibold tracking-wide">{side === "sell" ? "SELLING" : "BUYING"}</span>
            </span>
            <div className="relative mt-1 h-2 rounded-xs bg-hairline" title={`Trips at ${frame?.rules.herdMin ?? 3}+ agents holding ${threshold}%+ of bound value inside ${frame?.rules.herdWindow ?? 60} s`}>
              <div
                className={`h-full rounded-xs transition-[width] duration-500 ${(herd?.shareBps ?? 0) >= (frame?.rules.herdShareBps ?? 5000) ? "bg-crimson" : "bg-amber"}`}
                style={{ width: `${Math.min(100, (herd?.shareBps ?? 0) / 100)}%` }}
              />
              <span className="absolute -top-1 h-4 w-0.5 bg-ink" style={{ left: `${threshold}%` }} aria-hidden />
            </div>
            <span className="num text-xs text-mute" title="Share of all value bound to the Clock, moving one way inside the herd window">
              {herd?.shareBps === undefined ? "share n/a" : pct(herd.shareBps)} · trips at {threshold}%
            </span>
          </div>

          <div className="panel flex min-w-0 flex-col gap-1.5 px-3 py-3">
            <span className="label whitespace-nowrap tracking-[0.04em]">Post-Midnight fills</span>
            <span className={`kpi ${tally && tally.fills > 0 ? "text-crimson" : "text-ink"}`}>
              {tally ? tally.fills : "—"}
              {tally && <span className="ml-2 font-mono text-[13px] font-semibold tracking-wide text-crimson">REFUSED: {tally.refused}</span>}
            </span>
            <span className="text-[13px] leading-snug text-mute">{tally ? "trades filled / refused while the Clock stood at Midnight" : "no Midnight in view yet"}</span>
          </div>
        </div>
      </div>

      <div className="relative col-span-12 min-h-[520px] lg:col-span-7">
        {frame && <DoomsdayClock3D state={frame.state} agents={agents} beams={stableBeams} source={replay?.id ?? "live"} />}
        {frame && (
          <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-wrap items-start justify-between gap-3 px-2">
            <StatePill state={frame.state} size="lg" />
            <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-mute">
              <li>
                <span className="text-emerald-hi">━</span> filled, enters the core
              </li>
              <li>
                <span className="text-crimson">━</span> refused by the Clock
              </li>
              <li>
                <span className="text-metal">━</span> pool slippage floor
              </li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
