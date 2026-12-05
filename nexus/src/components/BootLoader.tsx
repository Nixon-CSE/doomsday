"use client";

import { AnimatePresence, motion } from "framer-motion";

export const BOOT_MS = 1400;

interface Props {
  show: boolean;
  /** Each line turns OK only when that read actually came back. */
  connected: boolean;
  clockRead: boolean;
  vaults?: number;
}

const RING = 2 * Math.PI * 44;
// Rounded, so the server's and the browser's sines agree when the page hydrates.
const at = (r: number, i: number, axis: "x" | "y") => Math.round((axis === "x" ? 50 + Math.sin((i / 12) * Math.PI * 2) * r : 50 - Math.cos((i / 12) * Math.PI * 2) * r) * 1000) / 1000;

/** The first 1.4 s: three reads, each marked done when it is, then a fade into the page. */
export function BootLoader({ show, connected, clockRead, vaults }: Props) {
  const lines = [
    { text: "CONNECTING HEDERA TESTNET...", done: connected },
    { text: "READING DOOMSDAY CLOCK CONTRACT...", done: clockRead },
    { text: `BINDING ${vaults ?? 5} AGENT VAULTS // READY`, done: clockRead && vaults !== undefined },
  ];
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="boot"
          className="fixed inset-0 z-50 flex items-center justify-center bg-void"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-10">
            <svg width="120" height="120" viewBox="0 0 100 100" aria-hidden className="shrink-0">
              <circle cx="50" cy="50" r="44" fill="none" stroke="#1C2B24" strokeWidth="2" />
              {Array.from({ length: 12 }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: twelve fixed ticks
                <line key={i} x1={at(36, i, "x")} y1={at(36, i, "y")} x2={at(40, i, "x")} y2={at(40, i, "y")} stroke="#8EA39A" strokeWidth={i === 0 ? 2.5 : 1} />
              ))}
              <motion.circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                strokeLinecap="square"
                transform="rotate(-90 50 50)"
                strokeDasharray={RING}
                initial={{ strokeDashoffset: RING }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: BOOT_MS / 1000, ease: [0.4, 0, 0.2, 1] }}
              />
              <motion.line
                x1="50"
                y1="50"
                x2="50"
                y2="16"
                stroke="#F0F4F2"
                strokeWidth="2.5"
                initial={{ rotate: -90 }}
                animate={{ rotate: 0 }}
                style={{ originX: "50px", originY: "50px" }}
                transition={{ duration: BOOT_MS / 1000, ease: [0.4, 0, 0.2, 1] }}
              />
              <circle cx="50" cy="50" r="3" fill="#F0F4F2" />
            </svg>
            <div className="font-mono text-sm">
              <p className="mb-4 font-display text-2xl font-bold tracking-tightest text-ink">DOOMSDAY</p>
              <ol className="space-y-2">
                {lines.map((line, i) => (
                  <motion.li
                    key={line.text}
                    className="flex items-center gap-3"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.12 + i * 0.38, duration: 0.25 }}
                  >
                    <span className={line.done ? "text-emerald-hi" : "text-mute"}>{line.done ? "[ OK ]" : "[ .. ]"}</span>
                    <span className={line.done ? "text-ink" : "text-mute"}>{line.text}</span>
                  </motion.li>
                ))}
              </ol>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
