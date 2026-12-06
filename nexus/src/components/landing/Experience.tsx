"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Console, type DrillId, type ReplayInfo } from "@/components/landing/Console";
import { gsapReady } from "@/components/landing/motion";
import { Story } from "@/components/landing/Story";
import type { JudgeTone, RimLabel, Stage } from "@/components/pool/PoolScene";
import { SceneBoundary } from "@/components/pool/SceneBoundary";
import { Header } from "@/components/site/Header";
import { LOADER_MIN_MS, Loader } from "@/components/site/Loader";
import { AGENTS, agentKey } from "@/lib/agents";
import { type Hearing, hearingOf } from "@/lib/council";
import { type Frame, liveFrame, replayFrame } from "@/lib/frame";
import {
  type ClockView,
  type Decision,
  type Rules,
  type Ruling,
  type Trade,
  chronicle,
  deployment,
  latestBlock,
  readClock,
  readRules,
  rulings,
  rulingsBetween,
  votesFor,
} from "@/lib/hedera";
import { CHAPTERS, type Look, SHOTS, lookAt, lookOf } from "@/lib/look";
import { type RawRun, prepareRun, timeline, votesAt } from "@/lib/replay";
import { setSound, strike } from "@/lib/sound";
import { storyOf } from "@/lib/story";
import { statusOf } from "@/lib/words";
import replaysJson from "@/replays.json";
import chainJson from "@/chain.json";
import { type PortRun, type SpikeRun, chainOf } from "@/lib/chain";

const PoolScene = dynamic(() => import("@/components/pool/PoolScene"), { ssr: false });

const POLL_MS = 4_000;
const REPLAY_TICK_MS = 100;
/** If the mirror node doesn't answer, open the page anyway and say so. */
const BOOT_GIVE_UP_MS = 8_000;
/** The story's refusals spark a beat after the hatch lands, so the eye is on the rim when they do. */
const STORY_SPARK_DELAY_MS = 900;
/** How many polls ask the Verdicts topic for the story's rulings before the council shows it couldn't. */
const STORY_ASKS = 15;

const RUNS = Object.fromEntries(Object.entries(replaysJson as unknown as Record<DrillId, RawRun>).map(([id, raw]) => [id, prepareRun(id, raw)])) as Record<DrillId, ReturnType<typeof prepareRun>>;
const STORY_LOOKS: Look[] = CHAPTERS.map((c) => SHOTS[c]);
const CHAIN = { facts: chainOf(chainJson.run as PortRun, chainJson.spike as SpikeRun), file: chainJson.run.file };
const STORY_SECTIONS = CHAPTERS.map((c) => (c === "hero" ? "top" : c));
const MIDNIGHT_CHAPTER = CHAPTERS.indexOf("midnight");

/** Which half of the old single page this is: the recorded story (/story) or the live console (/live). */
export type Part = "story" | "live";

interface View {
  clock?: ClockView;
  rulings: Ruling[];
  votes?: { real: number; mirage: number };
  records: (Decision | Trade)[];
  block?: { number: number; at: number };
  stale: boolean;
  connected: boolean;
}

interface Playing {
  id: DrillId;
  startedMs: number;
  rulings: Ruling[];
}

const toneOf = (vote: Hearing["seats"][number]["vote"]): JudgeTone => ({
  tone: vote === "DECOY" ? "decoy" : vote === "REAL" ? "real" : vote === "ABSTAIN" ? "abstain" : "standby",
});

