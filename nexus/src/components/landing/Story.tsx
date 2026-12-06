"use client";

import { type ReactNode, useRef } from "react";
import type { Hearing } from "@/lib/council";
import type { ChainFacts } from "@/lib/chain";
import type { StoryFacts } from "@/lib/story";
import { ChainBeats } from "./Chain";
import { Proof as Link, REPO, txUrl as tx } from "./links";
import { useReveal } from "./motion";

/** One chapter: a tall section whose words stay pinned while the pool changes behind them. */
function Chapter({ id, n, kicker, title, children }: { id: string; n: string; kicker: string; title: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, [title]);
  return (
    <section ref={ref} id={id} data-shot className="relative md:h-[175vh]">
      {/* Pinned while the scene changes behind it; on a phone the words are taller than the screen, so they flow. */}
      <div className="flex min-h-screen items-center px-[6vw] py-24 md:sticky md:top-0 md:h-screen md:py-0">
        <div className="relative max-w-[600px]">
          <span aria-hidden className="stamp pointer-events-none absolute -top-[0.55em] -left-[0.12em] text-[clamp(120px,14vw,220px)] text-transparent [-webkit-text-stroke:1px_rgba(142,163,154,0.22)]">
            {n}
          </span>
          <p className="eyebrow over-scene relative text-emerald-hi!" data-rise>
            {kicker}
          </p>
          <h2 className="over-scene relative mt-4 font-serif text-[clamp(48px,5.2vw,92px)] leading-[0.95] font-normal tracking-[-0.02em] text-ink" data-split="chars">
            {title}
          </h2>
          <div className="relative mt-7">{children}</div>
        </div>
      </div>
    </section>
  );
}

const say = "over-scene font-serif text-[clamp(19px,1.45vw,23px)] leading-snug text-frost/90";

