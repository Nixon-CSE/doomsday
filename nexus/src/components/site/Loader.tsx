"use client";

import { AnimatePresence, motion } from "framer-motion";
import { deployment } from "@/lib/hedera";
import type { State } from "@/lib/states";

export const LOADER_MIN_MS = 4_200;

export interface LoaderLine {
  label: string;
  value?: string;
  done: boolean;
}

interface Props {
  show: boolean;
  /** The real reads, each done once it has come back from Hedera. */
  lines: LoaderLine[];
  /** The Clock's state, once read. */
  state: State | undefined;
  /**
   * True on pages whose scene isn't the loader: an iron veil covers the page and parts like two doors.
   * Without it the page's own scene shows through, and only the readings fade away.
   */
  veil?: boolean;
}

const DOORS = [0.76, 0, 0.24, 1] as const;

/**
 * The reads from Hedera, as they come back. On the home page the ferrofluid scene behind assembles as
 * they land and then glides into the hero; this is only the words over it.
 */
export function Loader({ show, lines, state, veil = false }: Props) {
  const done = lines.filter((l) => l.done).length / lines.length;
  const crimson = state === "Midnight";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="loader"
          className={`fixed inset-0 z-[70] ${veil ? "" : "pointer-events-none"}`}
          role="status"
          aria-label="Reading the Doomsday Clock from Hedera"
          exit={{ opacity: 1, transition: { duration: veil ? 1.45 : 0.9 } }}
        >
          {veil && (
            <>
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
            </>
          )}

          <motion.div
            className="absolute inset-x-0 bottom-[9vh] flex justify-center px-6"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8, filter: "blur(6px)" }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <div className="w-full max-w-[440px]">
              <div className="mb-4 flex items-baseline justify-between">
                <span className="eyebrow">Reading Hedera</span>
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
              {/* Fills only as far as the reads that have actually come back. */}
              <div className="relative h-px bg-white/10">
                <motion.div
                  className={`absolute inset-y-0 left-0 ${crimson ? "bg-crimson shadow-[0_0_10px_#ef4444]" : "bg-emerald-hi shadow-[0_0_10px_#34d399]"}`}
                  animate={{ width: `${done * 100}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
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

          <motion.div className="pointer-events-none absolute inset-0 p-6 font-mono text-[10px] tracking-[0.25em] text-mute/70 uppercase" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <span className="absolute top-6 left-6">Doomsday</span>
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
