"use client";

import { useEffect, useState } from "react";
import { HASHSCAN, deployment, newestOn } from "@/lib/hedera";
import { TOPICS, type TopicKey, ago, ledgerLine } from "@/lib/ledger";

const EVERY_MS = 15_000; // the topics change at the pace of news and trades; this keeps the mirror node's load small

interface Newest {
  line: string;
  at: number;
  seq: number;
}

type Row = { state: "reading" } | { state: "failed" } | { state: "empty" } | { state: "ok"; newest: Newest };

/** The newest message we can read a line from; the Agent Kit's own audit lines are skipped. */
async function newestLine(key: TopicKey): Promise<Row> {
  for (const m of await newestOn(deployment.topics[key])) {
    const line = ledgerLine(key, m.body);
    if (line) return { state: "ok", newest: { line, at: m.at, seq: m.seq } };
  }
  return { state: "empty" };
}

/** What Doomsday has written to Hedera, newest message per topic, read live from the mirror node. */
export function Ledger() {
  const [rows, setRows] = useState<Record<TopicKey, Row>>(() => Object.fromEntries(TOPICS.map((t) => [t.key, { state: "reading" }])) as Record<TopicKey, Row>);
  const [nowS, setNowS] = useState(() => Date.now() / 1000);

  useEffect(() => {
    let live = true;
    const read = () =>
      void Promise.all(
        TOPICS.map(async (t) => [t.key, await newestLine(t.key).catch((): Row => ({ state: "failed" }))] as const),
      ).then((read) => {
        if (!live) return;
        // A failed read keeps the last good line rather than blanking it.
        setRows((prev) => Object.fromEntries(read.map(([k, r]) => [k, r.state === "failed" && prev[k].state === "ok" ? prev[k] : r])) as Record<TopicKey, Row>);
        setNowS(Date.now() / 1000);
      });
    read();
    const timer = setInterval(read, EVERY_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="pt-6">
      <p className="over-scene font-mono text-xs tracking-[0.2em] text-ink">WRITTEN TO HEDERA · LIVE</p>
      <p className="over-scene mt-1.5 text-[13px] text-mute">The newest message on each of the four HCS topics every step is logged to. Each opens on HashScan.</p>
      <ul className="smoke mt-4 divide-y divide-white/6 px-5">
        {TOPICS.map((t) => {
          const row = rows[t.key];
          return (
            <li key={t.key} className="py-3">
              <div className="flex items-baseline justify-between gap-3 font-mono text-[11px] tracking-[0.2em]">
                <span className="text-ink">{t.label}</span>
                <a
                  className="text-metal underline decoration-white/15 underline-offset-4 hover:text-emerald-hi"
                  href={`${HASHSCAN}/topic/${deployment.topics[t.key]}`}
                  target="_blank"
                  rel="noreferrer"
                  title={t.what}
                >
                  {deployment.topics[t.key]} ↗
                </a>
              </div>
              <p className="mt-1 font-serif text-[15px] leading-snug text-frost/90">
                {row.state === "ok"
                  ? row.newest.line
                  : row.state === "reading"
                    ? "Reading…"
                    : row.state === "empty"
                      ? "Nothing yet."
                      : "The mirror node didn't answer; trying again."}
              </p>
              {row.state === "ok" && (
                <p className="mt-0.5 font-mono text-[11px] text-mute">
                  message {row.newest.seq} · {ago(row.newest.at, nowS)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
