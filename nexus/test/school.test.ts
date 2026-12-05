import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BUY, FLOCKS, HALF, SELL, type School, createSchool, edgeScale, frameDt, stepSchool } from "../src/lib/school";
import type { Heading } from "../src/lib/swarm";

// A seeded generator, so a failure replays exactly.
function seeded(n: number) {
  let s = n;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
}

function run(school: School, headings: Heading[], seconds: number, dt = 1 / 60, from = 0): number {
  let t = from;
  for (let n = 0; n < seconds / dt; n++) {
    t += dt;
    stepSchool(school, headings, t, dt, 1);
  }
  return t;
}

/** Mean velocity of one flock, projected on a current. */
function flow(school: School, flock: number, dir: readonly number[]): number {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < school.count; i++) {
    if (school.flockOf[i] !== flock) continue;
    sum += (school.vel[i * 3] as number) * (dir[0] as number) + (school.vel[i * 3 + 1] as number) * (dir[1] as number) + (school.vel[i * 3 + 2] as number) * (dir[2] as number);
    n++;
  }
  return sum / n;
}

const idle: Heading[] = Array.from({ length: FLOCKS }, () => "idle");

describe("frameDt", () => {
  it("never steps backwards: a frame stamped before the loop started is a zero step", () => {
    assert.equal(frameDt(1000, 1016), 0);
  });

  it("caps a long gap (a background tab) at one 20 fps frame", () => {
    assert.equal(frameDt(60_000, 0), 0.05);
  });

  it("passes a normal frame through", () => {
    assert.ok(Math.abs(frameDt(1016, 1000) - 0.016) < 1e-9);
  });
});

describe("stepSchool", () => {
  it("keeps idle schools inside the tank for two minutes", () => {
    const school = createSchool(500, seeded(1));
    run(school, idle, 120);
    for (let i = 0; i < school.count; i++) {
      const [x, y, z] = [school.pos[i * 3], school.pos[i * 3 + 1], school.pos[i * 3 + 2]] as number[];
      assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `shard ${i} is not a number`);
      assert.ok(Math.abs(x as number) < HALF.x + 2 && Math.abs(y as number) < HALF.y + 2 && Math.abs(z as number) < HALF.z + 2, `shard ${i} left the tank`);
    }
  });

  it("pours a selling agent's flock into the sell current, and leaves the others swimming", () => {
    const school = createSchool(500, seeded(2));
    run(school, ["sell", "idle", "idle", "idle", "idle"], 4);
    assert.ok(flow(school, 0, SELL) > 2.5, `flock 0 flows ${flow(school, 0, SELL).toFixed(2)} along the sell current`);
    assert.ok(Math.abs(flow(school, 1, SELL)) < 1.5, "an idle flock doesn't join the current");
  });

  it("sends a buying agent's flock the other way", () => {
    const school = createSchool(500, seeded(3));
    run(school, ["idle", "buy", "idle", "idle", "idle"], 4);
    assert.ok(flow(school, 1, BUY) > 2.5);
  });

  it("keeps a herd in the tank as it streams round and round", () => {
    const school = createSchool(500, seeded(4));
    run(school, ["sell", "sell", "sell", "sell", "idle"], 60);
    for (let i = 0; i < school.count; i++) {
      assert.ok(Math.hypot(school.pos[i * 3] as number, school.pos[i * 3 + 1] as number, school.pos[i * 3 + 2] as number) < 16, `shard ${i} escaped`);
    }
  });

  it("moves nothing at Midnight's pace", () => {
    const school = createSchool(200, seeded(5));
    const before = school.pos.slice();
    stepSchool(school, ["sell", "sell", "sell", "sell", "sell"], 1, 1 / 60, 0);
    assert.deepEqual(school.pos, before);
  });

  it("stays calm through ragged frame times", () => {
    const school = createSchool(300, seeded(6));
    const rand = seeded(7);
    let t = 0;
    for (let n = 0; n < 3000; n++) {
      const dt = frameDt(rand() * 120, rand() * 60); // between 0 and the cap, often 0
      t += dt;
      stepSchool(school, n % 600 < 300 ? idle : ["sell", "buy", "sell", "idle", "buy"], t, dt, 1);
    }
    for (const v of school.pos) assert.ok(Number.isFinite(v) && Math.abs(v) < 16);
  });
});

describe("edgeScale", () => {
  it("is full size for idle shards and fades a streaming one at the current's end", () => {
    const school = createSchool(5, seeded(8));
    assert.equal(edgeScale(school, 0, "idle"), 1);
    school.pos.set([-SELL[0] * 50, 0, 0], 0);
    assert.equal(edgeScale(school, 0, "sell"), 0);
  });
});
