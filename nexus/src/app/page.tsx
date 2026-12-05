"use client";

import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOOT_MS, BootLoader } from "@/components/BootLoader";
import { BenchmarkSection } from "@/components/BenchmarkSection";
import { CouncilPanel } from "@/components/CouncilPanel";
import { HashScanLedger } from "@/components/HashScanLedger";
import { HerdWirePanel } from "@/components/HerdWirePanel";
import { type DrillId, HeroSection, type ReplayInfo } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { Out } from "@/components/ui";
import { type Frame, liveFrame, replayFrame } from "@/lib/frame";
import { type ClockView, type Decision, HASHSCAN, type Rules, type Ruling, type Trade, chronicle, deployment, readClock, readRules, rulings, rulingsBetween, votesFor } from "@/lib/hedera";
import { type RawRun, prepareRun, timeline } from "@/lib/replay";
import replaysJson from "@/replays.json";

const POLL_MS = 4_000;
const REPLAY_TICK_MS = 100;
/** If the mirror node doesn't answer, open the page anyway and say so. */
const BOOT_GIVE_UP_MS = 8_000;

const RUNS = Object.fromEntries(Object.entries(replaysJson as unknown as Record<DrillId, RawRun>).map(([id, raw]) => [id, prepareRun(id, raw)]));

interface View {
  clock?: ClockView;
  rulings: Ruling[];
  votes?: { real: number; mirage: number };
  records: (Decision | Trade)[];
  stale: boolean;
  connected: boolean;
}

interface Playing {
  id: DrillId;
  startedMs: number;
  rulings: Ruling[];
}

