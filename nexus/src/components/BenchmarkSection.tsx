import { Out, REPO, SectionHead } from "./ui";

// The phase 7 campaign, as measured (README "Measured: the 2x2"; DECISIONS 023).
const CAMPAIGN = "drills/runs/campaign-2026-12-05T05-22-54-503Z.json";
const POLICIES = [
  {
    name: "Fixed 180s Pause",
    rule: "No council: every trip falls to paced exits after 180 s",
    fake: "0 / 24",
    real: "24 / 24",
    verdict: "The stampede resumes after 180 s: no fake dump was stopped.",
    best: false,
  },
  {
    name: "Always Halt 15m",
    rule: "Every trip freezes the market for 15 min",
    fake: "24 / 24",
    real: "0 / 24",
    verdict: "Stops every fake, and traps every legitimate exit for 15 min.",
    best: false,
  },
  {
    name: "Doomsday (Herd + Council)",
    rule: "15 min only on a 2-of-3 DECOY; otherwise Midnight 180 s, then paced exits",
    fake: "24 / 24",
    real: "24 / 24",
    verdict: "Every fake held for 15 min, no real story frozen, 180 s to paced exits on real news.",
    best: true,
  },
];

export function BenchmarkSection({ onReplay, canReplay }: { onReplay: () => void; canReplay: boolean }) {
  return (
    <section id="benchmark" className="mx-auto max-w-7xl px-6 pt-4 pb-16">
      <div className="panel">
        <SectionHead n="04" title="3-POLICY BENCHMARK">
          <span className="label">
            24 fake + 24 real headlines · live judges and agent prompts · <Out href={`${REPO}/${CAMPAIGN}`}>campaign run</Out>
          </span>
        </SectionHead>

        <div className="grid grid-cols-12 gap-4 p-5">
          <div className="col-span-12 grid grid-cols-1 gap-4 md:grid-cols-3 lg:col-span-9">
            {POLICIES.map((p) => (
              <div key={p.name} className={`flex flex-col gap-3 rounded-xs border p-4 ${p.best ? "border-emerald bg-emerald/8" : "border-hairline bg-raised"}`}>
                <div>
                  <p className={`font-display text-lg leading-tight font-bold tracking-tight ${p.best ? "text-emerald-hi" : "text-ink"}`}>{p.name}</p>
                  <p className="mt-1 text-[13px] leading-snug text-mute">{p.rule}</p>
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  <div className="rounded-xs border border-hairline bg-void/50 px-3 py-2">
                    <dt className="text-xs text-mute">Fake dumps stopped</dt>
                    <dd className={`kpi mt-1 ${p.fake === "24 / 24" ? "text-emerald-hi" : "text-crimson"}`}>{p.fake}</dd>
                  </div>
                  <div className="rounded-xs border border-hairline bg-void/50 px-3 py-2">
                    <dt className="text-xs text-mute">Real news left open</dt>
                    <dd className={`kpi mt-1 ${p.real === "24 / 24" ? "text-emerald-hi" : "text-crimson"}`}>{p.real}</dd>
                  </div>
                </dl>
                <p className="text-[13px] leading-snug text-ink/90">{p.verdict}</p>
              </div>
            ))}
            <div className="col-span-full grid gap-x-6 gap-y-2 text-[13px] leading-snug text-mute md:grid-cols-2">
              <p>
                <span className="text-ink">Fills, pre-trip vs after Midnight.</span> In the 4 Dec 17:11 Mirage run, 2 sells filled before the strike; after it, 0 risk-increasing
                fills, 4 trades refused by the Clock.
              </p>
              <p>
                <span className="text-ink">Read with the caveats.</span> Our fakes fail the source check by construction; the ledger check alone catches 8 of 24. Only 2 of 24 real
                stories were confirmed REAL; the other 22 kept the Clock&apos;s safe default. <Out href={`${REPO}/README.md#measured-the-2x2`}>All caveats</Out>
              </p>
            </div>
          </div>

          <aside className="col-span-12 flex flex-col gap-3 rounded-xs border border-amber/50 bg-amber/6 p-4 lg:col-span-3">
            <span className="label text-amber">HBAR April 2024 misread replay</span>
            <p className="font-display text-[17px] leading-snug font-semibold text-ink">A true post, read wrong: HBAR +106% in 11 hours, then back.</p>
            <p className="text-[13px] leading-snug text-mute">
              The HBAR Foundation&apos;s real post and Binance&apos;s real price path, replayed on our pool with the council off. 2 of 5 agents tried to buy on the post (1 filled), none chased the
              pump: no herd, so no halt. Doomsday stayed out of a true story.
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onReplay}
                disabled={!canReplay}
                className="rounded-xs border border-amber px-3 py-1.5 font-mono text-[13px] font-semibold text-amber transition-colors hover:bg-amber hover:text-void disabled:opacity-50"
              >
                Play the replay
              </button>
              <Out href={`${REPO}/docs/DEPLOYMENTS.md`} className="font-mono text-xs text-mute">
                write-up
              </Out>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
