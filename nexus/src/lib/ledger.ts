/**
 * The four HCS topics Doomsday writes to, and what the newest message on each says, in one line.
 * Every step of a halt leaves a message here: the headline the wire served, what each agent decided
 * and did, what each judge checked and voted, and each halt on Base Sepolia.
 */
import type { Decision, Ruling, Trade } from "./hedera";
import { short, statusOf } from "./words";

export type TopicKey = "heraldLog" | "chronicle" | "verdicts" | "portLog";

export const TOPICS: readonly { key: TopicKey; label: string; what: string }[] = [
  { key: "heraldLog", label: "NEWS WIRE", what: "each headline the wire serves, by its hash" },
  { key: "chronicle", label: "AGENTS", what: "each agent's decision and trade, with its reason" },
  { key: "verdicts", label: "JUDGES", what: "each judge's checks and vote" },
  { key: "portLog", label: "BASE SEPOLIA", what: "each halt and restore on the other chain" },
];

interface HeraldAnchor {
  seq: number;
  hash: string;
  drill: boolean;
}

interface PortHalt {
  chain: string;
  name: string;
  action: "suspend" | "restore";
  clock: string;
}

const named = (agent: string) => agent.charAt(0).toUpperCase() + agent.slice(1).toLowerCase();
const quote = (s: string, max = 90) => `“${s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s}”`;

/** One line for a message, or undefined if it isn't one of ours (the Agent Kit also writes audit lines). */
export function ledgerLine(key: TopicKey, body: unknown): string | undefined {
  const m = body as Record<string, unknown>;
  switch (key) {
    case "heraldLog": {
      const h = m as unknown as HeraldAnchor;
      if (typeof h.seq !== "number" || typeof h.hash !== "string") return undefined;
      return `Headline #${h.seq} served${h.drill ? ", labelled a drill" : ""} · hash ${short(h.hash)}`;
    }
    case "chronicle": {
      if (m.type === "decision") {
        const d = m as unknown as Decision;
        const size = d.action !== "hold" && (d.usd ?? d.usdc) ? ` $${(d.usd ?? d.usdc)!.toFixed(2)}` : "";
        return `${named(d.agent)} decided to ${d.action}${size}: ${quote(d.reason)}`;
      }
      if (m.type === "trade") {
        const t = m as unknown as Trade;
        const s = statusOf(t);
        return `${named(t.agent)}'s ${t.side}: ${s.label.toLowerCase()} (${s.reason})`;
      }
      return undefined;
    }
    case "verdicts": {
      if (m.type !== "ruling") return undefined;
      const r = m as unknown as Ruling;
      const vote = r.verdict === "mirage" ? "FAKE (MIRAGE)" : r.verdict === "real" ? "REAL" : "no vote";
      return `Judge ${r.judge.slice(-1).toUpperCase()}: ${vote} on ${quote(r.item.title, 70)}`;
    }
    case "portLog": {
      const p = m as unknown as PortHalt;
      if (p.chain !== "base-sepolia" || (p.action !== "suspend" && p.action !== "restore")) return undefined;
      return `${p.name}: trading ${p.action === "suspend" ? "suspended" : "restored"} on Base Sepolia (Clock at ${p.clock})`;
    }
  }
}

/** "12 s ago", "4 min ago", "3 h ago", "2 d ago". */
export function ago(atS: number, nowS: number): string {
  const s = Math.max(0, Math.round(nowS - atS));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86_400)} d ago`;
}
