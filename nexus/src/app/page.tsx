"use client";

import { useEffect, useMemo, useState } from "react";
import { Hero } from "@/components/Hero";
import { LiveFeed } from "@/components/LiveFeed";
import { Meter } from "@/components/Meter";
import { Tribunal } from "@/components/Tribunal";
import { type ClockView, type Decision, HASHSCAN, type Ruling, type State, type Trade, chronicle, deployment, readClock, rulings, votesFor } from "@/lib/hedera";
import { latestHearing, pulsesSince, swarmInput } from "@/lib/swarm";

const POLL_MS = 4_000;

interface View {
  clock?: ClockView;
  rulings: Ruling[];
  votes?: { real: number; mirage: number };
  records: (Decision | Trade)[];
  stale: boolean;
}

export default function Nexus() {
  const [view, setView] = useState<View>({ rulings: [], records: [], stale: false });
  const [nowS, setNowS] = useState(() => Date.now() / 1000);
  const [openedAt] = useState(() => Date.now() / 1000);
  const [preview, setPreview] = useState<State>();

  useEffect(() => {
    let alive = true;
    let override: ((clock: ClockView) => ClockView) | undefined;
    // Development only, and never in a build: see lib/preview.ts.
    const ready =
      process.env.NODE_ENV === "production"
        ? Promise.resolve()
        : import("@/lib/preview").then(({ previewClock, previewState }) => {
            const state = previewState(window.location.search);
            if (!state || !alive) return;
            const since = Date.now() / 1000;
            setPreview(state);
            override = (clock) => previewClock(clock, state, Date.now() / 1000, since);
          });

    const poll = async () => {
      const [clock, verdicts, records] = await Promise.allSettled([readClock(), rulings(), chronicle()]);
      const since = (r: { at: number }) => r.at >= deployment.deployedAt;
      const heard = verdicts.status === "fulfilled" ? verdicts.value.filter(since) : undefined;
      const latest = heard && heard.length > 0 ? Math.max(...heard.map((r) => Number(r.incursion))) : 0;
      const votes = latest > 0 ? await votesFor(latest).catch(() => undefined) : undefined;
      if (!alive) return;
      // Keep the last good reading of anything that failed this round, and say so.
      setView((prev) => ({
        clock: clock.status === "fulfilled" ? (override?.(clock.value) ?? clock.value) : prev.clock,
        rulings: heard ?? prev.rulings,
        votes: votes ?? prev.votes,
        records: records.status === "fulfilled" ? records.value.filter(since).slice(0, 24) : prev.records,
        stale: [clock, verdicts, records].some((r) => r.status === "rejected"),
      }));
    };
    void ready.then(poll);
    const polling = setInterval(() => void poll(), POLL_MS);
    const ticking = setInterval(() => setNowS(Date.now() / 1000), 1_000);
    return () => {
      alive = false;
      clearInterval(polling);
      clearInterval(ticking);
    };
  }, []);

  const { clock } = view;
  const swarm = useMemo(() => (clock ? swarmInput(clock, nowS) : undefined), [clock, nowS]);
  const pulses = useMemo(() => pulsesSince(view.records, openedAt), [view.records, openedAt]);
  const hearing = useMemo(() => latestHearing(view.rulings), [view.rulings]);

  return (
    <main data-state={clock?.state ?? "Dawn"}>
      {process.env.NODE_ENV !== "production" && preview && (
        <p className="preview-banner" role="status">
          Dev preview · the Clock&apos;s state ({preview}) and the herd are set by ?preview, not read from Hedera
        </p>
      )}

      {clock && swarm ? (
        <>
          <Hero clock={clock} swarm={swarm} pulses={pulses} hearing={hearing} votes={view.votes} stale={view.stale} nowS={nowS} />
          <div className="chapters">
            <Meter clock={clock} flocks={swarm.flocks} />
            <Tribunal rulings={view.rulings} votes={view.votes} />
            <LiveFeed records={view.records} />
          </div>
        </>
      ) : (
        <div className="loading">
          <p className="wordmark">DOOMSDAY</p>
          <p>Reading the Clock from Hedera testnet…</p>
        </div>
      )}

      <footer className="colophon">
        <p>
          Every number on this page is read live from Hedera testnet&apos;s public mirror node: the{" "}
          <a href={`${HASHSCAN}/contract/${deployment.clock}`} target="_blank" rel="noreferrer">
            Clock contract
          </a>
          , the{" "}
          <a href={`${HASHSCAN}/topic/${deployment.topics.chronicle}`} target="_blank" rel="noreferrer">
            Chronicle
          </a>{" "}
          and{" "}
          <a href={`${HASHSCAN}/topic/${deployment.topics.verdicts}`} target="_blank" rel="noreferrer">
            Verdicts
          </a>{" "}
          topics. The tank moves only on that data: each flock is an agent, heading the way it last traded. Prices are in DUSD, the drill dollar (
          {deployment.stable.tokenId}). Nothing here is simulated, and nothing can trade from this page.
        </p>
      </footer>
    </main>
  );
}