/** The pool scene with either the story's chapters or the live console over it. */
export function Experience({ part }: { part: Part }) {
  const sections = part === "story" ? STORY_SECTIONS : ["live"];
  const [view, setView] = useState<View>({ rulings: [], records: [], stale: false, connected: false });
  const [fetchedRules, setRules] = useState<Rules>();
  const [nowS, setNowS] = useState(() => Date.now() / 1000);
  const [minWait, setMinWait] = useState(true);
  const [gaveUp, setGaveUp] = useState(false);
  const [playing, setPlaying] = useState<Playing>();
  const [playMs, setPlayMs] = useState(0);
  const [storyRulings, setStoryRulings] = useState<Ruling[]>([]);
  const [active, setActive] = useState(0);
  const [sound, setSoundOn] = useState(false);
  // The Midnights this page has watched happen, from the first poll that saw each one.
  const midnights = useRef<[number, number][]>([]);
  const lenis = useRef<Lenis>(null);
  const stage = useRef<Stage>({ look: SHOTS.hero, sparks: [], onStrike: strike });
  const liveLook = useRef<Look>(SHOTS.proof);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      const [clock, verdicts, records, block] = await Promise.allSettled([readClock(), rulings(), chronicle(), latestBlock()]);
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
        ...(block.status === "fulfilled" ? { block: block.value } : prev.block ? { block: prev.block } : {}),
        stale: [clock, verdicts, records].some((r) => r.status === "rejected"),
        connected: prev.connected || [clock, verdicts, records].some((r) => r.status === "fulfilled"),
      }));
    };
    // What the judges said about the story's headline, from the Verdicts topic; asked again each poll until it answers.
    let storyHeard = false;
    let storyAsks = 0;
    const hearStory = () => {
      if (storyHeard || storyAsks++ >= STORY_ASKS) return;
      const decoy = RUNS.decoy;
      void rulingsBetween(decoy.startedAt, decoy.endS + 120).then(
        (r) => {
          if (!alive || r.length === 0) return;
          storyHeard = true;
          setStoryRulings(r);
        },
        () => undefined,
      );
    };
    void poll();
    hearStory();
    void readRules().then((r) => alive && setRules(r), () => undefined);
    const polling = setInterval(() => {
      void poll();
      hearStory();
    }, POLL_MS);
    const ticking = setInterval(() => setNowS(Date.now() / 1000), 1_000);
    const boot = setTimeout(() => setMinWait(false), LOADER_MIN_MS);
    const giveUp = setTimeout(() => setGaveUp(true), BOOT_GIVE_UP_MS);
    return () => {
      alive = false;
      clearInterval(polling);
      clearInterval(ticking);
      clearTimeout(boot);
      clearTimeout(giveUp);
    };
  }, []);

  const rules = fetchedRules ?? view.clock?.rules;
  const booted = !minWait && ((!!view.clock && !!rules) || gaveUp);

  // A replay advances on its own clock.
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
    playing && run && line ? { id: playing.id, file: run.file, progress: p / line.duration, skipping: line.skipping(p), ended: p >= line.duration } : undefined;

  const story = useMemo(() => (rules ? storyOf(RUNS.decoy, rules) : undefined), [rules]);
  const storyHearing = useMemo(() => (rules ? hearingOf(storyRulings, votesAt(RUNS.decoy, RUNS.decoy.endS), rules) : undefined), [rules, storyRulings]);
  const storyRef = useRef(story);
  storyRef.current = story;
  const liveHearing = useMemo(() => (frame ? hearingOf(frame.rulings, frame.votes, frame.rules) : undefined), [frame]);

  // The live section's look follows the Clock (or the replay) every time the frame changes.
  useEffect(() => {
    if (frame) liveLook.current = lookOf(frame.state, frame.herd.sell.shareBps ?? 0, frame.agents.map((a) => a.heading));
  }, [frame]);

  // Smooth scroll, and the scene's camera follows the scroll position on every tick.
  useEffect(() => {
    const gsap = gsapReady();
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smooth = new Lenis({ lerp: 0.085, smoothWheel: !reduced });
    lenis.current = smooth;
    smooth.stop();
    smooth.on("scroll", ScrollTrigger.update);
    let shown = -1;
    let sparked: ReturnType<typeof setTimeout> | undefined;
    const tick = (time: number) => {
      smooth.raf(time * 1000);
      const mid = window.innerHeight / 2;
      const nodes = sections.map((id) => document.getElementById(id));
      let index = 0;
      nodes.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= mid) index = i;
      });
      const box = nodes[index]?.getBoundingClientRect();
      const progress = box ? (mid - box.top) / box.height : 0;
      stage.current.look = lookAt(part === "story" ? STORY_LOOKS : [liveLook.current], index, progress);
      if (index !== shown) {
        // Entering Midnight from above replays the refusals the Clock made in the recorded run.
        if (part === "story" && index === MIDNIGHT_CHAPTER && shown < index) {
          clearTimeout(sparked);
          sparked = setTimeout(() => stage.current.sparks.push(...(storyRef.current?.refusedAgents ?? [])), STORY_SPARK_DELAY_MS);
        }
        shown = index;
        setActive(index);
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      clearTimeout(sparked);
      gsap.ticker.remove(tick);
      smooth.destroy();
      lenis.current = null;
    };
  }, []);

  useEffect(() => {
    if (booted) {
      lenis.current?.start();
      ScrollTrigger.refresh();
    }
  }, [booted]);

  // Live and replayed refusals spark at their channel, once each, while the live section is on screen.
  const seenRefusals = useRef(new Set<string>());
  const atLive = part === "live";
  useEffect(() => {
    if (!frame) return;
    for (const r of frame.records) {
      if (r.type !== "trade" || statusOf(r).tone !== "refused") continue;
      const key = `${frame.mode}:${r.agent}:${r.at}:${r.attempt ?? 0}`;
      if (seenRefusals.current.has(key)) continue;
      seenRefusals.current.add(key);
      const i = AGENTS.findIndex((a) => a.key === agentKey(r.agent));
      if (atLive && i >= 0) stage.current.sparks.push(i);
    }
  }, [frame, atLive]);

  const go = useCallback((id: string) => {
    const target = id === "top" ? 0 : `#${id}`;
    if (lenis.current) lenis.current.scrollTo(target, { duration: 1.8 });
    else document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const play = (id: DrillId) => {
    const r = RUNS[id];
    setPlayMs(0);
    setPlaying({ id, startedMs: Date.now(), rulings: [] });
    // What the judges posted during the run, read from HCS; the run file has their votes, not their reasons.
    void rulingsBetween(r.startedAt, r.endS + 120)
      .then((heard) => setPlaying((cur) => (cur?.id === id ? { ...cur, rulings: heard } : cur)))
      .catch(() => undefined);
    go("live");
  };

  // The rim labels: the story's agents in the story, the Clock's (or the replay's) at the live section.
  const chapter = CHAPTERS[active];
  const labels: RimLabel[] = AGENTS.map((a, i) => {
    if (!atLive) {
      if (chapter === "midnight" || chapter === "council")
        return { persona: a.persona, status: story?.refusedAgents.includes(i) ? "REFUSED" : "LOCKED", tone: story?.refusedAgents.includes(i) ? "refused" : "sell" };
      if (chapter === "herd") return { persona: a.persona, status: "SELL", tone: "sell" };
      return { persona: a.persona, status: "reading", tone: "calm" };
    }
    const agent = frame?.agents[i];
    // A refusal shows on the rim while it is news: inside the herd window.
    const recent = agent?.trade && frame && frame.nowS - agent.trade.at < frame.rules.herdWindow;
    const status = recent && agent.trade ? statusOf(agent.trade) : undefined;
    if (status?.tone === "refused") return { persona: a.persona, status: "REFUSED", tone: "refused" };
    if (agent?.heading === "sell" || agent?.heading === "buy") return { persona: a.persona, status: agent.heading.toUpperCase(), tone: agent.heading };
    // Idle: no trade inside the herd window, which is all the chain can say.
    return { persona: a.persona, status: "idle", tone: "calm" };
  });
  const judges = ((atLive ? liveHearing : storyHearing)?.seats ?? []).map((s) => toneOf(s.vote));

  const bound = view.clock?.bunkers.length ?? 0;
  const lines = [
    { label: "MIRROR NODE", value: "testnet.mirrornode.hedera.com", done: view.connected },
    { label: "CLOCK", ...(view.clock ? { value: `state() → ${view.clock.state.toUpperCase()}` } : {}), done: !!view.clock && !!rules },
    { label: "AGENT VAULTS", ...(bound > 0 ? { value: `${bound} of ${AGENTS.length} bound` } : {}), done: bound > 0 },
  ];

  return (
    <>
      <Loader show={!booted} lines={lines} state={view.clock?.state} veil />
      <SceneBoundary>
        <PoolScene stage={stage} labels={labels} judges={judges.length === 3 ? judges : [toneOf("STANDBY"), toneOf("STANDBY"), toneOf("STANDBY")]} />
      </SceneBoundary>
      <Header
        state={frame?.state}
        block={view.block}
        extra={
          <button
            type="button"
            onClick={() => {
              setSound(!sound);
              setSoundOn(!sound);
            }}
            aria-pressed={sound}
            aria-label={sound ? "Sound on" : "Sound off"}
            title="Sound for the strike, synthesised in your browser"
            className="hidden border border-white/10 bg-black/40 px-3.5 py-2 transition-colors duration-300 hover:border-emerald/50 font-mono text-[11px] tracking-[0.14em] whitespace-nowrap text-mute backdrop-blur-md hover:text-ink sm:inline-flex"
          >
            {sound ? "SOUND ON" : "SOUND OFF"}
          </button>
        }
      />
      <motion.main className="relative z-10" initial={{ opacity: 0 }} animate={booted ? { opacity: 1 } : {}} transition={{ duration: 1, delay: 0.5 }}>
        {part === "story" ? (
          <>
            <StoryIntro />
            {story && <Story story={story} chain={CHAIN} {...(storyHearing ? { hearing: storyHearing } : {})} />}
            <StoryEnd />
          </>
        ) : (
          <Console
            {...(frame ? { frame } : {})}
            {...(liveHearing ? { hearing: liveHearing } : {})}
            {...(replay ? { replay } : {})}
            canReplay={!!rules}
            stale={view.stale}
            gaveUp={gaveUp}
            onPlay={play}
            onLive={() => setPlaying(undefined)}
          />
        )}
      </motion.main>
    </>
  );
}

/** The story's first screen, over the pool. */
function StoryIntro() {
  return (
    <section id="top" data-shot className="relative flex h-screen flex-col justify-end px-[6vw] pb-[12vh]">
      <p className="eyebrow over-scene mb-6 flex items-center gap-4 text-emerald-hi!">
        <span className="h-px w-10 bg-emerald-hi/60" />
        The story · a recorded run
      </p>
      <h1 className="forged max-w-[14ch] [filter:drop-shadow(0_2px_18px_rgba(0,0,0,0.85))] font-serif text-[clamp(52px,7.4vw,132px)] leading-[0.92] tracking-[-0.025em]">
        Watch one stampede <em className="energy italic">end.</em>
      </h1>
      <p className="over-scene mt-7 max-w-[52ch] text-[clamp(16px,1.2vw,19px)] leading-relaxed text-steel/85">
        Six chapters replayed from a saved drill on Hedera testnet: the headline, the herd, Midnight, the judges, the other chain, and the proof.
      </p>
      <div className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2" aria-hidden>
        <span className="font-mono text-[11px] tracking-[0.3em] text-mute">SCROLL</span>
        <span className="h-10 w-px animate-cue bg-gradient-to-b from-emerald-hi to-transparent" />
      </div>
    </section>
  );
}

/** Where the story hands over to the live system. */
function StoryEnd() {
  return (
    <section className="relative flex min-h-[70vh] flex-col items-center justify-center px-[6vw] text-center">
      <p className="eyebrow over-scene">That was a recording</p>
      <h2 className="forged mt-6 [filter:drop-shadow(0_2px_18px_rgba(0,0,0,0.85))] font-serif text-[clamp(40px,5vw,84px)] leading-[0.98] tracking-[-0.02em]">
        The same Clock is running <em className="energy italic">now.</em>
      </h2>
      <Link href="/live" className="pill mt-10">
        <span className="size-1.5 rotate-45 animate-beacon bg-emerald-hi shadow-[0_0_10px_#34d399]" />
        Watch it live
        <span className="arrow">→</span>
      </Link>
    </section>
  );
}
