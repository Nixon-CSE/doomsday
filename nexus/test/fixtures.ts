import { readFileSync } from "node:fs";
import type { Rules } from "../src/lib/hedera";
import { type RawRun, prepareRun } from "../src/lib/replay";

// The deployed Clock's rules (contracts/script/Deploy.s.sol), as Nexus reads them from the chain.
export const RULES: Rules = {
  herdMin: 3,
  herdShareBps: 5000,
  herdWindow: 60,
  pendingDuration: 180,
  maxMidnight: 900,
  relaxStep: 300,
  exitPaceBps: 1000,
  exitWindow: 300,
  judges: { a: "0xa", b: "0xb", c: "0xc" },
};

// The real saved runs the page bundles, read as recorded.
const load = (file: string): RawRun => ({ file, ...JSON.parse(readFileSync(new URL(`../../drills/runs/${file}`, import.meta.url), "utf8")) });
export const decoy = prepareRun("decoy", load("mirage-2026-12-04T17-11-52-312Z.json"));
export const drop = prepareRun("drop", load("collapse-2026-12-05T05-26-28-317Z.json"));
export const hbar = prepareRun("hbar2024", load("replay-2026-12-04T17-58-15-125Z.json"));
