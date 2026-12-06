"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";
import { SceneBoundary } from "@/components/pool/SceneBoundary";
import { Magnetic } from "@/components/site/Header";
import type { Live } from "@/components/site/useLive";
import { AGENTS } from "@/lib/agents";
import { MEANING } from "@/lib/words";
import campaign from "@/campaign.json";

const Ferro = dynamic(() => import("@/components/core/Ferro"), { ssr: false });

const EASE = [0.16, 1, 0.3, 1] as const;

const line = (ready: boolean, i: number) => ({
  initial: { y: "108%" },
  animate: ready ? { y: "0%" } : {},
  transition: { duration: 1.25, ease: EASE, delay: 0.9 + i * 0.12 },
});

const fade = (ready: boolean, delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: ready ? { opacity: 1, y: 0 } : {},
  transition: { duration: 1, ease: EASE, delay },
});

/**
 * The first screen: the ferrofluid core and its herd in the middle, driven by the live Clock, with what
 * Doomsday does in one line beneath. The same scene is the loader: it assembles behind the loader's
 * readings, then grows into place here when `ready` turns true.
 */
export function Hero({ live, ready, progress }: { live: Live; ready: boolean; progress: number }) {
  const { clock, verdict } = live;
  const state = clock?.state;
  const selling = clock?.herd.sell.agents;
  const { doomsday } = campaign.summary.table;
  const fakeWon = verdict && verdict.mirage >= 2;

  return (
    <section id="top" className="relative h-[100svh] min-h-[680px] overflow-hidden">
      <SceneBoundary>
        <Ferro state={state} selling={selling} ready={ready} progress={progress} />
      </SceneBoundary>
      {/* Keeps the words readable over the herd, and fades the scene into the page below. Off while loading,
          when the scene stands alone. */}
      <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 1.6, ease: "easeInOut" }}>
        <div className="absolute inset-0 bg-[radial-gradient(70%_70%_at_50%_38%,transparent_50%,rgba(6,7,8,0.75)_85%,#060708_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[58%] bg-[linear-gradient(0deg,#060708_14%,rgba(6,7,8,0.86)_42%,rgba(6,7,8,0.35)_72%,transparent)]" />
        {/* A dark pool right behind the words, so the herd's beads pass under them, not through them. */}
        <div className="absolute inset-x-0 bottom-0 h-[62%] bg-[radial-gradient(46%_52%_at_50%_58%,rgba(6,7,8,0.82),rgba(6,7,8,0.5)_55%,transparent_80%)]" />
      </motion.div>

      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col items-center justify-end px-[6vw] pb-[clamp(96px,11vh,130px)] text-center max-md:pb-[138px]">
        <motion.p className="eyebrow over-scene mb-5 flex items-center gap-4 text-emerald-hi! max-md:tracking-[0.16em]!" {...fade(ready, 0.75)}>
          <span className="h-px w-8 bg-emerald-hi/60" />
          On-chain circuit breaker for AI traders
          <span className="h-px w-8 bg-emerald-hi/60" />
        </motion.p>

        <h1 className="font-serif [filter:drop-shadow(0_4px_30px_rgba(4,6,6,0.9))] text-[clamp(42px,4.6vw,92px)] leading-[0.95] font-normal tracking-[-0.025em]">
          {["One headline.", "One herd."].map((t, i) => (
            <span key={t} className="block overflow-hidden pb-[0.06em] md:mr-[0.28em] md:inline-block">
              <motion.span className="forged block" {...line(ready, i)}>
                {t}
              </motion.span>
            </span>
          ))}
          <span className="block overflow-hidden pb-[0.1em] md:inline-block">
            <motion.span className="block" {...line(ready, 2)}>
              <span className="forged">One </span>
              <em className={`pr-[0.06em] italic ${state === "Midnight" ? "text-crimson [filter:drop-shadow(0_0_28px_rgba(239,68,68,0.5))]" : "energy"}`}>Clock.</em>
            </motion.span>
          </span>
        </h1>

        <motion.p className="over-scene mt-5 max-w-[52ch] text-[clamp(15px,1.15vw,18px)] leading-relaxed text-steel" {...fade(ready, 1.3)}>
          When AI traders rush the same fake headline, Doomsday halts them on-chain, and three AI judges check the story.
        </motion.p>

        <motion.div className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 max-md:mt-7" {...fade(ready, 1.45)}>
          <Magnetic>
            <Link href="/live" className="pill">
              <span className="size-1.5 rotate-45 animate-beacon bg-emerald-hi shadow-[0_0_10px_#34d399]" />
              Watch it live
              <span className="arrow">→</span>
            </Link>
          </Magnetic>
          <Link href="/story" className="link-line">
            How a stampede ends
            <span className="arrow">→</span>
          </Link>
        </motion.div>
      </div>

      {/* The instrument strip: four live readings. */}
      <motion.dl
        className="absolute inset-x-0 bottom-0 z-10 mx-auto grid max-w-[1600px] grid-cols-2 border-t border-white/6 px-[6vw] md:grid-cols-4"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ duration: 1.2, delay: 1.8 }}
      >
        <Reading label="Clock" title={state ? MEANING[state] : undefined}>
          <span className={state === "Midnight" ? "text-crimson" : state === "Dawn" ? "text-emerald-hi" : "text-amber"}>{state?.toUpperCase() ?? "—"}</span>
          <span className={`ml-2 inline-block size-1.5 animate-beacon rounded-full align-middle ${state === "Midnight" ? "bg-crimson" : "bg-emerald-hi"}`} />
        </Reading>
        <Reading label="Herd selling" title="Agents selling inside the Clock's herd window">
          {selling === undefined ? "—" : `${selling} / ${AGENTS.length}`}
        </Reading>
        <Reading label="Last verdict" title={verdict ? `Incursion ${verdict.incursion}: ${verdict.mirage} MIRAGE, ${verdict.real} REAL` : undefined}>
          {verdict ? (
            <>
              <span className={fakeWon ? "text-crimson" : "text-emerald-hi"}>{fakeWon ? "FAKE" : verdict.real >= 2 ? "REAL" : "NONE"}</span> {fakeWon ? verdict.mirage : verdict.real}/3
            </>
          ) : (
            "—"
          )}
        </Reading>
        <Reading label="Fakes stopped" title={`Measured off-chain on ${campaign.summary.fakes + campaign.summary.reals} headlines, ${campaign.file}`}>
          {doomsday.fakeDumpStopped} / {campaign.summary.fakes}
        </Reading>
      </motion.dl>
    </section>
  );
}

function Reading({ label, title, children }: { label: string; title: string | undefined; children: ReactNode }) {
  return (
    <div className="border-white/6 py-5 not-first:pl-5 max-md:py-3 max-md:nth-[3]:pl-0 md:not-first:border-l max-md:nth-[2]:border-l" title={title}>
      <dt className="eyebrow text-[10px]!">{label}</dt>
      <dd className="mt-1.5 font-mono text-[15px] tracking-[0.06em] text-ink">{children}</dd>
    </div>
  );
}
