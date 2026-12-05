/**
 * How the Chamber's shards swim, as plain arithmetic on typed arrays: no three.js and no DOM, so the
 * motion can be tested on its own (nexus/test/school.test.ts) and the render loop only draws.
 *
 * Each of the five flocks is one agent. An idle flock swims a slow loop around its own corner as a
 * school: every shard follows the same path a little behind the one ahead, so the flock reads as one
 * ribbon. A flock whose agent sold (or bought) inside the herd window pours into the current that runs
 * left (or right) through the middle of the tank; when several do, they share it, which is a herd.
 */
import type { Heading } from "./swarm";

export const HALF = { x: 9, y: 4.4, z: 3.6 }; // the tank's half extents
export const SPAN = HALF.x + 1.5; // a streaming shard wraps after this far along the current
export const FLOCKS = 5;

const unit = (x: number, y: number, z: number): readonly [number, number, number] => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
export const SELL = unit(-1, -0.16, 0.12);
export const BUY = unit(1, 0.16, -0.12);
export const currentOf = (h: Heading) => (h === "sell" ? SELL : h === "buy" ? BUY : undefined);

export interface School {
  count: number;
  pos: Float32Array;
  vel: Float32Array;
  flockOf: Uint8Array;
  seed: Float32Array;
  /** Where along its flock's ribbon a shard swims (0..1), and how far off the ribbon's spine. */
  phase: Float32Array;
  offset: Float32Array;
  homes: Float32Array;
}

export function createSchool(count: number, rand: () => number = Math.random): School {
  const s: School = {
    count,
    pos: new Float32Array(count * 3),
    vel: new Float32Array(count * 3),
    flockOf: new Uint8Array(count),
    seed: new Float32Array(count),
    phase: new Float32Array(count),
    offset: new Float32Array(count * 3),
    homes: new Float32Array(FLOCKS * 3),
  };
  for (let f = 0; f < FLOCKS; f++) s.homes.set([-6.4 + f * 3.2, (f % 2 ? 1 : -1) * 1.1, (f % 3) - 1], f * 3);
  const at = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    s.flockOf[i] = i % FLOCKS;
    s.seed[i] = rand() * 1000;
    s.phase[i] = rand();
    // A point in the unit ball, denser toward the middle.
    const [dx, dy, dz] = unit(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1 || 1e-3);
    const r = Math.cbrt(rand());
    s.offset.set([dx * r, dy * r, dz * r], i * 3);
    s.pos.set(ribbonPoint(s, i, 0, at), i * 3); // start on the ribbon, so the first frame is already a school
    s.vel.set([(rand() - 0.5) * 0.4, (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.4], i * 3);
  }
  return s;
}

/** Where shard i of an idle flock swims at time t: a loop around its corner, thickest mid-school. */
export function ribbonPoint(s: School, i: number, t: number, out: number[]): number[] {
  const f = s.flockOf[i] as number;
  const ph = s.phase[i] as number;
  const u = t * 0.32 - ph * 2.6 + f * 1.7;
  const girth = 0.2 + Math.sin(Math.PI * ph) * 0.75;
  out[0] = (s.homes[f * 3] as number) + Math.sin(u) * 2.3 + (s.offset[i * 3] as number) * girth;
  out[1] = (s.homes[f * 3 + 1] as number) + Math.sin(2 * u + f) * 1.15 + (s.offset[i * 3 + 1] as number) * girth;
  out[2] = (s.homes[f * 3 + 2] as number) + Math.cos(1.3 * u + f * 0.7) * 1.4 + (s.offset[i * 3 + 2] as number) * girth;
  return out;
}

const want = [0, 0, 0];

/**
 * Moves every shard one frame. `headings[f]` is flock f's agent; `dt` is the frame in seconds and
 * `pace` (0..1) is how fast the Clock lets the tank run: steering still settles at Midnight's pace 0,
 * but nothing moves.
 */
