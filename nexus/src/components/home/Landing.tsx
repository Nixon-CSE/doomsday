"use client";

import Link from "next/link";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { REPO, txUrl } from "@/components/landing/links";
import { gsapReady, useReveal } from "@/components/landing/motion";
import { GITHUB, Magnetic } from "@/components/site/Header";
import type { Live } from "@/components/site/useLive";
import { HASHSCAN, deployment } from "@/lib/hedera";
import { MEANING } from "@/lib/words";
import campaign from "@/campaign.json";

const BASESCAN = "https://sepolia.basescan.org";

function Head({ n, label, children }: { n: string; label: string; children: ReactNode }) {
  return (
    <header className="mb-[8vh]">
      <p className="eyebrow flex items-center gap-4">
        <span className="text-emerald-hi">{n}</span>
        {label}
      </p>
      <div className="engraved mt-5 max-w-[1400px]" />
      <h2 data-split="lines" className="forged mt-10 max-w-[18ch] font-serif text-[clamp(40px,5.4vw,92px)] leading-[0.98] tracking-[-0.02em]">
        {children}
      </h2>
    </header>
  );
}

function Problem() {
  return (
    <section id="problem" className="relative mx-auto max-w-[1600px] px-[6vw] py-[16vh]">
      <Head n="01" label="The problem">
        One fake headline. Every agent sells at once.
      </Head>
      <div className="grid items-end gap-14 md:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="font-serif text-[clamp(120px,19vw,320px)] leading-[0.8] tracking-[-0.04em] text-ink">
            <span data-count="400">400</span>
          </p>
          <p className="eyebrow mt-6 max-w-[40ch] leading-relaxed">LLM-calibrated agents in a simulated market. One fake headline crashed it in every run.</p>
        </div>
        <div className="space-y-6 text-[clamp(16px,1.2vw,19px)] leading-relaxed text-steel/85" data-rise>
          <p>
            AI traders read the same feeds, so they make the same mistake at the same moment. In October 2026 researchers showed the crash, and that the exchange&apos;s
            price-only pause never fired.
          </p>
          <p>Hedera has seen a small version: HBAR roughly doubled intraday on a misread &ldquo;BlackRock&rdquo; post on 23 April 2024, then fell back.</p>
          <p className="flex flex-wrap gap-3 pt-2 font-mono text-[11px] tracking-[0.12em]">
            <Cite href="https://arxiv.org/abs/2609.19705">arXiv 2609.19705</Cite>
            <Cite href="https://arxiv.org/abs/2610.26438">arXiv 2610.26438</Cite>
          </p>
        </div>
      </div>
    </section>
  );
}

function Cite({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="border border-white/10 px-3.5 py-1.5 text-mute transition-colors duration-300 hover:border-emerald/50 hover:bg-emerald/8 hover:text-ink">
      {children} ↗
    </a>
  );
}

// The live run of 5 Dec 2026, 09:31 UTC: the times are from its trip and verdict transactions (README).
const STEPS = [
  { k: "Headline", t: "+0 s", title: "A fake headline hits the wire.", body: "The Herald serves it to five AI agents, who pay for each read with x402 on Hedera." },
  { k: "Herd", t: "", title: "Five agents decide to sell.", body: "Each decides alone, on three model families. They read the same story, so they reach the same answer." },
  { k: "Midnight", t: "+73 s", title: "The herd trips the Clock.", body: "Three or more agents holding half the value, rushing the same way within a minute: the Clock contract strikes Midnight, and every trade is refused in the vaults." },
  { k: "Judges", t: "", title: "Three AI judges check the story.", body: "Nemotron, gpt-oss and Qwen check its source, the other outlets and the ledger, and post their reasoning to HCS." },
  { k: "Held", t: "+94 s", title: "Two of three say fake. The halt holds.", body: "A MIRAGE verdict holds Midnight for 15 minutes. The judges can only make a halt stricter, never lift it." },
  { k: "Dawn", t: "", title: "The Clock steps back to Dawn.", body: "One state every 5 minutes: Eclipse, Dusk, Dawn. While it relaxes, exits are paced the same for everyone." },
] as const;

