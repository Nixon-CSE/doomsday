"use client";

import { motion } from "framer-motion";
import { MEANING } from "@/lib/words";
import type { State } from "@/lib/states";

interface Props {
  ready: boolean;
  state?: State;
  go: (id: string) => void;
}

const rise = (delay: number) => ({
  initial: { y: "110%", rotate: 3 },
  animate: { y: "0%", rotate: 0 },
  transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] as const, delay },
});

/** The first screen: one line that says what Doomsday does, over the pool it protects. */
export function Hero({ ready, state, go }: Props) {
  return (
    <section id="top" data-shot className="relative flex h-screen flex-col justify-end px-[6vw] pb-[9vh]">
      <motion.p
        className="over-scene mb-6 flex items-center gap-3 font-mono text-xs tracking-[0.28em] text-emerald-hi"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ delay: 0.3, duration: 1 }}
      >
        <span className="h-px w-10 bg-emerald-hi/70" />
        ON-CHAIN CIRCUIT BREAKER · HEDERA
      </motion.p>

      <h1 className="over-scene max-w-[1000px] md:max-w-[64vw] font-display leading-[0.95] font-extrabold tracking-[-0.04em] text-ink uppercase">
        {ready && (
          <>
            <span className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block text-[clamp(34px,5.6vw,96px)]" {...rise(0.15)}>
                Stop AI trading
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block text-[clamp(34px,5.6vw,96px)]" {...rise(0.27)}>
                stampedes <span className="font-serif text-[1.08em] font-normal tracking-[-0.01em] normal-case italic">before</span>
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-[0.12em]">
              <motion.span className="block font-serif text-[clamp(40px,6.4vw,112px)] font-normal tracking-[-0.02em] normal-case italic" {...rise(0.39)}>
                they drain <span className="glow text-emerald-hi">the pool.</span>
              </motion.span>
            </span>
          </>
        )}
      </h1>

      <motion.div
        className="mt-8 flex flex-wrap items-end justify-between gap-8"
        initial={{ opacity: 0, y: 20 }}
        animate={ready ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.75, duration: 1, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="over-scene max-w-[34ch] font-serif text-[clamp(19px,1.5vw,24px)] leading-snug text-frost/90">
          When AI agents rush the same headline, Doomsday freezes the pool on-chain. Then three AI judges check the story.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="pill" onClick={() => go("headline")}>
            Watch a stampede
            <span aria-hidden className="text-emerald-hi">↓</span>
          </button>
          <button type="button" className="pill pill-quiet" onClick={() => go("live")}>
            <span className="size-2 animate-beacon rounded-full bg-emerald-hi shadow-[0_0_10px_#34D399]" />
            Go live
          </button>
        </div>
      </motion.div>

      {state && (
        <motion.p
          className="chip over-scene absolute top-24 right-[6vw] hidden sm:inline-flex"
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : {}}
          transition={{ delay: 1.1 }}
        >
          <span className="text-emerald-hi">● LIVE</span> Clock: {state} · {MEANING[state]}
        </motion.p>
      )}

      <div className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2" aria-hidden>
        <span className="font-mono text-[12px] tracking-[0.3em] text-mute">SCROLL</span>
        <span className="h-10 w-px animate-cue bg-gradient-to-b from-emerald-hi to-transparent" />
      </div>
    </section>
  );
}
