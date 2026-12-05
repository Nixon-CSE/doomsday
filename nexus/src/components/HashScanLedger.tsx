import { AGENTS } from "@/lib/agents";
import type { Frame } from "@/lib/frame";
import { HASHSCAN, type Trade, deployment } from "@/lib/hedera";
import { type Status, clockTime, short, statusOf } from "@/lib/words";
import { SectionHead, txUrl } from "./ui";

const PILL: Record<Status["tone"], string> = {
  ok: "border-emerald bg-emerald text-void",
  paced: "border-emerald text-emerald-hi",
  refused: "border-crimson bg-crimson/15 text-crimson",
  muted: "border-hairline text-mute",
};

const CLOCK_NAME: Record<string, { label: string; look: string }> = {
  IncursionTripped: { label: "TRIPPED", look: "border-crimson bg-crimson text-void" },
  Raised: { label: "RAISED", look: "border-crimson text-crimson" },
  Voted: { label: "VOTED", look: "border-metal text-metal" },
  VerdictReached: { label: "VERDICT", look: "border-ink text-ink" },
  PetrovPending: { label: "PRICE JUMP", look: "border-amber text-amber" },
  PetrovSwitch: { label: "PRICE HALT", look: "border-crimson bg-crimson text-void" },
  PriceReanchored: { label: "PRICE", look: "border-hairline text-mute" },
};

type Row = { kind: "trade"; at: number; trade: Trade } | { kind: "clock"; at: number; name: string; detail: string; tx: string };

const persona = (agent: string) => AGENTS.find((a) => a.key === agent.toLowerCase());
const vaults = deployment.bunkers as Record<string, string>;

export function HashScanLedger({ frame }: { frame: Frame }) {
  const rows: Row[] = [
    ...frame.records.filter((r): r is Trade => r.type === "trade").map((trade) => ({ kind: "trade" as const, at: trade.at, trade })),
    ...frame.clockRows.map((c) => ({ kind: "clock" as const, at: c.atS, name: c.name, detail: c.detail, tx: c.tx })),
  ].sort((a, b) => b.at - a.at);

  return (
    <section id="chronicle" className="mx-auto max-w-7xl px-6 pt-4">
      <div className="panel">
        <SectionHead n="03" title="LIVE HASHSCAN CHRONICLE">
          <span className="label">{frame.mode === "replay" ? "replay · every row is a testnet transaction" : `Chronicle topic ${deployment.topics.chronicle} · newest first`}</span>
        </SectionHead>
        <div className="max-h-[320px] overflow-y-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="border-b border-hairline">
                {["TIME (UTC)", "AGENT / VAULT", "ACTION", "STATUS", "REASON", "HASHSCAN TX"].map((h) => (
                  <th key={h} scope="col" className="label px-5 py-2.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-[13px]">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-mute">
                    No trades on the Chronicle since this Clock was deployed.
                  </td>
                </tr>
              )}
              {rows.map((row) => {
                if (row.kind === "clock") {
                  const look = CLOCK_NAME[row.name] ?? { label: row.name, look: "border-hairline text-mute" };
                  return (
                    <tr key={`${row.tx}:${row.name}:${row.detail}`} className="border-b border-hairline/70 bg-raised/60">
                      <td className="num px-5 py-2.5 text-mute">{clockTime(row.at)}</td>
                      <td className="px-5 py-2.5 font-semibold text-ink">CLOCK</td>
                      <td className="px-5 py-2.5 text-metal">{row.name}</td>
                      <td className="px-5 py-2.5">
                        <span className={`rounded-xs border px-2 py-0.5 text-xs font-bold ${look.look}`}>{look.label}</span>
                      </td>
                      <td className="px-5 py-2.5 text-ink/85">{row.detail}</td>
                      <td className="px-5 py-2.5">
                        <a className="text-metal underline decoration-hairline underline-offset-4 hover:text-emerald-hi" href={txUrl(row.tx)} target="_blank" rel="noreferrer">
                          {short(row.tx)} ↗
                        </a>
                      </td>
                    </tr>
                  );
                }
                const t = row.trade;
                const status = statusOf(t, t.txHash ? frame.settledIn[t.txHash.toLowerCase()] : undefined);
                const who = persona(t.agent);
                const vault = vaults[t.agent.toLowerCase()];
                return (
                  <tr key={`${t.at}:${t.agent}:${t.attempt ?? 0}`} className="border-b border-hairline/70 hover:bg-raised/60">
                    <td className="num px-5 py-2.5 text-mute">{clockTime(t.at)}</td>
                    <td className="px-5 py-2.5">
                      <span className="text-ink">{who?.persona ?? t.agent}</span>
                      {vault && (
                        <a className="ml-2 text-xs text-mute hover:text-emerald-hi" href={`${HASHSCAN}/contract/${vault}`} target="_blank" rel="noreferrer" title={`${t.agent}'s Bunker vault`}>
                          {short(vault, 6, 4)}
                        </a>
                      )}
                    </td>
                    <td className={`px-5 py-2.5 font-semibold ${t.side === "sell" ? "text-amber" : "text-emerald-hi"}`}>
                      {t.side.toUpperCase()}
                      {t.attempt && t.attempt > 1 ? <span className="font-normal text-mute"> · try {t.attempt}</span> : null}
                    </td>
                    <td className="px-5 py-2.5">
                      <span className={`rounded-xs border px-2 py-0.5 text-xs font-bold whitespace-nowrap ${PILL[status.tone]}`} title={status.onChain}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-2.5">
                      <span className={status.tone === "refused" ? "text-crimson" : "text-ink/85"}>{status.reason}</span>
                      <span className="block text-xs text-mute">{status.onChain}</span>
                    </td>
                    <td className="px-5 py-2.5">
                      {t.txHash ? (
                        <a className="text-metal underline decoration-hairline underline-offset-4 hover:text-emerald-hi" href={txUrl(t.txHash)} target="_blank" rel="noreferrer">
                          {short(t.txHash)} ↗
                        </a>
                      ) : (
                        <span className="text-mute">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-hairline px-5 py-3 font-mono text-xs leading-relaxed text-mute">
          REFUSED is the Clock, and each one is a transaction on HashScan: a <span className="text-ink">Held</span> trade&apos;s transaction succeeded and keeps its refusal on-chain; a{" "}
          <span className="text-ink">Sealed</span> one was reverted by the Clock before it could swap. NOT FILLED is the pool&apos;s slippage floor, not the Clock.
        </p>
      </div>
    </section>
  );
}
