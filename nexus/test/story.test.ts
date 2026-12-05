import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CHAPTERS, SHOTS, blend, lookAt, lookOf } from "../src/lib/look";
import { storyOf } from "../src/lib/story";
import { RULES, decoy } from "./fixtures";

describe("storyOf, the landing page's story from the 17:11 Mirage run", () => {
  const story = storyOf(decoy, RULES);

  it("tells the recorded headline and its first paid read", () => {
    assert.match(story.headline, /^Hedera consensus nodes halted/);
    assert.match(story.x402?.tx ?? "", /^0\.0\.\d+@\d+\.\d+$/);
  });

  it("has all five agents selling, quoted once per model family", () => {
    assert.equal(story.sellers, 5);
    assert.deepEqual(story.quotes.map((q) => q.vendor.family).sort(), ["GPT-OSS", "Gemini", "Qwen"]);
  });

  it("trips on the Clock's own numbers: 3 agents, 59.11%", () => {
    assert.equal(story.herd.agents, 3);
    assert.equal(story.herd.shareBps, 5911);
    assert.match(story.herd.tx, /^0x[0-9a-f]{64}$/);
  });

  it("counts no fill after the strike and four refusals, by the agents the Clock refused", () => {
    assert.deepEqual(story.tally, { fills: 0, refused: 4 });
    assert.deepEqual(story.refusedAgents, [0, 4, 1, 4]); // Alpha held, Epsilon, Beta, Epsilon sealed
  });

  it("reaches the MIRAGE verdict about 14 s after the strike, on the judges' own votes", () => {
    assert.equal(story.verdict?.verdict, "mirage");
    assert.ok(story.votes.mirage >= 2);
    assert.ok((story.verdict?.afterS ?? 0) > 10 && (story.verdict?.afterS ?? 0) < 20);
  });
});

describe("looks", () => {
  it("has a shot for every chapter, and holds a shot for the first half of its section", () => {
    const looks = CHAPTERS.map((c) => SHOTS[c]);
    assert.equal(looks.length, 6);
    assert.deepEqual(lookAt(looks, 2, 0.3), SHOTS.herd);
    assert.equal(lookAt(looks, 2, 1).gate, SHOTS.midnight.gate);
    assert.deepEqual(lookAt(looks, 9, 0.5), SHOTS.proof);
  });

  it("blends numbers smoothly and switches colour at the halfway point", () => {
    const half = blend(SHOTS.herd, SHOTS.midnight, 0.5);
    assert.equal(half.freeze, 0.5);
    assert.equal(blend(SHOTS.herd, SHOTS.midnight, 0.49).tint, "amber");
    assert.equal(half.tint, "crimson");
  });

  it("shows the live Clock: shut and frozen at Midnight, a crack at Eclipse, the real herd as the whirlpool", () => {
    const idle = ["idle", "idle", "idle", "idle", "idle"] as const;
    assert.equal(lookOf("Midnight", 0, [...idle]).gate, 1);
    assert.equal(lookOf("Eclipse", 0, [...idle]).crack, 1);
    const herd = lookOf("Dawn", 5911, ["sell", "idle", "sell", "sell", "idle"]);
    assert.ok(herd.drain > 0.59 && herd.drain < 0.7);
    assert.deepEqual(
      herd.streams.map((s) => s.tone),
      ["sell", "calm", "sell", "sell", "calm"],
    );
  });
});
