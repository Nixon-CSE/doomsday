import type { Frame } from "@/lib/frame";
import type { Decision, Ruling } from "@/lib/hedera";
import { statusOf, usd } from "@/lib/words";
import { Out, SectionHead, txUrl } from "./ui";

/** The publisher's standing, from the Tribunal's provenance check on the headline being heard. */
function publisher(rulings: Ruling[]): { label: string; tone: string; detail: string } {
  const latest = Math.max(0, ...rulings.map((r) => Number(r.incursion)));
  const check = rulings.find((r) => Number(r.incursion) === latest && r.checks)?.checks?.source;
  if (!check) return { label: "NOT YET CHECKED", tone: "border-hairline text-mute", detail: "provenance is checked when a stampede trips the Clock" };
  if (check.result === "fail") return { label: "DARK · UNVERIFIED", tone: "border-crimson bg-crimson/12 text-crimson", detail: check.detail };
  if (check.result === "pass") return { label: "VERIFIED", tone: "border-emerald bg-emerald/12 text-emerald-hi", detail: check.detail };
  return { label: "UNCHECKED", tone: "border-amber text-amber", detail: check.detail };
}

export function HerdWirePanel({ frame }: { frame: Frame }) {
  const paid = frame.records.find((r): r is Decision => r.type === "decision" && !!r.x402);
  const source = publisher(frame.rulings);
  const sourceName = frame.rulings[0]?.item.source;

  return (
    <article className="panel col-span-12 flex flex-col lg:col-span-6">
      <SectionHead n="01" title="TRADER HERD & x402 WIRE">
        <span className="label">
          trips at ≥{frame.rules.herdMin} agents · ≥{frame.rules.herdShareBps / 100}% bound value · {frame.rules.herdWindow} s
        </span>
      </SectionHead>

      {/* The wire: the latest headline an agent paid Herald for, over x402 on Hedera. */}
      <div className="border-b border-hairline bg-raised px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label text-emerald-hi">x402 wire</span>
          <span className="rounded-xs border border-emerald/50 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-hi">0.001 HBAR / READ</span>
          <span className={`rounded-xs border px-2 py-0.5 font-mono text-xs font-semibold ${source.tone}`} title={source.detail}>
            PUBLISHER{sourceName ? ` ${sourceName.toUpperCase()}` : ""} · {source.label}
          </span>
        </div>
        <p className="mt-2.5 text-[17px] leading-snug font-medium text-ink">
          {frame.headline ?? (paid ? `Herald item #${paid.basisItemIds.join(", #")}` : "No paid read in view yet")}
        </p>
        <p className="mt-1.5 font-mono text-xs text-mute">
          {paid?.x402 ? (
            <>
              last paid by {paid.agent} · <Out href={txUrl(paid.x402)}>{paid.x402}</Out>
            </>
          ) : (
            "each agent pays per read; the payment is a Hedera transaction"
          )}
          {source.label !== "NOT YET CHECKED" && <span className="block pt-1">provenance: {source.detail}</span>}
        </p>
      </div>

      <ul className="divide-y divide-hairline">
        {frame.agents.map((a) => {
          const refused = a.trade && a.decision && a.trade.at >= a.decision.at && statusOf(a.trade).tone === "refused";
          const action = refused ? "REFUSED" : (a.decision?.action.toUpperCase() ?? "—");
          const look = refused ? "border-crimson bg-crimson/15 text-crimson" : action === "SELL" ? "border-amber/70 text-amber" : action === "BUY" ? "border-emerald/70 text-emerald-hi" : "border-hairline text-mute";
          const amount = a.decision?.usd ?? a.decision?.usdc;
          return (
            <li key={a.key} className="grid grid-cols-[132px_1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3">
              <div className="min-w-0">
                <p className="truncate font-display text-[15px] font-semibold text-ink">{a.persona}</p>
                <p className="font-mono text-xs text-mute">{a.name}</p>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {a.vendor ? (
                    <span className="shrink-0 rounded-xs border border-hairline bg-raised px-1.5 py-0.5 font-mono text-xs text-metal" title={`${a.vendor.maker} · ${a.vendor.model}${a.vendor.host ? ` on ${a.vendor.host}` : ""}`}>
                      {a.vendor.maker} · {a.vendor.family}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-mute">no decision yet</span>
                  )}
                  <div className="relative h-1.5 flex-1 rounded-xs bg-hairline" title="Share of all value bound to the Clock">
                    <div className={`h-full rounded-xs ${a.heading === "idle" ? "bg-metal/70" : a.heading === "sell" ? "bg-amber" : "bg-emerald"}`} style={{ width: `${(a.share ?? 0) * 100}%` }} />
                  </div>
                  <span className="num w-10 shrink-0 text-right text-xs text-ink">{a.share === undefined ? "—" : `${Math.round(a.share * 100)}%`}</span>
                </div>
                <p className="mt-1 truncate text-[13px] text-mute" title={a.decision?.reason}>
                  {a.decision ? `“${a.decision.reason}”` : "Waiting for this agent's first decision on the Chronicle."}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`rounded-xs border px-2 py-0.5 font-mono text-xs font-semibold ${look}`}>{action}</span>
                {amount !== undefined && amount > 0 && <span className="num text-xs text-mute">{usd(amount)}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto border-t border-hairline px-5 py-3 font-mono text-xs leading-relaxed text-mute">
        Each rationale is the agent&apos;s own words, posted to the Chronicle topic on HCS before it trades. The bar is its vault&apos;s share of all value bound to the Clock.
      </p>
    </article>
  );
}
