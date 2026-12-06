"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { State } from "@/lib/states";
import { utc } from "./useLive";

export const GITHUB = "https://github.com/Nixon-CSE/doomsday";

const PAGES = [
  { href: "/story", label: "Story" },
  { href: "/live", label: "Live" },
  { href: "/#proof", label: "Proof" },
  { href: "/deployments", label: "Deployments" },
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
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // A page change closes the phone menu.
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={`absolute inset-0 -z-10 border-b transition-all duration-500 ${scrolled || open ? "border-white/8 bg-void/80 backdrop-blur-xl" : "border-white/5 bg-gradient-to-b from-void/70 to-transparent"}`}
      />
      <div className={`mx-auto flex max-w-[1600px] items-stretch justify-between px-[4vw] transition-[height] duration-500 ${scrolled ? "h-14" : "h-[72px]"}`}>
        <Link href="/" className="group flex items-center gap-3 pr-8" aria-label="Doomsday, home">
          <span className="transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:rotate-90">
            <Mark state={state} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-mono text-[13px] font-semibold tracking-[0.34em] text-ink">DOOMSDAY</span>
            <span className="mt-1.5 hidden font-mono text-[9px] tracking-[0.3em] text-mute uppercase sm:block">Herd breaker · Hedera</span>
          </span>
        </Link>

        <nav className="hidden items-stretch border-x border-white/6 md:flex" aria-label="Pages">
          {LINKS.map((p, i) => (
            <NavItem key={p.href} {...p} index={i + 1} active={path === p.href} />
          ))}
        </nav>

        <div className="flex items-center gap-5 pl-6">
          {block && (
            <span className="hidden flex-col items-end gap-1 font-mono text-[10px] leading-none tracking-[0.14em] text-mute xl:flex" title="Hedera testnet's newest block, from the mirror node">
              <span className="flex items-center gap-2">
                <span className={`size-1.5 rotate-45 animate-beacon ${state ? DOT[state] : "bg-mute"}`} />
                <span className="text-steel">#{block.number.toLocaleString("en-US")}</span>
              </span>
              <span>{utc(block.at)}</span>
            </span>
          )}
          {extra}
          <Magnetic strength={0.2}>
            <Link href="/live" className="pill py-2.5! pr-4! pl-4! text-[11px]! whitespace-nowrap max-sm:hidden!">
              <span className={`size-1.5 rotate-45 animate-beacon ${state ? DOT[state] : "bg-emerald-hi"}`} />
              Watch it live
            </Link>
          </Magnetic>
          <button
            type="button"
            className="group relative grid size-10 place-items-center border border-white/12 transition-colors duration-300 hover:border-emerald/60 md:hidden"
            aria-label={open ? "Close the menu" : "Open the menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <span className={`absolute h-px w-4 bg-ink transition-transform duration-500 ${open ? "rotate-45" : "-translate-y-1"}`} />
            <span className={`absolute h-px w-4 bg-ink transition-transform duration-500 ${open ? "-rotate-45" : "translate-y-1"}`} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            className="border-b border-white/8 bg-void/95 px-[4vw] pb-6 backdrop-blur-xl md:hidden"
            aria-label="Pages"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {LINKS.map((p, i) => (
              <motion.div key={p.href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i, duration: 0.4 }}>
                <NavLink href={p.href} external={p.external} className="flex items-baseline gap-4 border-b border-white/6 py-4 font-mono text-[13px] tracking-[0.22em] text-steel uppercase">
                  <span className="text-[10px] text-emerald-hi/70">0{i + 1}</span>
                  {p.label}
                  {p.external && <span>↗</span>}
                </NavLink>
              </motion.div>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

const LINKS = [...PAGES.map((p) => ({ ...p, external: false })), { href: GITHUB, label: "Code", external: true }];

function NavLink({ href, external, className, children }: { href: string; external: boolean; className: string; children: ReactNode }) {
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** One cell of the rail: an index, the word, a charge that rises on hover and a lit edge for the page you're on. */
function NavItem({ href, label, external, index, active }: { href: string; label: string; external: boolean; index: number; active: boolean }) {
  return (
    <NavLink
      href={href}
      external={external}
      className={`group relative flex items-center gap-2.5 overflow-hidden px-6 font-mono text-[11px] tracking-[0.22em] uppercase transition-colors duration-300 not-first:border-l not-first:border-white/6 ${active ? "text-ink" : "text-mute hover:text-ink"}`}
    >
      <span className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-gradient-to-t from-emerald/14 to-transparent transition-transform duration-500 ease-[cubic-bezier(.65,0,.35,1)] group-hover:scale-y-100" />
      <span className={`absolute inset-x-0 top-0 h-px origin-center bg-emerald-hi shadow-[0_0_10px_#34d399] transition-transform duration-500 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-60"}`} />
      <span className={`text-[9px] transition-colors duration-300 ${active ? "text-emerald-hi" : "text-mute/60 group-hover:text-emerald-hi"}`}>0{index}</span>
      <span className="transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-px">{label}</span>
      {external && <span className="transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>}
    </NavLink>
  );
}