function How() {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gsap = gsapReady();
    const ctx = gsap.context(() => {
      gsap.fromTo(fill.current, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 60%", end: "bottom 60%", scrub: 0.6 } });
      for (const step of el.querySelectorAll<HTMLElement>("[data-step]")) {
        gsap.fromTo(step, { opacity: 0.22 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: step, start: "top 72%", end: "top 48%", scrub: 0.4 } });
      }
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="how" className="relative mx-auto max-w-[1600px] px-[6vw] py-[16vh]">
      <Head n="02" label="How it works">
        From headline to verdict in ninety-four seconds.
      </Head>
      <div ref={root} className="relative grid gap-0 md:grid-cols-[220px_1fr]">
        <p className="eyebrow mb-10 md:sticky md:top-32 md:self-start">
          The live run
          <br />
          <span className="text-steel">5 Dec 2026 · 09:31 UTC</span>
        </p>
        <ol className="relative border-l border-white/8 pl-[clamp(28px,4vw,64px)]">
          <div ref={fill} className="absolute top-0 -left-px h-full w-px origin-top bg-gradient-to-b from-emerald-hi via-emerald to-crimson shadow-[0_0_12px_rgba(52,211,153,0.6)]" />
          {STEPS.map((s, i) => (
            <li key={s.k} data-step className="relative grid gap-4 pb-[9vh] last:pb-0 md:grid-cols-[160px_1fr]">
              <span
                className={`absolute top-2 -left-[calc(clamp(28px,4vw,64px)+5px)] size-[9px] rounded-full border ${s.k === "Midnight" || s.k === "Held" ? "border-crimson bg-crimson/30" : "border-emerald-hi bg-emerald/30"}`}
              />
              <div className="font-mono text-[11px] tracking-[0.2em] uppercase">
                <span className="text-mute">0{i + 1} · </span>
                <span className={s.k === "Midnight" || s.k === "Held" ? "text-crimson" : "text-emerald-hi"}>{s.k}</span>
                {s.t && <span className="mt-1 block text-steel">{s.t}</span>}
              </div>
              <div>
                <h3 className="font-serif text-[clamp(28px,2.8vw,46px)] leading-[1.05] tracking-[-0.01em] text-ink">{s.title}</h3>
                <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-steel/80">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PROOFS = [
  {
    n: "I",
    title: "The herd trips Midnight",
    body: "Five AI agents sell on a fake headline, and the Clock halts them. Live system, 5 Dec 09:31 UTC.",
    tx: "0x1670c2f003dee82bb808d663b1760a0655fc18481d5003208aa851aef5a1afdb",
    href: txUrl("0x1670c2f003dee82bb808d663b1760a0655fc18481d5003208aa851aef5a1afdb"),
    where: "HashScan",
  },
  {
    n: "II",
    title: "The judges rule it fake",
    body: "Three judges on three model families vote MIRAGE, and the halt is held.",
    tx: "0x67482e9eb01100053a8aab18e537c7e1b47ee466da746833df1b98e8b294d7b1",
    href: txUrl("0x67482e9eb01100053a8aab18e537c7e1b47ee466da746833df1b98e8b294d7b1"),
    where: "HashScan",
  },
  {
    n: "III",
    title: "The halt crosses chains",
    body: "22 s after a Hedera Midnight, an agent's swap on Base Sepolia is refused DawnExpired, before any watcher acts.",
    tx: "0x5695a60c2c85f729a81758646b147223f235e004b16011e956d25b47b08c2b7d",
    href: `${BASESCAN}/tx/0x5695a60c2c85f729a81758646b147223f235e004b16011e956d25b47b08c2b7d`,
    where: "BaseScan",
  },
] as const;

function Proof() {
  return (
    <section id="proof" className="relative mx-auto max-w-[1600px] px-[6vw] py-[16vh]">
      <Head n="03" label="Proof">
        Three transactions. Open any of them.
      </Head>
      <div className="grid gap-5 md:grid-cols-3">
        {PROOFS.map((p, i) => (
          <a
            key={p.n}
            href={p.href}
            target="_blank"
            rel="noreferrer"
            data-rise={i * 0.1}
            className="plate group block overflow-hidden p-8 transition-transform duration-700 [transition-timing-function:cubic-bezier(.16,1,.3,1)] hover:-translate-y-1.5"
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
              e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
            }}
          >
            <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 [background:radial-gradient(380px_circle_at_var(--mx)_var(--my),rgba(52,211,153,0.12),transparent_60%)]" />
            <div className="relative flex items-baseline justify-between">
              <span className="font-serif text-5xl text-white/20 italic">{p.n}</span>
              <span className="font-mono text-[10px] tracking-[0.22em] text-mute uppercase transition-colors group-hover:text-emerald-hi">{p.where} ↗</span>
            </div>
            <h3 className="relative mt-14 font-serif text-[32px] leading-[1.05] text-ink">{p.title}</h3>
            <p className="relative mt-4 text-[15px] leading-relaxed text-steel/75">{p.body}</p>
            <p className="relative mt-8 truncate border-t border-white/6 pt-4 font-mono text-[11px] text-mute">
              {p.tx.slice(0, 10)}…{p.tx.slice(-8)}
            </p>
          </a>
        ))}
      </div>
      <p className="mt-10 max-w-[70ch] text-[15px] leading-relaxed text-mute" data-rise>
        Every step is also written to Hedera: the headlines, the agents&apos; decisions, the judges&apos; reasoning and each halt on Base, on four HCS topics.{" "}
        <Link href="/live" className="text-steel underline decoration-white/20 underline-offset-4 hover:text-emerald-hi">
          Read them live
        </Link>
        .
      </p>
    </section>
  );
}

function Measured() {
  const { table, fakes, reals } = campaign.summary;
  const rows = [
    { name: "No Tribunal", note: "every trip falls to Eclipse after 180 s", r: table.noTribunal, measured: false },
    { name: "Always halt", note: "every trip freezes 15 min", r: table.alwaysHalt, measured: false },
    { name: "Doomsday", note: "15 min only on a 2-of-3 MIRAGE", r: table.doomsday, measured: true },
  ];
  const at = new Date(campaign.startedAt);
  return (
    <section id="measured" className="relative mx-auto max-w-[1600px] px-[6vw] py-[16vh]">
      <Head n="04" label="Measured">
        Stops the fakes. Leaves the real news open.
      </Head>
      <div className="plate overflow-x-auto" data-rise>
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="font-mono text-[10px] tracking-[0.2em] text-mute uppercase">
              <th className="px-8 pt-7 pb-5 font-normal" />
              <th className="px-8 pt-7 pb-5 font-normal">Fake news: dump stopped</th>
              <th className="px-8 pt-7 pb-5 font-normal">Real news: market left open</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className={`border-t border-white/6 ${row.measured ? "bg-emerald/[0.04]" : ""}`}>
                <th className="px-8 py-6 font-normal">
                  <span className={`block font-serif text-[26px] ${row.measured ? "text-ink" : "text-steel/70"}`}>{row.name}</span>
                  <span className="mt-1 block font-mono text-[11px] text-mute">
                    {row.note}
                    {row.measured ? " · measured" : " · by the Clock's rules, not measured"}
                  </span>
                </th>
                {[
                  [row.r.fakeDumpStopped, fakes],
                  [row.r.realLeftOpen, reals],
                ].map(([n, of], j) => (
                  <td key={j} className="px-8 py-6 font-mono text-[clamp(22px,2.4vw,36px)] tabular-nums">
                    <span className={n === of ? (row.measured ? "text-emerald-hi" : "text-steel/70") : "text-crimson/80"}>{n}</span>
                    <span className="text-mute"> / {of}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-10 grid gap-6 text-[15px] leading-relaxed text-steel/75 md:grid-cols-3" data-rise>
        <li>
          <span className="text-ink">Our fakes fail the source check by construction.</span> Drill-desk has no public feed. With the source check set aside, the ledger check alone catches{" "}
          {campaign.summary.tribunal.fakesMirageWithoutSource} of {fakes}.
        </li>
        <li>
          <span className="text-ink">Real news is rarely confirmed REAL:</span> {campaign.summary.tribunal.realsReal} of {reals}. The other {campaign.summary.tribunal.realsNoDecision} got no decision,
          which leaves the Clock&apos;s own 180-second default. None was wrongly frozen.
        </li>
        <li>
          <span className="text-ink">Off-chain, on {fakes + reals} headlines,</span> with the live judge and agent code and all three judges answering. Run of {at.toUTCString().slice(5, 22)} UTC:{" "}
          <a href={`${REPO}/drills/runs/${campaign.file}`} target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-4 hover:text-emerald-hi">
            the saved run
          </a>
          .
        </li>
      </ul>
    </section>
  );
}

const STACK = [
  {
    name: "Hedera",
    role: "Where the Clock lives",
    body: "The Clock and the five agent vaults are contracts on Hedera testnet. Agents trade on SaucerSwap, pay per headline with x402, and every decision, vote and halt is an HCS message.",
    href: `${HASHSCAN}/contract/${deployment.clock}`,
    link: "The Clock on HashScan",
  },
  {
    name: "Bloxchain",
    role: "The halt on another chain",
    body: "An agent's Bloxchain account on Base Sepolia needs a fresh Dawn proof for every swap, and a watcher withdraws its trading rights at Midnight. Each halt is logged back on Hedera.",
    href: `${HASHSCAN}/topic/${deployment.topics.portLog}`,
    link: "The port log",
  },
  {
    name: "Uniswap",
    role: "Where Base agents trade",
    body: "On Base Sepolia the agents trade on Uniswap v3 through a Clock-gated swap: one pool, capped, output back to the account, and only at Dawn.",
    href: `${BASESCAN}/tx/0xad8047bcb8954615deec257a157f954b4e8f20bd161c0076e439486dce5f4097`,
    link: "An agent swap",
  },
] as const;

function BuiltOn() {
  return (
    <section id="built" className="relative mx-auto max-w-[1600px] px-[6vw] py-[16vh]">
      <Head n="05" label="Built on">
        Real chains, real contracts, real models.
      </Head>
      <div className="grid gap-px overflow-hidden rounded-[18px] border border-white/6 bg-white/6 md:grid-cols-3">
        {STACK.map((s, i) => (
          <div key={s.name} className="flex flex-col bg-[linear-gradient(180deg,#121517,#0b0d0e)] p-9" data-rise={i * 0.1}>
            <p className="eyebrow">{s.role}</p>
            <h3 className="mt-8 font-serif text-[44px] leading-none text-ink">{s.name}</h3>
            <p className="mt-6 flex-1 text-[15px] leading-relaxed text-steel/75">{s.body}</p>
            <a href={s.href} target="_blank" rel="noreferrer" className="mt-8 font-mono text-[11px] tracking-[0.16em] text-mute uppercase transition-colors hover:text-emerald-hi">
              {s.link} ↗
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

function Final({ live }: { live: Live }) {
  const state = live.clock?.state;
  return (
    <section className="relative overflow-hidden px-[6vw] py-[22vh] text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(16,185,129,0.12),transparent_70%)]" />
      <p className="eyebrow relative">Right now, on Hedera testnet</p>
      <h2 className="relative mt-8 font-serif text-[clamp(48px,7.5vw,128px)] leading-[0.95] tracking-[-0.025em]">
        <span className="forged">The Clock reads </span>
        <em className={`italic ${state === "Midnight" ? "text-crimson" : "energy"}`}>{state ?? "…"}</em>
      </h2>
      <p className="relative mt-6 text-[17px] text-steel/80">{state ? `${MEANING[state].charAt(0).toUpperCase()}${MEANING[state].slice(1)}.` : "Reading the Clock…"}</p>
      <div className="relative mt-12 flex flex-wrap items-center justify-center gap-4">
        <Magnetic>
          <Link href="/live" className="pill">
            <span className="size-1.5 rotate-45 animate-beacon bg-emerald-hi shadow-[0_0_10px_#34d399]" />
            Watch it live
            <span className="arrow">→</span>
          </Link>
        </Magnetic>
        <Magnetic>
          <Link href="/story" className="pill pill-quiet">
            Read the story
            <span className="arrow">→</span>
          </Link>
        </Magnetic>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-[1600px] px-[6vw] pb-12">
      <div className="engraved" />
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-6 font-mono text-[11px] tracking-[0.14em] text-mute">
        <span>DOOMSDAY · ETHGLOBAL AGENTIC MARKETS · DEC 2026</span>
        <span className="flex flex-wrap gap-6">
          <a href={GITHUB} target="_blank" rel="noreferrer" className="hover:text-ink">
            SOURCE ↗
          </a>
          <a href={`${REPO}/AI_USAGE.md`} target="_blank" rel="noreferrer" className="hover:text-ink">
            AI USE, DISCLOSED ↗
          </a>
          <span>Read-only · every number from Hedera testnet or a saved run</span>
        </span>
      </div>
    </footer>
  );
}

export function Landing({ live }: { live: Live }) {
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);
  return (
    <div ref={root}>
      <Problem />
      <How />
      <Proof />
      <Measured />
      <BuiltOn />
      <Final live={live} />
      <Footer />
    </div>
  );
}