export default function Nexus() {
  const [view, setView] = useState<View>({ rulings: [], records: [], stale: false, connected: false });
  const [rules, setRules] = useState<Rules>();
  const [nowS, setNowS] = useState(() => Date.now() / 1000);
  const [bootWait, setBootWait] = useState(true);
  const [gaveUp, setGaveUp] = useState(false);
  const [playing, setPlaying] = useState<Playing>();
  const [playMs, setPlayMs] = useState(0);
  // The Midnights this page has watched happen, from the first poll that saw each one.
  const midnights = useRef<[number, number][]>([]);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      const [clock, verdicts, records] = await Promise.allSettled([readClock(), rulings(), chronicle()]);
      const since = (r: { at: number }) => r.at >= deployment.deployedAt;
      const heard = verdicts.status === "fulfilled" ? verdicts.value.filter(since) : undefined;
      const latest = heard && heard.length > 0 ? Math.max(...heard.map((r) => Number(r.incursion))) : 0;
      const votes = latest > 0 ? await votesFor(latest).catch(() => undefined) : undefined;
      if (!alive) return;
      if (clock.status === "fulfilled") {
        const now = Date.now() / 1000;
        const open = midnights.current.at(-1);
        if (clock.value.state === "Midnight") {
          if (open && open[1] >= now - POLL_MS / 1000) open[1] = Math.max(clock.value.relaxesAt, now);
          else midnights.current.push([now, Math.max(clock.value.relaxesAt, now)]);
        }
      }
      // Keep the last good reading of anything that failed this round, and say so.
      setView((prev) => ({
        clock: clock.status === "fulfilled" ? clock.value : prev.clock,
        rulings: heard ?? prev.rulings,
        votes: votes ?? prev.votes,
        records: records.status === "fulfilled" ? records.value.filter(since).slice(0, 40) : prev.records,
        stale: [clock, verdicts, records].some((r) => r.status === "rejected"),
        connected: prev.connected || [clock, verdicts, records].some((r) => r.status === "fulfilled"),
      }));
    };
    void poll();
    void readRules().then((r) => alive && setRules(r), () => undefined);
    const polling = setInterval(() => void poll(), POLL_MS);
    const ticking = setInterval(() => setNowS(Date.now() / 1000), 1_000);
    const boot = setTimeout(() => setBootWait(false), BOOT_MS);
    const giveUp = setTimeout(() => setGaveUp(true), BOOT_GIVE_UP_MS);
    return () => {
      alive = false;
      clearInterval(polling);
      clearInterval(ticking);
      clearTimeout(boot);
      clearTimeout(giveUp);
    };
  }, []);

  // A replay advances on its own clock; the rules come from the chain, so wait for them.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setPlayMs(Date.now() - playing.startedMs), REPLAY_TICK_MS);
    return () => clearInterval(id);
  }, [playing]);

  const run = playing ? RUNS[playing.id] : undefined;
  const line = useMemo(() => (run && rules ? timeline(run, rules) : undefined), [run, rules]);
  const p = Math.min(playMs / 1000, line?.duration ?? 0);
  const runT = run && line ? line.toRun(p) : 0;

  const frame: Frame | undefined = useMemo(() => {
    if (run && rules && playing) return replayFrame(run, runT, rules, playing.rulings);
    return view.clock ? liveFrame({ clock: view.clock, rulings: view.rulings, records: view.records, ...(view.votes ? { votes: view.votes } : {}) }, nowS, midnights.current) : undefined;
  }, [run, rules, playing, runT, view, nowS]);

  const replay: ReplayInfo | undefined =
    playing && run && line
      ? { id: playing.id, file: run.file, runT: runT - run.startedAt, progress: p / line.duration, skipping: line.skipping(p), ended: p >= line.duration }
      : undefined;

  const play = (id: DrillId) => {
    const r = RUNS[id];
    if (!r) return;
    setPlayMs(0);
    setPlaying({ id, startedMs: Date.now(), rulings: [] });
    // What the judges posted during the run, read from HCS; the run file has their votes, not their reasons.
    void rulingsBetween(r.startedAt, r.endS + 120)
      .then((heard) => setPlaying((cur) => (cur?.id === id ? { ...cur, rulings: heard } : cur)))
      .catch(() => undefined);
    document.getElementById("live-clock")?.scrollIntoView({ behavior: "smooth" });
  };

  const booted = !bootWait && (!!view.clock || gaveUp);

  return (
    <>
      <BootLoader show={!booted} connected={view.connected} clockRead={!!view.clock} vaults={view.clock?.bunkers.length} />
      <Navbar state={frame?.state} mode={frame?.mode ?? "live"} stale={view.stale} />
      <motion.main
        className="pt-14"
        initial={{ opacity: 0, scale: 1.03 }}
        animate={booted ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.03 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <HeroSection frame={frame} replay={replay} canReplay={!!rules} onPlay={play} onReset={() => setPlaying(undefined)} stale={view.stale} />

        {frame ? (
          <>
            <section id="herd-council" className="mx-auto grid max-w-7xl grid-cols-12 gap-4 px-6 pt-4">
              <HerdWirePanel frame={frame} />
              <CouncilPanel frame={frame} />
            </section>
            <HashScanLedger frame={frame} />
          </>
        ) : (
          <p className="mx-auto max-w-7xl px-6 font-mono text-sm text-mute" role="status">
            {gaveUp ? "Hedera's mirror node hasn't answered yet. Nexus keeps asking every 4 s." : "Reading the Clock from Hedera testnet…"}
          </p>
        )}

        <BenchmarkSection onReplay={() => play("hbar2024")} canReplay={!!rules} />

        <footer className="border-t border-hairline">
          <p className="mx-auto max-w-7xl px-6 py-6 font-mono text-xs leading-relaxed text-mute">
            Live numbers are read in your browser from Hedera testnet&apos;s public mirror node: the <Out href={`${HASHSCAN}/contract/${deployment.clock}`}>Clock contract</Out>, the{" "}
            <Out href={`${HASHSCAN}/topic/${deployment.topics.chronicle}`}>Chronicle</Out> and <Out href={`${HASHSCAN}/topic/${deployment.topics.verdicts}`}>Verdicts</Out> topics.
            Replays play saved drill runs as recorded. Amounts are in DUSD, the drill dollar ({deployment.stable.tokenId}). Nothing here is simulated, and nothing can trade from this
            page.
          </p>
        </footer>
      </motion.main>
    </>
  );
}
