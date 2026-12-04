import type { ClockView, Herd } from "@/lib/hedera";
import { pct } from "@/lib/words";

function Row({ side, herd, total, rules }: { side: string; herd: Herd; total: number; rules: ClockView["rules"] }) {
  const hot = herd.agents >= rules.herdMin && herd.shareBps >= rules.herdShareBps;
  return (
    <div className="meter-row" data-hot={hot}>
      <span className="side">{side}</span>
      <div className="bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={herd.shareBps / 100} aria-label={`${side} share of bound value`}>
        <div className="fill" style={{ width: `${Math.min(100, herd.shareBps / 100)}%` }} />
        <div className="mark" style={{ left: `${rules.herdShareBps / 100}%` }} />
      </div>
      <span className="figures">
        {herd.agents} of {total} agents · {pct(herd.shareBps)} value
      </span>
    </div>
  );
}

/** Agents moving the same way inside the herd window, measured as the Clock measures them. */
export function Meter({ clock }: { clock: ClockView }) {
  const total = clock.bunkers.length;
  return (
    <section className="panel meter" aria-labelledby="meter-title">
      <h2 id="meter-title">
        Incursion meter <span className="plain">agents colliding on the same trade</span>
      </h2>
      <Row side="sell" herd={clock.herd.sell} total={total} rules={clock.rules} />
      <Row side="buy" herd={clock.herd.buy} total={total} rules={clock.rules} />
      <p className="note">
        Trips at {clock.rules.herdMin} agents holding {pct(clock.rules.herdShareBps)} of bound value, within {clock.rules.herdWindow} s.
        Incursions so far: {clock.incursions}.
      </p>
    </section>
  );
}
