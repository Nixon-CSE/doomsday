"use client";

import { useEffect, useState } from "react";
import { ClockFace } from "@/components/ClockFace";
import { LiveFeed } from "@/components/LiveFeed";
import { Meter } from "@/components/Meter";
import { Tribunal } from "@/components/Tribunal";
import { type ClockView, type Decision, HASHSCAN, type Ruling, type Trade, chronicle, deployment, readClock, rulings, votesFor } from "@/lib/hedera";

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

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      const [clock, verdicts, records] = await Promise.allSettled([readClock(), rulings(), chronicle()]);
      const since = (r: { at: number }) => r.at >= deployment.deployedAt;
      const heard = verdicts.status === "fulfilled" ? verdicts.value.filter(since) : undefined;
      const latest = heard && heard.length > 0 ? Math.max(...heard.map((r) => Number(r.incursion))) : 0;
      const votes = latest > 0 ? await votesFor(latest).catch(() => undefined) : undefined;
      if (!alive) return;
      // Keep the last good reading of anything that failed this round, and say so.
      setView((prev) => ({
        clock: clock.status === "fulfilled" ? clock.value : prev.clock,
        rulings: heard ?? prev.rulings,
        votes: votes ?? prev.votes,
        records: records.status === "fulfilled" ? records.value.filter(since).slice(0, 24) : prev.records,
        stale: [clock, verdicts, records].some((r) => r.status === "rejected"),
      }));
    };
    void poll();
    const polling = setInterval(() => void poll(), POLL_MS);
    const ticking = setInterval(() => setNowS(Date.now() / 1000), 1_000);
    return () => {
      alive = false;
      clearInterval(polling);
      clearInterval(ticking);
    };
  }, []);

  const { clock } = view;
  return (
    <main data-state={clock?.state ?? "Dawn"}>
      <header className="top">
        <h1>
          DOOMSDAY <span className="plain">· the Doomsday Clock for AI stampedes</span>
        </h1>
        <p className="where">
          Hedera testnet · drill
          {clock && (
            <>
              {" "}
              · HBAR ${clock.usdPerHbar.toFixed(4)} on the{" "}
              <a href={`${HASHSCAN}/contract/${deployment.pool}`} target="_blank" rel="noreferrer">
                drill pool
              </a>
            </>
          )}
          {view.stale && <span className="stale"> · mirror node slow, showing the last reading</span>}
        </p>
      </header>

      {clock ? (
        <div className="grid">
          <section className="panel clock-panel" aria-label="Doomsday Clock">
            <ClockFace state={clock.state} relaxesAt={clock.relaxesAt} nowS={nowS} />
          </section>
          <Meter clock={clock} />
          <Tribunal rulings={view.rulings} votes={view.votes} />
          <LiveFeed records={view.records} />
        </div>
      ) : (
        <p className="loading">Reading the Clock from Hedera testnet…</p>
      )}

      <footer>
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
          topics. Prices are in DUSD, the drill dollar ({deployment.stable.tokenId}). Nothing here is simulated, and nothing can trade from this page.
        </p>
      </footer>
    </main>
  );
}
