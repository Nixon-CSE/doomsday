"use client";

import { useState } from "react";
import { setSound } from "@/lib/sound";
import { SIGNAL, type State } from "@/lib/states";

export const NAV = [
  { id: "headline", label: "Headline" },
  { id: "herd", label: "Herd" },
  { id: "midnight", label: "Midnight" },
  { id: "council", label: "Council" },
  { id: "chain", label: "Base" },
  { id: "proof", label: "Proof" },
  { id: "live", label: "Live" },
] as const;

const STAMP: Record<State, string> = {
  Dawn: "text-emerald-hi border-emerald/50 shadow-[0_0_24px_-6px_#10B981]",
  Dusk: "text-amber border-amber/60 shadow-[0_0_24px_-6px_#F59E0B]",
  Eclipse: "text-crimson border-crimson/60 shadow-[0_0_24px_-6px_#EF4444]",
  Midnight: "text-void bg-crimson border-crimson shadow-[0_0_30px_-4px_#EF4444]",
};

interface Props {
  state?: State;
  mode: "live" | "replay";
  active: string;
  go: (id: string) => void;
}

export function TopBar({ state, mode, active, go }: Props) {
  const [sound, setOn] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-5 pt-4">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
        <button type="button" onClick={() => go("top")} className="flex items-center gap-3 rounded-full border border-white/8 bg-black/50 py-2 pr-4 pl-3 backdrop-blur-md">
          <span className="relative flex size-2.5">
            <span className={`absolute inset-0 animate-beacon rounded-full ${mode === "replay" ? "bg-amber" : "bg-emerald"}`} />
            <span className={`relative size-2.5 rounded-full ${mode === "replay" ? "bg-amber" : "bg-emerald"}`} />
          </span>
          <span className="stamp text-xl text-ink">DOOMSDAY</span>
        </button>

        <nav className="hidden items-center gap-1 rounded-full border border-white/8 bg-black/50 p-1 backdrop-blur-md lg:flex" aria-label="Chapters">
          {NAV.map((n, i) => (
            <button
              key={n.id}
              type="button"
              onClick={() => go(n.id)}
              aria-current={active === n.id ? "true" : undefined}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition-all ${active === n.id ? "bg-white/10 text-ink shadow-[inset_0_0_0_1px_rgba(52,211,153,0.35)]" : "text-mute hover:text-ink"}`}
            >
              <span className="text-emerald-hi/70">0{i + 1}</span> {n.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSound(!sound);
              setOn(!sound);
            }}
            aria-pressed={sound}
            aria-label={sound ? "Sound on" : "Sound off"}
            className="rounded-full border border-white/8 bg-black/50 px-3.5 py-2 font-mono text-xs whitespace-nowrap text-mute backdrop-blur-md hover:text-ink"
            title="Sound for the strike, synthesised in your browser"
          >
            ♪<span className="hidden sm:inline">{sound ? " SOUND ON" : " SOUND OFF"}</span>
          </button>
          {state && (
            <span className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wider whitespace-nowrap ${STAMP[state]}`}>
              {mode === "replay" ? "REPLAY · " : ""}
              <span className="hidden sm:inline">{SIGNAL[state]} · </span>
              {state.toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
