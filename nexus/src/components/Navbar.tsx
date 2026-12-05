"use client";

import { useEffect, useState } from "react";
import type { State } from "@/lib/states";
import { StatePill } from "./ui";

export const SECTIONS = [
  { id: "live-clock", label: "LIVE CLOCK" },
  { id: "herd-council", label: "HERD & COUNCIL" },
  { id: "chronicle", label: "CHRONICLE" },
  { id: "benchmark", label: "BENCHMARK" },
] as const;

interface Props {
  state?: State;
  mode: "live" | "replay";
  stale: boolean;
}

export function Navbar({ state, mode, stale }: Props) {
  const [active, setActive] = useState<string>(SECTIONS[0].id);

  // Light the tab of the section in view.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (seen) setActive(seen.target.id);
      },
      { rootMargin: "-56px 0px -45% 0px", threshold: [0.1, 0.4] },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  const dot = mode === "replay" ? "bg-amber" : stale ? "bg-crimson" : "bg-emerald";
  const status = mode === "replay" ? "Showing a replay of a saved run" : stale ? "Last read failed; showing the last good reading" : "Reading Hedera testnet live";

  return (
    <nav className="fixed inset-x-0 top-0 z-40 h-14 border-b border-hairline bg-void/92 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-6 px-6">
        <a href="#live-clock" className="flex items-center gap-3" aria-label="Doomsday, back to the Clock">
          <span className="relative flex size-2.5" title={status}>
            <span className={`absolute inset-0 rounded-full ${dot} animate-beacon`} />
            <span className={`relative size-2.5 rounded-full ${dot}`} />
          </span>
          <span className="font-display text-lg font-bold tracking-tightest">DOOMSDAY</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={active === s.id ? "true" : undefined}
                className={`relative block px-3 py-2 font-mono text-xs font-medium tracking-[0.08em] transition-colors ${active === s.id ? "text-ink" : "text-mute hover:text-ink"}`}
              >
                {s.label}
                <span className={`absolute inset-x-3 -bottom-[9px] h-px transition-colors ${active === s.id ? "bg-emerald" : "bg-transparent"}`} />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-xs border border-hairline px-2.5 py-1 font-mono text-xs tracking-[0.08em] text-metal sm:inline">
            {mode === "replay" ? "REPLAY · SAVED RUN" : "HEDERA TESTNET"}
          </span>
          {state && <StatePill state={state} />}
        </div>
      </div>
    </nav>
  );
}
