"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { deployment } from "@/lib/hedera";
import type { State } from "@/lib/states";

export const LOADER_MIN_MS = 1_500;

export interface LoaderLine {
  label: string;
  value?: string;
  done: boolean;
}

interface Props {
  show: boolean;
  /** The real reads, each done once it has come back from Hedera. */
  lines: LoaderLine[];
  /** The Clock's state, once read: the hand swings to it. */
  state: State | undefined;
}

/** Degrees clockwise from 12, as on the 3D Clock: Dawn at 9, Midnight at 12. */
const DEG: Record<State, number> = { Dawn: -90, Dusk: -60, Eclipse: -30, Midnight: 0 };
const TICKS = 120;
const DOORS = [0.76, 0, 0.24, 1] as const;
/** Server and browser round trigonometry differently in the last digit; two places keep hydration exact. */
const at = (r: number, a: number) => ({ x: Math.round(Math.sin(a) * r * 100) / 100, y: Math.round(-Math.cos(a) * r * 100) / 100 });

/**
 * "Calibration". The Clock's dial draws itself and its marks light as each real read comes back:
 * the mirror node, the newest block, the Clock's own state. The hand hunts until the state is read,
 * then swings to it. On exit the dial lifts away and two iron doors part along an emerald seam.
 */
export function Loader({ show, lines, state }: Props) {
  const real = lines.filter((l) => l.done).length / lines.length;
  const [shown, setShown] = useState(0);

  // Light the marks smoothly toward the real progress, never past it.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setShown((v) => Math.min(real, v + (real - v) * 0.12 + 0.004));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [real]);

  const lit = Math.round(shown * TICKS);
  const crimson = state === "Midnight";

  return (
    <AnimatePresence>
      {show && (
        <motion.div key="loader" className="fixed inset-0 z-[70]" role="status" aria-label="Reading the Doomsday Clock from Hedera" exit={{ opacity: 1, transition: { duration: 1.45 } }}>
          {/* The doors. Each holds half the seam, so the light splits with them. */}
          <motion.div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-void" exit={{ y: "-100%" }} transition={{ duration: 1.05, ease: DOORS, delay: 0.38 }}>
            <Plating />
            <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
          </motion.div>
          <motion.div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-void" exit={{ y: "100%" }} transition={{ duration: 1.05, ease: DOORS, delay: 0.38 }}>
            <Plating />
            <div className="absolute inset-x-0 top-0 h-px bg-black" />
          </motion.div>
          <motion.div
            className={`pointer-events-none absolute inset-x-0 top-1/2 h-px origin-center ${crimson ? "bg-crimson shadow-[0_0_24px_4px_rgba(239,68,68,0.7)]" : "bg-emerald-hi shadow-[0_0_24px_4px_rgba(52,211,153,0.7)]"}`}
            initial={{ scaleX: 0, opacity: 0 }}
            exit={{ scaleX: [0, 1, 1], opacity: [1, 1, 0], transition: { duration: 0.9, times: [0, 0.4, 1], ease: "easeOut" } }}
          />

          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center gap-10 px-6"
            exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)" }}
            transition={{ duration: 0.4, ease: "easeIn" }}
          >
            <svg viewBox="-160 -160 320 320" className="size-[min(68vw,300px)] overflow-visible" aria-hidden>
              <defs>
                <radialGradient id="ld-core">
                  <stop offset="0%" stopColor={crimson ? "#ef4444" : "#34d399"} stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#000" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle r="150" fill="url(#ld-core)" />
              <motion.circle r="142" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }} />
              <motion.circle r="112" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" strokeDasharray="2 5" animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} />
              {Array.from({ length: TICKS }, (_, i) => {
                const a = (i / TICKS) * Math.PI * 2;
                const major = i % 10 === 0;
                const r0 = major ? 120 : 127;
                const on = i < lit;
                const p0 = at(r0, a);
                const p1 = at(134, a);
                return (
                  <line
                    key={i}
                    x1={p0.x}
                    y1={p0.y}
                    x2={p1.x}
                    y2={p1.y}
                    stroke={on ? (crimson ? "#ef4444" : "#34d399") : "rgba(255,255,255,0.12)"}
                    strokeWidth={major ? 1.6 : 0.9}
                    style={{ transition: "stroke 0.4s" }}
                  />
                );
              })}
              {(Object.keys(DEG) as State[]).map((s) => {
                const p = at(100, (DEG[s] * Math.PI) / 180);
                return <circle key={s} cx={p.x} cy={p.y} r={s === state ? 3 : 1.6} fill={s === state ? (crimson ? "#ef4444" : "#34d399") : "rgba(255,255,255,0.3)"} />;
              })}
              <motion.g
                animate={state ? { rotate: DEG[state] } : { rotate: [0, 360] }}
                transition={state ? { type: "spring", stiffness: 60, damping: 11 } : { duration: 1.6, repeat: Infinity, ease: [0.45, 0, 0.2, 1] }}
              >
                <line x1="0" y1="14" x2="0" y2="-96" stroke="#eef1f2" strokeWidth="1.4" strokeLinecap="round" />
                <circle cy="-96" r="2.4" fill={crimson ? "#ef4444" : "#34d399"} />
              </motion.g>
              <circle r="5" fill="#0c0e10" stroke="rgba(255,255,255,0.4)" />
            </svg>

            <div className="w-full max-w-[420px]">
              <div className="mb-4 flex items-baseline justify-between">
                <span className="eyebrow">Calibrating</span>
                <AnimatePresence mode="wait">
                  {state ? (
                    <motion.span
                      key={state}
                      className={`font-serif text-3xl italic ${crimson ? "text-crimson" : "text-emerald-hi"}`}
                      initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
                      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                      transition={{ duration: 0.5 }}
                    >
                      {state}
                    </motion.span>
                  ) : (
                    <span className="font-mono text-xs text-mute">reading…</span>
                  )}
                </AnimatePresence>
              </div>
              <div className="engraved" />
              <ul className="mt-3 space-y-2 font-mono text-[11px] tracking-[0.12em]">
                {lines.map((l) => (
                  <li key={l.label} className="grid grid-cols-[110px_1fr_auto] items-baseline gap-3">
                    <span className="text-mute">{l.label}</span>
                    <span className="truncate text-steel">{l.value ?? "—"}</span>
                    <span className={l.done ? "text-emerald-hi" : "animate-beacon text-mute"}>{l.done ? "OK" : "··"}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div className="pointer-events-none absolute inset-0 p-6 font-mono text-[10px] tracking-[0.25em] text-mute/70 uppercase" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <span className="absolute top-6 left-6">Doomsday · calibration</span>
            <span className="absolute top-6 right-6">Hedera testnet</span>
            <span className="absolute bottom-6 left-6">Clock {deployment.clock.slice(0, 6)}…{deployment.clock.slice(-4)}</span>
            <span className="absolute right-6 bottom-6">read-only · no keys</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Brushed iron for the doors: fine horizontal grain and a faint cold light at the seam. */
function Plating() {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "repeating-linear-gradient(0deg, rgba(255,255,255,0.014) 0 1px, transparent 1px 3px), radial-gradient(120% 60% at 50% 100%, rgba(52,211,153,0.05), transparent 70%), linear-gradient(180deg, #08090a, #0b0d0e)",
      }}
    />
  );
}
