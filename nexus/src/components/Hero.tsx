import dynamic from "next/dynamic";
import { ClockFace } from "@/components/ClockFace";
import { type ClockView, HASHSCAN, deployment } from "@/lib/hedera";
import type { Hearing, Pulse, SwarmInput } from "@/lib/swarm";
import { DIAL_MINUTE, MEANING, countdown, pct } from "@/lib/words";

// three.js is most of the page's weight: load the tank after the type, so the state reads at once.
const Chamber = dynamic(() => import("@/components/Chamber").then((m) => m.Chamber), {
  ssr: false,
  loading: () => <div className="chamber" aria-hidden="true" />,
});

interface Props {
  clock: ClockView;
  swarm: SwarmInput;
  pulses: Pulse[];
  hearing: Hearing | undefined;
  votes: { real: number; mirage: number } | undefined;
  stale: boolean;
  nowS: number;
}

/** The first screen: the tank, the Clock's state in plain words, the herd as one number, and the latest hearing. */
export function Hero({ clock, swarm, pulses, hearing, votes, stale, nowS }: Props) {
  const minute = DIAL_MINUTE[clock.state];
  const time = minute === 60 ? "12:00" : `11:${minute}`;
  const trip = clock.rules.herdShareBps / 10_000;

  return (
    <section className="hero" data-state={clock.state} aria-label="Doomsday Clock, live">
      <Chamber input={swarm} pulses={pulses} />

      <div className="hero-overlay">
        <div className="readout">
          <div className="readout-line">
            <h1 key={clock.state} className="readout-big state-name">
              {clock.state}
            </h1>
            <p className="readout-label">
              <span>
                {time} · {MEANING[clock.state].split(":")[0]}
              </span>
              {MEANING[clock.state].includes(":") && <span className="soft">{MEANING[clock.state].split(":")[1]?.trim()}</span>}
              {clock.relaxesAt > nowS && <span className="soft">relaxes one step in {countdown(clock.relaxesAt, nowS)}</span>}
            </p>
          </div>
          <div className="readout-line">
            <p className="readout-big numeral" aria-label={`herd alignment ${swarm.alignment.toFixed(2)}`}>
              {swarm.alignment.toFixed(2)}
            </p>
            <p className="readout-label">
              <span>Herd alignment</span>
              <span className="soft">
                share of agent value moving one way, last {clock.rules.herdWindow} s · trips at {trip.toFixed(2)} with {clock.rules.herdMin} agents
              </span>
            </p>
          </div>
        </div>

        <div className="masthead">
          <p className="wordmark">DOOMSDAY</p>
          <p className="masthead-meta">
            Hedera testnet · drill · HBAR ${clock.usdPerHbar.toFixed(4)} on the{" "}
            <a href={`${HASHSCAN}/contract/${deployment.pool}`} target="_blank" rel="noreferrer">
              drill pool
            </a>
          </p>
          <p className="masthead-meta live" data-stale={stale}>
            <i aria-hidden="true" /> {stale ? "mirror node slow · last reading" : "live from the mirror node"}
          </p>
        </div>

        <div className="hearing">
          {hearing ? (
            <>
              <p className="hearing-head">
                <span className="eyebrow">Tribunal · Incursion #{hearing.incursion}</span>
                <span className="hearing-title">
                  “{hearing.headline.title}” <span className="soft">from {hearing.headline.source}</span>
                </span>
                {votes && (
                  <span className="hearing-votes">
                    {votes.mirage >= 2 ? "Mirage" : votes.real >= 2 ? "Real" : "Undecided"} · {votes.mirage} Mirage, {votes.real} Real on the Clock
                  </span>
                )}
              </p>
              <ol className="checks">
                {hearing.checks.map((c, i) => (
                  <li key={c.label} data-result={c.result}>
                    <span className="check-line">
                      <span className="idx">0{i + 1}</span> {c.label} — <strong>{c.word}</strong>
                    </span>
                    <span className="check-detail">{c.detail}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="hearing-head">
              <span className="eyebrow">Tribunal</span>
              <span className="hearing-title soft">No Incursion has been heard on this Clock yet.</span>
            </p>
          )}
        </div>

        <figure className="corner-dial" aria-label={`Doomsday Clock at ${time}: ${clock.state}`}>
          <ClockFace state={clock.state} />
          <figcaption>
            {clock.incursions} incursions · {pct(Math.max(clock.herd.sell.shareBps, clock.herd.buy.shareBps))} aligned
          </figcaption>
        </figure>

        <a className="scroll-cue" href="#herd">
          The herd, the Tribunal, the Chronicle
        </a>
      </div>
    </section>
  );
}