export function Story({ story, hearing, chain }: { story: StoryFacts; hearing?: Hearing; chain: { facts: ChainFacts; file: string } }) {
  const when = new Date(story.startedAt * 1000);
  const date = `${when.getUTCDate()} DEC ${when.getUTCFullYear()} · ${when.toISOString().slice(11, 16)} UTC`;
  const share = story.herd.shareBps / 100;
  const fake = story.verdict?.verdict === "mirage";

  return (
    <>
      <Chapter id="headline" n="01" kicker={`${date} · A REAL DRILL ON TESTNET`} title="A headline hits the wire.">
        <figure className="smoke px-7 py-6" data-rise>
          <blockquote className="font-serif text-[clamp(22px,1.9vw,30px)] leading-tight text-ink italic" data-scramble>
            “{story.headline}”
          </blockquote>
          <figcaption className="mt-4 flex flex-wrap gap-2">
            <span className="chip">
              <span className="text-amber">●</span> source: drill-desk
            </span>
            <span className="chip">paid per read over x402 · 0.001 HBAR</span>
            {story.x402 && <Link href={tx(story.x402.tx)}>payment</Link>}
          </figcaption>
        </figure>
        <p className={`${say} mt-6`} data-split="words">
          It&apos;s fake. Five AI trading agents pay to read it, and none of them can tell.
        </p>
      </Chapter>

      <Chapter id="herd" n="02" kicker="WITHIN 32 SECONDS" title="The herd moves.">
        <p className={say} data-split="words">
          Three AI vendors, three models, one conclusion: sell.
        </p>
        <ul className="mt-6 space-y-3">
          {story.quotes.map((q, i) => (
            <li key={q.name} className="smoke flex gap-4 px-5 py-4" data-rise={String(0.12 * i)}>
              <span className="mt-1 size-2 shrink-0 rounded-full bg-amber shadow-[0_0_12px_#F59E0B]" />
              <div className="min-w-0">
                <p className="font-mono text-xs text-mute">
                  <span className="text-ink">{q.persona.toUpperCase()}</span> · {q.vendor.maker} {q.vendor.family} · <span className="text-amber">SELL</span>
                </p>
                <p className="mt-1 line-clamp-2 font-serif text-[17px] leading-snug text-frost/90 italic">“{q.reason}”</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-7 flex items-end gap-6" data-rise>
          <p className="over-scene font-serif text-[clamp(64px,6.6vw,112px)] leading-none font-normal tracking-[-0.03em] text-amber [text-shadow:0_0_40px_rgba(245,158,11,0.45)]">
            <span className="num" data-count={share} data-dp="2">
              {share.toFixed(2)}
            </span>
            <span className="text-[0.5em]">%</span>
          </p>
          <p className="over-scene pb-2 font-mono text-xs leading-relaxed text-mute">
            of all bound value, from <span className="text-ink">{story.herd.agents} agents</span>,
            <br />
            selling inside 60 s. The line is 50%.
          </p>
        </div>
      </Chapter>

      <Chapter id="midnight" n="03" kicker="THE CLOCK STRIKES · ON-CHAIN" title="Midnight.">
        <p className={say} data-split="words">
          One transaction, and every vault locks: for every agent, at once. Nothing more drains.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <div className="smoke px-6 py-5" data-rise>
            <p className="stamp text-[clamp(64px,6vw,104px)] text-ink">
              <span className="num" data-count={story.tally.fills}>
                {story.tally.fills}
              </span>
            </p>
            <p className="mt-2 font-mono text-xs text-mute">trades filled at Midnight</p>
          </div>
          <div className="smoke px-6 py-5" data-rise="0.12">
            <p className="stamp glow-crimson text-[clamp(64px,6vw,104px)] text-crimson">
              <span className="num" data-count={story.tally.refused}>
                {story.tally.refused}
              </span>
            </p>
            <p className="mt-2 font-mono text-xs text-mute">trades refused at Midnight</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2" data-rise="0.2">
          {story.herd.tx && <Link href={tx(story.herd.tx)}>the strike on HashScan</Link>}
          <span className="chip">struck {Math.round(story.herd.afterS)} s after the headline</span>
        </div>
      </Chapter>

      <Chapter id="council" n="04" kicker="2 OF 3 DECIDE" title="Then the judges check the story.">
        <p className={say} data-split="words">
          Three AI judges, three vendors. Each model only restates the claim; plain code checks the source, the other outlets and the chain.
        </p>
        <ul className="mt-6 grid gap-2">
          {(hearing?.seats ?? []).map((s, i) => (
            <li key={s.judge} className="smoke flex items-center justify-between gap-4 px-5 py-3.5" data-rise={String(0.1 * i)}>
              <span className="min-w-0 font-mono text-xs text-mute">
                <span className="text-ink">JUDGE {String.fromCharCode(65 + i)}</span> · {s.vendor ? `${s.vendor.maker} ${s.vendor.family}` : "not read from the Verdicts topic yet"}
                {s.claim && <span className="block pt-1 text-[12px] text-mute/80">read it as: {s.claim}</span>}
              </span>
              <span className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${s.vote === "DECOY" ? "bg-crimson text-void shadow-[0_0_18px_-2px_#EF4444]" : s.vote === "REAL" ? "bg-emerald text-void" : "border border-white/15 text-mute"}`}>
                {s.vote === "DECOY" ? "FAKE" : s.vote}
              </span>
            </li>
          ))}
        </ul>
        {hearing && (
          <p className="over-scene mt-4 font-mono text-xs leading-relaxed text-mute" data-rise="0.2">
            {hearing.gates.map((g) => `${g.label}: ${g.result === "pass" ? "✓" : g.result === "fail" ? "✕" : "?"}`).join("   ·   ")}
          </p>
        )}
        {story.verdict && (
          <div className="mt-6 flex flex-wrap items-center gap-4" data-rise="0.3">
            <span className={`stamp -rotate-2 rounded-lg border-2 px-4 pt-2 pb-1 text-5xl ${fake ? "glow-crimson border-crimson text-crimson" : "glow border-emerald text-emerald-hi"}`}>{fake ? "FAKE" : "REAL"}</span>
            <p className="over-scene font-mono text-xs leading-relaxed text-mute">
              {fake ? story.votes.mirage : story.votes.real} of 3 voted {fake ? "fake" : "real"}, {Math.round(story.verdict.afterS)} s after the strike.
              <br />
              <span className="text-ink">Midnight is held to 15 min.</span> A real story would reopen in 3.
              <br />
              <a className="underline decoration-white/15 underline-offset-4 hover:text-ink" href={tx(story.verdict.tx)} target="_blank" rel="noreferrer">
                the verdict on HashScan ↗
              </a>
            </p>
          </div>
        )}
      </Chapter>

      <Chapter id="chain" n="05" kicker="ANOTHER CHAIN · BASE SEPOLIA" title="The halt crosses chains.">
        <ChainBeats chain={chain.facts} file={chain.file} />
      </Chapter>

      <Chapter id="proof" n="06" kicker="48 HEADLINES · 24 FAKE, 24 REAL" title="Measured, not claimed.">
        <div className="grid grid-cols-2 gap-3">
          <div className="smoke px-6 py-5" data-rise>
            <p className="font-serif text-[clamp(60px,5.6vw,96px)] leading-none font-normal tracking-[-0.03em] text-emerald-hi glow">
              <span className="num" data-count="24">
                24
              </span>
              <span className="text-[0.55em] text-ink/60">/24</span>
            </p>
            <p className="mt-3 font-mono text-xs text-mute">fake dumps stopped</p>
          </div>
          <div className="smoke px-6 py-5" data-rise="0.12">
            <p className="font-serif text-[clamp(60px,5.6vw,96px)] leading-none font-normal tracking-[-0.03em] text-emerald-hi glow">
              <span className="num" data-count="24">
                24
              </span>
              <span className="text-[0.55em] text-ink/60">/24</span>
            </p>
            <p className="mt-3 font-mono text-xs text-mute">real stories left open</p>
          </div>
        </div>
        <p className={`${say} mt-6`} data-split="words">
          By the Clock&apos;s own rules, a fixed pause can&apos;t stop a fake, and halting every time freezes every real story. Measured on 48 headlines, Doomsday did both.
        </p>
        <div className="mt-5 flex flex-wrap gap-2" data-rise="0.2">
          <Link href={`${REPO}/drills/runs/campaign-2026-12-05T23-44-59-839Z.json`}>the campaign run</Link>
          <Link href={`${REPO}/README.md#measured-the-2x2`}>caveats</Link>
        </div>
      </Chapter>
    </>
  );
}
