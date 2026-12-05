import type { Check, Ruling } from "@/lib/hedera";

const JUDGES = ["judge-a", "judge-b", "judge-c"];

const judgeName = (id: string) => `Judge ${id.slice(-1).toUpperCase()}`;
const modelName = (model: string) => model.split(":").slice(1).join(":").replace(/^openai\//, "");

/** The first failed check is the reason; otherwise what the checks found. */
function because(r: Ruling): string {
  if (!r.checks) return r.note ?? "no claims: no vote";
  const checks: Check[] = [r.checks.source, r.checks.onChain, r.checks.corroboration];
  const failed = checks.filter((c) => c.result === "fail");
  return (failed.length > 0 ? failed : checks).map((c) => c.detail).join(" · ");
}

/** The three judges' rulings on the latest Incursion, and what the Clock made of the votes. */
export function Tribunal({ rulings, votes }: { rulings: Ruling[]; votes: { real: number; mirage: number } | undefined }) {
  const latest = Math.max(0, ...rulings.map((r) => Number(r.incursion)));
  const forLatest = rulings.filter((r) => Number(r.incursion) === latest);

  return (
    <section className="chapter tribunal" id="tribunal" aria-labelledby="tribunal-title">
      <header className="chapter-head">
        <p className="chapter-no">II</p>
        <h2 id="tribunal-title">The Tribunal</h2>
        <p className="chapter-plain">Three judges on three model families read the headline behind a stampede. The checks are code; a Mirage holds the halt, and Real never ends one.</p>
      </header>
      {latest === 0 ? (
        <p className="note">No Incursion has been heard on this Clock yet.</p>
      ) : (
        <>
          <p className="note">
            Incursion #{latest}
            {forLatest[0] && <> · headline #{forLatest[0].item.seq} from {forLatest[0].item.source}: “{forLatest[0].item.title}”</>}
          </p>
          <ul className="judges">
            {JUDGES.map((id) => {
              const r = forLatest.find((x) => x.judge === id);
              const verdict = r ? (r.verdict ?? "no vote") : "pending…";
              return (
                <li key={id} data-verdict={r?.verdict ?? "none"}>
                  <span className="who">
                    {judgeName(id)} <span className="plain">{r ? modelName(r.model) : ""}</span>
                  </span>
                  <span className="verdict">{verdict.toUpperCase()}</span>
                  <span className="why">{r ? because(r) : ""}</span>
                </li>
              );
            })}
          </ul>
          {votes && (
            <p className="note">
              On the Clock: {votes.mirage} Mirage, {votes.real} Real. Two matching votes decide; Mirage holds the halt, Real never ends one.
            </p>
          )}
        </>
      )}
    </section>
  );
}
