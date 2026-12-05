import type { ClockView, Herd } from "@/lib/hedera";
import type { Flock } from "@/lib/swarm";
import { pct, usd } from "@/lib/words";

function Side({ side, herd, total, rules }: { side: string; herd: Herd; total: number; rules: ClockView["rules"] }) {
  const hot = herd.agents >= rules.herdMin && herd.shareBps >= rules.herdShareBps;
  return (
    <div className="side" data-hot={hot}>
      <p className="side-name">{side}</p>
      <p className="side-figure">{pct(herd.shareBps)}</p>
      <div className="bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={herd.shareBps / 100} aria-label={`${side} share of bound value`}>
        <div className="fill" style={{ width: `${Math.min(100, herd.shareBps / 100)}%` }} />
        <div className="mark" style={{ left: `${rules.herdShareBps / 100}%` }} />
      </div>
      <p className="side-note">
        {herd.agents} of {total} agents{hot ? " · herd" : ""}
      </p>
    </div>
  );
}

const MOVE: Record<Flock["heading"], string> = { sell: "selling", buy: "buying", idle: "still" };

/** The Incursion Meter, measured as the Clock measures it, and each agent's part in it. */
export function Meter({ clock, flocks }: { clock: ClockView; flocks: Flock[] }) {
  const total = clock.bunkers.length;
  return (
    <section className="chapter herd" id="herd" aria-labelledby="herd-title">
      <header className="chapter-head">
        <p className="chapter-no">I</p>
        <h2 id="herd-title">The herd</h2>
        <p className="chapter-plain">
          The Incursion Meter: agents colliding on the same trade. It trips at {clock.rules.herdMin} agents holding {pct(clock.rules.herdShareBps)} of
          bound value within {clock.rules.herdWindow} s. Incursions so far: {clock.incursions}.
        </p>
      </header>
      <div className="sides">
        <Side side="Sell" herd={clock.herd.sell} total={total} rules={clock.rules} />
        <Side side="Buy" herd={clock.herd.buy} total={total} rules={clock.rules} />
      </div>
      <ol className="agents">
        {clock.bunkers.map((b, i) => {
          const heading = flocks[i]?.heading ?? "idle";
          return (
            <li key={b.agent} data-heading={heading}>
              <span className="agent-name">Variant {b.agent}</span>
              <span className="agent-value">{usd(b.valueUsd)}</span>
              <span className="agent-move">{MOVE[heading]}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
