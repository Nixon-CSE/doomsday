"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

export const LOADER_MIN_MS = 1600;

interface Props {
  show: boolean;
  /** The real reads, each true once it has come back. */
  steps: { label: string; done: boolean }[];
}

/**
 * "The pool fills": a titanium ring draws itself, and liquid rises inside it as each real read
 * comes back from Hedera. On exit the ring opens out past the screen's edges and the scene behind
 * it, already running, takes over.
 */
export function Loader({ show, steps }: Props) {
  const real = steps.filter((s) => s.done).length / steps.length;
  const [shown, setShown] = useState(0);

  // Rise smoothly toward the real progress, never past it.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setShown((v) => {
        const next = v + (real - v) * 0.08 + 0.002;
        return Math.min(real, next);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [real]);

  const level = 100 - shown * 100;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="loader"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-void"
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.65, 0, 0.35, 1], delay: 0.25 } }}
          role="status"
          aria-live="polite"
          aria-label={`Loading: ${Math.round(shown * 100)}%`}
        >
          <motion.div className="relative size-[min(46vmin,320px)]" exit={{ scale: 7, opacity: 0, transition: { duration: 1.1, ease: [0.7, 0, 0.2, 1] } }}>
            <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden>
              <defs>
                <clipPath id="well">
                  <circle cx="100" cy="100" r="78" />
                </clipPath>
                <linearGradient id="liquid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#34D399" stopOpacity="0.95" />
                  <stop offset="1" stopColor="#065F46" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#F0F4F2" />
                  <stop offset="0.45" stopColor="#8EA39A" />
                  <stop offset="1" stopColor="#3A4541" />
                </linearGradient>
                <filter id="bloom" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>
              <circle cx="100" cy="100" r="78" fill="#06100c" />
              <g clipPath="url(#well)">
                <motion.g animate={{ x: [0, -80] }} transition={{ duration: 2.4, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}>
                  <path
                    d={`M -20 ${level * 1.56 + 22} q 20 -7 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 V 220 H -20 Z`}
                    fill="url(#liquid)"
                    style={{ transition: "d 0.2s linear" }}
                  />
                </motion.g>
                <rect x="0" y="0" width="200" height="200" fill="url(#liquid)" opacity="0.06" />
              </g>
              <circle cx="100" cy="100" r="86" fill="none" stroke="#10B981" strokeWidth="5" opacity={0.25 + shown * 0.35} filter="url(#bloom)" />
              <motion.circle
                cx="100"
                cy="100"
                r="86"
                fill="none"
                stroke="url(#steel)"
                strokeWidth="5"
                strokeLinecap="round"
                transform="rotate(-90 100 100)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1] }}
              />
              {Array.from({ length: 60 }, (_, i) => {
                const a = (i / 60) * Math.PI * 2;
                const r1 = i % 5 === 0 ? 92 : 94;
                const p = (n: number) => Math.round(n * 100) / 100;
                return (
                  // biome-ignore lint/suspicious/noArrayIndexKey: sixty fixed ticks
                  <line key={i} x1={p(100 + Math.sin(a) * r1)} y1={p(100 - Math.cos(a) * r1)} x2={p(100 + Math.sin(a) * 97)} y2={p(100 - Math.cos(a) * 97)} stroke="#8EA39A" strokeWidth={i % 5 === 0 ? 1.4 : 0.6} opacity={0.7} />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="num text-5xl font-semibold text-ink glow">{Math.round(shown * 100)}</span>
              <span className="mt-1 font-mono text-xs tracking-[0.3em] text-mute">PERCENT</span>
            </div>
          </motion.div>

          <p className="stamp mt-10 text-5xl text-ink">DOOMSDAY</p>
          <ol className="mt-6 space-y-2 font-mono text-xs tracking-wider">
            {steps.map((s, i) => (
              <motion.li key={s.label} className="flex items-center gap-3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.3 }}>
                <span className={`size-1.5 rounded-full ${s.done ? "bg-emerald-hi shadow-[0_0_10px_#34D399]" : "animate-beacon bg-metal"}`} />
                <span className={s.done ? "text-ink" : "text-mute"}>{s.label}</span>
              </motion.li>
            ))}
          </ol>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
