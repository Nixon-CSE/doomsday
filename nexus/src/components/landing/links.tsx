import type { ReactNode } from "react";
import { HASHSCAN } from "@/lib/hedera";

export const REPO = "https://github.com/Nixon-CSE/doomsday/blob/main";
export const txUrl = (tx: string) => `${HASHSCAN}/transaction/${encodeURIComponent(tx)}`;

/** A chip that opens its proof (a transaction, a topic, a run file) in a new tab. */
export function Proof({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="chip transition-colors hover:border-emerald/50 hover:text-ink">
      {children} <span aria-hidden>↗</span>
    </a>
  );
}