export function stepSchool(s: School, headings: readonly Heading[], t: number, dt: number, pace: number): void {
  const settle = 1 - Math.exp(-dt * 2.2);
  const k = dt * pace;
  const { pos, vel } = s;
  for (let i = 0; i < s.count; i++) {
    const j = i * 3;
    const sd = s.seed[i] as number;
    let x = pos[j] as number;
    let y = pos[j + 1] as number;
    let z = pos[j + 2] as number;
    // A wandering current everywhere in the tank, different for every shard.
    const nx = Math.sin(y * 0.8 + t * 0.31 + sd) + Math.cos(z * 1.2 - t * 0.23);
    const ny = Math.sin(z * 0.7 + t * 0.27 + sd * 0.5) + Math.cos(x * 0.9 + t * 0.19);
    const nz = Math.sin(x * 0.6 - t * 0.29) + Math.cos(y * 1.1 + t * 0.21 + sd);

    const dir = currentOf(headings[s.flockOf[i] as number] ?? "idle");
    if (!dir) {
      // Swim toward this shard's place on the ribbon.
      ribbonPoint(s, i, t, want);
      want[0] = ((want[0] as number) - x) * 1.5 + nx * 0.22;
      want[1] = ((want[1] as number) - y) * 1.5 + ny * 0.22;
      want[2] = ((want[2] as number) - z) * 1.5 + nz * 0.22;
      const l = Math.hypot(want[0], want[1], want[2]);
      if (l > 2.4) for (let a = 0; a < 3; a++) want[a] = ((want[a] as number) * 2.4) / l;
    } else {
      // Pour into the current: along it, pulled to its axis, turning around it like fish.
      const [dx, dy, dz] = dir;
      let along = x * dx + y * dy + z * dz;
      if (along > SPAN) {
        // Round again from the far end.
        x -= dx * 2 * SPAN;
        y -= dy * 2 * SPAN;
        z -= dz * 2 * SPAN;
        along -= 2 * SPAN;
      }
      const rx = x - dx * along;
      const ry = y - dy * along;
      const rz = z - dz * along;
      const r = Math.hypot(rx, ry, rz);
      const pull = r > 0.9 ? 1.3 : 0.25;
      // The swirl: the current's direction crossed with the way out from its axis.
      const cx = dy * rz - dz * ry;
      const cy = dz * rx - dx * rz;
      const cz = dx * ry - dy * rx;
      const cl = Math.hypot(cx, cy, cz) || 1;
      const speed = 3.4 + (sd % 1) * 0.8;
      want[0] = dx * speed - rx * pull + (cx / cl) * 0.9 + nx * 0.18;
      want[1] = dy * speed - ry * pull + (cy / cl) * 0.9 + ny * 0.18;
      want[2] = dz * speed - rz * pull + (cz / cl) * 0.9 + nz * 0.18;
    }

    const vx = (vel[j] as number) + ((want[0] as number) - (vel[j] as number)) * settle;
    let vy = (vel[j + 1] as number) + ((want[1] as number) - (vel[j + 1] as number)) * settle;
    let vz = (vel[j + 2] as number) + ((want[2] as number) - (vel[j + 2] as number)) * settle;
    x += vx * k;
    y += vy * k;
    z += vz * k;
    // Soft top, bottom, front and back: a shard that strays out is turned back in.
    if (Math.abs(y) > HALF.y) vy -= Math.sign(y) * 2 * dt;
    if (Math.abs(z) > HALF.z) vz -= Math.sign(z) * 2 * dt;
    pos[j] = x;
    pos[j + 1] = y;
    pos[j + 2] = z;
    vel[j] = vx;
    vel[j + 1] = vy;
    vel[j + 2] = vz;
  }
}

/** A streaming shard shrinks to nothing at the current's ends, so wrapping round never pops. */
export function edgeScale(s: School, i: number, heading: Heading): number {
  const dir = currentOf(heading);
  if (!dir) return 1;
  const run = Math.abs((s.pos[i * 3] as number) * dir[0] + (s.pos[i * 3 + 1] as number) * dir[1] + (s.pos[i * 3 + 2] as number) * dir[2]);
  const e = Math.min(1, Math.max(0, (SPAN - run) / 2.2));
  return e * e * (3 - 2 * e);
}

/**
 * Seconds to step for a frame. A frame's timestamp can predate the moment the loop started (or came
 * back to the tab): stepping backwards would turn every smoothing into an explosion, so never below 0,
 * and never more than a 20 fps frame.
 */
export const frameDt = (nowMs: number, lastMs: number): number => Math.min(0.05, Math.max(0, (nowMs - lastMs) / 1000));
