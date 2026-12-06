"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { State } from "@/lib/states";
import { utc } from "./useLive";

export const GITHUB = "https://github.com/Nixon-CSE/doomsday";

const PAGES = [
  { href: "/story", label: "Story" },
  { href: "/live", label: "Live" },
  { href: "/#proof", label: "Proof" },
] as const;

const DOT: Record<State, string> = {
  Dawn: "bg-emerald-hi shadow-[0_0_10px_#34d399]",
  Dusk: "bg-amber shadow-[0_0_10px_#f59e0b]",
  Eclipse: "bg-crimson shadow-[0_0_10px_#ef4444]",
  Midnight: "bg-crimson shadow-[0_0_14px_#ef4444]",
};

/** Pulls toward the cursor while it's near, and springs back when it leaves. */
export function Magnetic({ children, strength = 0.3 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
  return (
    <motion.span
      ref={ref}
      className="inline-flex"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const box = ref.current?.getBoundingClientRect();
        if (!box) return;
        x.set((e.clientX - box.left - box.width / 2) * strength);
        y.set((e.clientY - box.top - box.height / 2) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/** A small engraved dial: the mark beside the word. */
export function Mark({ state }: { state: State | undefined }) {
  const deg = state === "Midnight" ? 0 : state === "Eclipse" ? -30 : state === "Dusk" ? -60 : -90;
  return (
    <svg viewBox="-12 -12 24 24" className="size-6" aria-hidden>
      <circle r="10.5" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      <path d="M0 -10.5 A10.5 10.5 0 0 0 -10.5 0" fill="none" stroke={state === "Midnight" ? "#ef4444" : "#34d399"} strokeWidth="1.6" />
      <line x1="0" y1="0" x2="0" y2="-7" stroke="#eef1f2" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${deg})`} style={{ transition: "transform 1s cubic-bezier(.2,.8,.2,1)" }} />
      <circle r="1.4" fill="#eef1f2" />
    </svg>
  );
}

interface Props {
  state: State | undefined;
  block: { number: number; at: number } | undefined;
  /** The page's own control, set beside the live chip (the sound toggle on the story). */
  extra?: ReactNode;
}

export function Header({ state, block, extra }: Props) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={`mx-auto flex max-w-[1600px] items-center justify-between gap-6 px-[4vw] transition-all duration-500 ${scrolled ? "py-3" : "py-6"}`}
      >
        <div
          className={`pointer-events-none absolute inset-0 -z-10 border-b transition-all duration-500 ${scrolled ? "border-white/6 bg-void/70 backdrop-blur-xl" : "border-transparent bg-transparent"}`}
        />
        <Link href="/" className="flex items-center gap-3" aria-label="Doomsday, home">
          <Mark state={state} />
          <span className="font-mono text-[13px] font-semibold tracking-[0.34em] text-ink">DOOMSDAY</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Pages">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} className="group relative font-mono text-[11px] tracking-[0.22em] text-mute uppercase transition-colors hover:text-ink">
              {p.label}
              <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-emerald-hi transition-transform duration-500 group-hover:scale-x-100" />
            </Link>
          ))}
          <a href={GITHUB} target="_blank" rel="noreferrer" className="font-mono text-[11px] tracking-[0.22em] text-mute uppercase transition-colors hover:text-ink">
            Code ↗
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {block && (
            <span className="hidden items-center gap-2.5 font-mono text-[11px] tracking-[0.12em] text-mute lg:inline-flex" title="Hedera testnet's newest block, from the mirror node">
              <span className={`size-1.5 animate-beacon rounded-full ${state ? DOT[state] : "bg-mute"}`} />
              <span className="text-steel">#{block.number.toLocaleString("en-US")}</span>
              <span>{utc(block.at)}</span>
            </span>
          )}
          {extra}
          <Magnetic>
            <Link href="/live" className="pill py-2.5! pr-4! pl-3.5! text-[13px]!">
              <span className={`size-2 animate-beacon rounded-full ${state ? DOT[state] : "bg-emerald-hi"}`} />
              Watch it live
            </Link>
          </Magnetic>
        </div>
      </div>
    </header>
  );
}
