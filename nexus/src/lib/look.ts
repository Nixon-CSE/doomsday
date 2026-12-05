/**
 * What the Pool shows, as numbers the 3D scene eases toward. The page is one continuous shot: each
 * chapter of the story has a look, scrolling blends from one to the next, and the live section
 * takes its look from the Clock itself. Pure, so the mapping can be tested without a GPU.
 *
 * The metaphor: the pool is the market's liquidity; each agent pours through its channel on the
 * rim; a stampede is a whirlpool draining it; Midnight drops a steel hatch on the drain and the
 * surface freezes; paced exits lift the hatch a crack.
 */
import type { Heading } from "./frame";
import type { State } from "./states";

export type Tint = "emerald" | "amber" | "crimson";

export interface Look {
  /** Whirlpool strength, 0..1. */
  drain: number;
  /** How far the ice has spread from the rim to the centre, 0..1. */
  freeze: number;
  /** The hatch: 0 raised out of sight, 0.35 lowered in warning, 0.85 lifted a crack, 1 slammed shut. */
  gate: number;
  /** The fissure through the ice where paced exits trickle out, 0..1. */
  crack: number;
  /** The three judges rising from the floor, 0..1. */
  judges: number;
  /** The red sweep, 0..1. */
  alarm: number;
  tint: Tint;
  /** Each agent's stream, in AGENTS order: its strength and which way it flows. */
  streams: { power: number; tone: "calm" | "sell" | "buy" }[];
  /** Agents' labels on the rim, 0..1. */
  labels: number;
  camera: [number, number, number];
  target: [number, number, number];
}

const calm = (power = 0.18) => Array.from({ length: 5 }, () => ({ power, tone: "calm" as const }));
const selling = (power = 1) => Array.from({ length: 5 }, () => ({ power, tone: "sell" as const }));

export const CHAPTERS = ["hero", "headline", "herd", "midnight", "council", "chain", "proof"] as const;
export type Chapter = (typeof CHAPTERS)[number];

/** The story's shots, in scroll order. The pool sits right of centre so the words can sit left. */
export const SHOTS: Record<Chapter, Look> = {
  hero: { drain: 0.06, freeze: 0, gate: 0, crack: 0, judges: 0, alarm: 0, tint: "emerald", streams: calm(), labels: 0, camera: [-2.2, 7.4, 12.4], target: [-3.4, -0.6, 0] },
  headline: { drain: 0.12, freeze: 0, gate: 0, crack: 0, judges: 0, alarm: 0, tint: "emerald", streams: calm(0.3), labels: 0, camera: [-2.8, 5.2, 9.8], target: [-3.5, -0.2, 0] },
  herd: { drain: 1, freeze: 0, gate: 0.35, crack: 0, judges: 0, alarm: 0, tint: "amber", streams: selling(), labels: 1, camera: [-3.4, 5.0, 9.4], target: [-3.6, -0.6, 0] },
  midnight: { drain: 0.32, freeze: 1, gate: 1, crack: 0, judges: 0, alarm: 1, tint: "crimson", streams: selling(0), labels: 1, camera: [-2.8, 10.4, 7.6], target: [-3.4, -0.4, 0] },
  council: { drain: 0.32, freeze: 1, gate: 1, crack: 0, judges: 1, alarm: 0.25, tint: "crimson", streams: selling(0), labels: 0, camera: [-1.2, 4.6, 12.6], target: [-2.4, 1.2, -3] },
  // The pool stays frozen while the halt crosses to Base Sepolia; the camera pulls back and low.
  chain: { drain: 0.2, freeze: 1, gate: 1, crack: 0, judges: 0, alarm: 0.4, tint: "crimson", streams: selling(0), labels: 0, camera: [-4.6, 3.2, 13.8], target: [-2.8, 0.2, -1] },
  proof: { drain: 0.05, freeze: 0, gate: 0, crack: 0, judges: 0, alarm: 0, tint: "emerald", streams: calm(0.22), labels: 0, camera: [1.5, 10.5, 15.5], target: [-2.6, 0, -1] },
};

/** Where the live section looks from: the pool on the right, the console on the left. */
const LIVE_CAMERA: Pick<Look, "camera" | "target"> = { camera: [-2.0, 7.8, 11.6], target: [-4.0, -0.4, 0] };

/** The live Clock as a look: the herd's real share is the whirlpool, each agent's real side its stream. */
export function lookOf(state: State, herdShareBps: number, headings: Heading[]): Look {
  const streams = headings.map((h) => (h === "idle" ? { power: 0.14, tone: "calm" as const } : { power: 0.9, tone: h }));
  const drain = Math.min(1, herdShareBps / 10_000 + 0.04);
  switch (state) {
    case "Dawn":
      return { drain, freeze: 0, gate: 0, crack: 0, judges: 0, alarm: 0, tint: "emerald", streams, labels: 1, ...LIVE_CAMERA };
    case "Dusk":
      return { drain, freeze: 0, gate: 0.35, crack: 0, judges: 0, alarm: 0, tint: "amber", streams, labels: 1, ...LIVE_CAMERA };
    case "Eclipse":
      // Exits only, paced: the hatch lifts a crack and one thin emerald trickle gets through.
      return { drain: 0.2, freeze: 0.85, gate: 0.85, crack: 1, judges: 0, alarm: 0.15, tint: "amber", streams: streams.map((s) => ({ power: s.tone === "sell" ? 0.25 : 0, tone: "buy" as const })), labels: 1, ...LIVE_CAMERA };
    case "Midnight":
      return { drain: 0.32, freeze: 1, gate: 1, crack: 0, judges: 0, alarm: 0.7, tint: "crimson", streams: streams.map(() => ({ power: 0, tone: "sell" as const })), labels: 1, ...LIVE_CAMERA };
  }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** A look part way from a to b. Colours and tones switch at the halfway point. */
export function blend(a: Look, b: Look, t: number): Look {
  const k = Math.min(1, Math.max(0, t));
  return {
    drain: lerp(a.drain, b.drain, k),
    freeze: lerp(a.freeze, b.freeze, k),
    gate: lerp(a.gate, b.gate, k),
    crack: lerp(a.crack, b.crack, k),
    judges: lerp(a.judges, b.judges, k),
    alarm: lerp(a.alarm, b.alarm, k),
    tint: k < 0.5 ? a.tint : b.tint,
    streams: a.streams.map((s, i) => {
      const o = b.streams[i] ?? s;
      return { power: lerp(s.power, o.power, k), tone: k < 0.5 ? s.tone : o.tone };
    }),
    labels: lerp(a.labels, b.labels, k),
    camera: lerp3(a.camera, b.camera, k),
    target: lerp3(a.target, b.target, k),
  };
}

/**
 * The look for a scroll position: `index` is the section whose top has passed the middle of the
 * screen, `progress` how far through it the middle is. A shot holds for the first half of its
 * section, then eases into the next, so every chapter's words are read over a settled scene.
 */
export function lookAt(looks: Look[], index: number, progress: number): Look {
  const here = looks[Math.max(0, Math.min(looks.length - 1, index))] as Look;
  const next = looks[index + 1];
  if (!next) return here;
  const t = Math.min(1, Math.max(0, (progress - 0.5) / 0.5));
  return blend(here, next, t * t * (3 - 2 * t));
}
