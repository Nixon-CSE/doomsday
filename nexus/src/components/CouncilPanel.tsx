import { type Gate, hearingOf } from "@/lib/council";
import type { Frame } from "@/lib/frame";
import { SectionHead } from "./ui";

const GATE: Record<Gate["result"], { word: string; look: string }> = {
  pass: { word: "PASS", look: "border-emerald bg-emerald/12 text-emerald-hi" },
  fail: { word: "FAIL", look: "border-crimson bg-crimson/12 text-crimson" },
  unknown: { word: "UNCHECKED", look: "border-amber/70 text-amber" },
  waiting: { word: "STANDBY", look: "border-hairline text-mute" },
};

const VOTE = {
  DECOY: "border-crimson bg-crimson text-void",
  REAL: "border-emerald bg-emerald text-void",
  ABSTAIN: "border-amber/70 text-amber",
  STANDBY: "border-hairline text-mute",
} as const;

const BANNER = {
  decoy: "border-crimson bg-crimson/14 text-crimson",
  real: "border-emerald bg-emerald/12 text-emerald-hi",
  open: "border-amber bg-amber/10 text-amber",
  idle: "border-hairline bg-raised text-metal",
} as const;

export function CouncilPanel({ frame }: { frame: Frame }) {
  const hearing = hearingOf(frame.rulings, frame.votes, frame.rules);
  return (
    <article className="panel col-span-12 flex flex-col lg:col-span-6">
      <SectionHead n="02" title="VERIFIER COUNCIL (2-OF-3 DETERMINISTIC)">
        <span className="label">{hearing.incursion ? `incursion #${hearing.incursion}` : "no incursion"}</span>
      </SectionHead>

      <div className="border-b border-hairline px-5 py-4">
        <p className="text-[13px] leading-relaxed text-mute">
          Each judge&apos;s model only restates the headline as checkable claims. Three checks in code decide the vote, and two matching votes bind the Clock. A judge can make a halt
          longer, never shorter.
        </p>
        {hearing.headline && (
          <p className="mt-2.5 text-[15px] leading-snug text-ink">
            <span className="font-mono text-xs text-mute">{hearing.headline.source} · </span>“{hearing.headline.title}”
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 divide-x divide-hairline border-b border-hairline">
        {hearing.seats.map((seat, i) => (
          <div key={seat.judge} className="flex min-w-0 flex-col gap-2 px-4 py-4">
            <span className="label">Judge {String.fromCharCode(65 + i)}</span>
            <p className="font-display text-[15px] leading-tight font-semibold text-ink">{seat.vendor ? `${seat.vendor.maker} · ${seat.vendor.family}` : "Awaiting a hearing"}</p>
            <p className="truncate font-mono text-xs text-mute" title={seat.vendor?.model}>
              {seat.vendor ? `${seat.vendor.model}${seat.vendor.host ? ` · ${seat.vendor.host}` : ""}` : "—"}
            </p>
            <p className="min-h-[2.5em] text-[13px] leading-snug text-ink/90" title={seat.note}>
              {seat.claim ? (
                <>
                  <span className="text-mute">claims </span>
                  {seat.claim}
                </>
              ) : seat.vote === "ABSTAIN" ? (
                <span className="text-amber">{seat.note ?? "no claims, no vote"}</span>
              ) : (
                <span className="text-mute">no claim extracted</span>
              )}
            </p>
            <span className={`w-fit rounded-xs border px-2 py-0.5 font-mono text-xs font-bold tracking-wide ${VOTE[seat.vote]}`}>{seat.vote}</span>
          </div>
        ))}
      </div>

      <ol className="grid grid-cols-3 gap-px border-b border-hairline bg-hairline">
        {hearing.gates.map((g, i) => (
          <li key={g.label} className="flex flex-col gap-1.5 bg-surface px-4 py-3.5" title={g.detail}>
            <span className="font-mono text-xs text-mute">GATE {i + 1}</span>
            <span className="text-[14px] leading-tight font-semibold text-ink">{g.label}</span>
            <span className={`w-fit rounded-xs border px-2 py-0.5 font-mono text-xs font-bold ${GATE[g.result].look}`}>{GATE[g.result].word}</span>
            <span className="line-clamp-2 text-xs leading-snug text-mute">{g.detail}</span>
          </li>
        ))}
      </ol>

      <div className={`m-4 mt-auto rounded-xs border px-4 py-3.5 ${BANNER[hearing.verdict.tone]}`} role="status">
        <p className="font-display text-lg leading-tight font-bold tracking-tight">{hearing.verdict.title}</p>
        <p className="mt-1 text-[13px] leading-snug text-ink/85">
          {hearing.verdict.detail}
          {frame.votes && hearing.incursion ? (
            <span className="num text-mute">
              {" "}
              · on-chain votes: {frame.votes.mirage} decoy, {frame.votes.real} real
            </span>
          ) : null}
        </p>
      </div>
    </article>
  );
}
