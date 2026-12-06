"use client";

import { useEffect, useState } from "react";
import { type ClockView, deployment, latestBlock, readClock, rulings, votesFor } from "@/lib/hedera";

const CLOCK_MS = 5_000;
const BLOCK_MS = 2_500;
const VERDICT_MS = 15_000;

export interface Live {
  clock?: ClockView;
  block?: { number: number; at: number };
  /** The newest hearing on this Clock and how its judges voted. */
  verdict?: { incursion: number; real: number; mirage: number };
  /** How long each first read took, in ms: the loader shows these. */
  took: { block?: number; clock?: number };
  /** True once a read has failed and none has succeeded since. */
  failing: boolean;
}

/** The handful of live readings the landing page shows, each polled at its own pace from the mirror node. */
export function useLive(): Live {
  const [live, setLive] = useState<Live>({ took: {}, failing: false });

  useEffect(() => {
    let alive = true;
    const started = performance.now();
    const set = (patch: (prev: Live) => Partial<Live>) => alive && setLive((prev) => ({ ...prev, ...patch(prev) }));

    const clock = () =>
      readClock().then(
        (c) => set((p) => ({ clock: c, failing: false, took: { ...p.took, clock: p.took.clock ?? Math.round(performance.now() - started) } })),
        () => set(() => ({ failing: true })),
      );
    const block = () =>
      latestBlock().then(
        (b) => set((p) => ({ block: b, took: { ...p.took, block: p.took.block ?? Math.round(performance.now() - started) } })),
        () => set(() => ({ failing: true })),
      );
    const verdict = async () => {
      try {
        const heard = (await rulings()).filter((r) => r.at >= deployment.deployedAt);
        const incursion = Math.max(0, ...heard.map((r) => Number(r.incursion)));
        if (incursion === 0) return;
        const votes = await votesFor(incursion);
        set(() => ({ verdict: { incursion, ...votes } }));
      } catch {
        // The verdict chip keeps its last reading; the Clock and block chips say if the mirror is down.
      }
    };

    void clock();
    void block();
    void verdict();
    const timers = [setInterval(clock, CLOCK_MS), setInterval(block, BLOCK_MS), setInterval(verdict, VERDICT_MS)];
    return () => {
      alive = false;
      for (const t of timers) clearInterval(t);
    };
  }, []);

  return live;
}

/** "00:56:18 UTC" from a consensus time in seconds. */
export const utc = (atS: number) => `${new Date(atS * 1000).toISOString().slice(11, 19)} UTC`;
