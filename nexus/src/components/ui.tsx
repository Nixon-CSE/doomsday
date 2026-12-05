import type { ReactNode } from "react";
import { HASHSCAN } from "@/lib/hedera";
import { SIGNAL, type State } from "@/lib/states";

export const REPO = "https://github.com/Nixon-CSE/doomsday/blob/main";

/** The state as a signal, with the contract's own name beside it. */
export function StatePill({ state, size = "md" }: { state: State; size?: "md" | "lg" }) {
  const look: Record<State, string> = {
    Dawn: "border-emerald/60 bg-emerald/12 text-emerald-hi",
    Dusk: "border-amber/60 bg-amber/12 text-amber",
    Eclipse: "border-crimson/70 bg-transparent text-crimson",
    Midnight: "border-crimson bg-crimson text-void",
  };
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-xs border font-mono font-semibold tracking-[0.08em] ${look[state]} ${size === "lg" ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs"}`}
    >
      {SIGNAL[state]}
      <span className={state === "Midnight" ? "text-void/75" : "opacity-75"}>· {state.toUpperCase()}</span>
    </span>
  );
}

/** A link out to an explorer or a file, marked as leaving the page. */
export function Out({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`underline decoration-hairline underline-offset-4 transition-colors hover:text-emerald-hi hover:decoration-emerald ${className}`}>
      {children}
      <span aria-hidden> ↗</span>
    </a>
  );
}

export const txUrl = (tx: string) => `${HASHSCAN}/transaction/${encodeURIComponent(tx)}`;

/** A section's numbered heading: "01 // TRADER HERD & x402 WIRE". */
export function SectionHead({ n, title, children }: { n: string; title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-hairline px-5 py-4">
      <h2 className="font-display text-xl font-semibold tracking-tightest text-ink">
        <span className="font-mono text-base font-medium text-emerald-hi">{n} //</span> {title}
      </h2>
      {children}
    </header>
  );
}
