import type { Metadata } from "next";
import type { ReactNode } from "react";
import { REPO } from "@/components/landing/links";
import { Header } from "@/components/site/Header";
import { AGENTS } from "@/lib/agents";
import onchain from "@/onchain.json";

export const metadata: Metadata = {
  title: "Deployments · Doomsday",
  description: "Every contract, topic, token and transaction Doomsday has put on Hedera testnet and Base Sepolia, each linked to its explorer.",
};

const HASHSCAN = "https://hashscan.io/testnet";
const BASESCAN = "https://sepolia.basescan.org";
const hContract = (a: string) => `${HASHSCAN}/contract/${a}`;
const hAccount = (a: string) => `${HASHSCAN}/account/${a}`;
const bAddress = (a: string) => `${BASESCAN}/address/${a}`;
/** HashScan writes a Hedera transaction ID "0.0.1@171.5" as "0.0.1-171-5". */
const hederaTxId = (id: string) => {
  const [account, at] = id.split("@");
  return at ? `${account}-${at.replace(".", "-")}` : id;
};

const H = onchain.hedera;
const B = onchain.base;
const date = (s: number) => new Date(s * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
const agentName = (key: string) => AGENTS.find((a) => a.key === key.replace("VARIANT_", "").toLowerCase())?.persona ?? key;

type Row = { what: string; note?: string; value: string; href: string };

export default function DeploymentsPage() {
  const txCount = onchain.runs.reduce((n, r) => n + r.txs.length, 0) + B.setup.length;
  const hedera: Row[] = [
    { what: "The Clock", note: "Dawn → Dusk → Eclipse → Midnight; trips on a herd, takes the judges' votes", value: H.current.clock, href: hContract(H.current.clock) },
    ...Object.entries(H.current.bunkers)
      .sort(([a], [b]) => AGENTS.findIndex((x) => `VARIANT_${x.key.toUpperCase()}` === a) - AGENTS.findIndex((x) => `VARIANT_${x.key.toUpperCase()}` === b))
      .map(([key, address]) => ({ what: `Vault · ${agentName(key)}`, note: "the agent trades only through it; it asks the Clock first", value: address, href: hContract(address) })),
    { what: "Drill pool", note: `${H.pool.label} · ${H.pool.pool.contractId}`, value: H.current.pool, href: hContract(H.current.pool) },
    { what: "DUSD token", note: `the drill stablecoin · ${H.pool.dusd.tokenId}`, value: H.pool.dusd.address, href: `${HASHSCAN}/token/${H.pool.dusd.tokenId}` },
    { what: "SaucerSwap router", note: "SaucerSwap's own testnet deployment", value: H.current.router, href: hContract(H.current.router) },
    { what: "WHBAR", note: "wrapped HBAR, the pool's other side", value: H.current.risk, href: hContract(H.current.risk) },
    { what: "Operator", note: "deployed and funds the contracts", value: H.current.operator, href: hAccount(H.current.operator) },
  ];
  const topics: Row[] = [
    { what: "Chronicle", note: "every agent decision and trade", value: H.topics.chronicle, href: `${HASHSCAN}/topic/${H.topics.chronicle}` },
    { what: "Verdicts", note: "every judge's vote and reasons", value: H.topics.verdicts, href: `${HASHSCAN}/topic/${H.topics.verdicts}` },
    { what: "Herald log", note: "every headline sold over x402", value: H.topics.heraldLog, href: `${HASHSCAN}/topic/${H.topics.heraldLog}` },
    { what: "Port log", note: "every Base Sepolia suspend and restore", value: H.topics.portLog, href: `${HASHSCAN}/topic/${H.topics.portLog}` },
  ];
  const base: Row[] = [
    { what: "ClockGatedSwap", note: "swaps through Uniswap only with a fresh proof the Clock is at Dawn", value: B.gatedSwap, href: bAddress(B.gatedSwap) },
    ...B.accounts.flatMap((a) => [
      { what: `Bloxchain ${a.name}`, note: "the governed account an agent trades from", value: a.account, href: bAddress(a.account) },
      { what: `Agent wallet · ${a.name}`, note: "can sign only what the account's whitelist allows", value: a.agent, href: bAddress(a.agent) },
    ]),
    { what: "Attester", note: "signs the Clock's state, read from Hedera", value: B.attester, href: bAddress(B.attester) },
    { what: "Uniswap v3 pool", note: "dRISK / dUSD", value: B.pool, href: bAddress(B.pool) },
    { what: "dRISK token", value: B.tokens.risk, href: bAddress(B.tokens.risk) },
    { what: "dUSD token", value: B.tokens.usd, href: bAddress(B.tokens.usd) },
    { what: "Owner", value: B.owner, href: bAddress(B.owner) },
    { what: "Broadcaster", note: "submits the agents' signed actions", value: B.broadcaster, href: bAddress(B.broadcaster) },
    { what: "Uniswap SwapRouter02", note: "Uniswap's own deployment", value: B.uniswap.router, href: bAddress(B.uniswap.router) },
    { what: "Uniswap v3 factory", note: "Uniswap's own deployment", value: B.uniswap.factory, href: bAddress(B.uniswap.factory) },
  ];
  const superseded: Row[] = [
    { what: "CappedSwap (Base Sepolia)", note: "replaced by ClockGatedSwap", value: B.cappedSwap, href: bAddress(B.cappedSwap) },
    { what: "The Clock, v1", note: `deployed ${date(H.v1.deployedAt)}`, value: H.v1.clock, href: hContract(H.v1.clock) },
    ...Object.entries(H.v1.bunkers).map(([key, address]) => ({ what: `Vault v1 · ${agentName(key)}`, value: address, href: hContract(address) })),
    { what: "Pool, v1", note: "HBAR / USDC", value: H.v1.pool, href: hContract(H.v1.pool) },
  ];
  const poolTxs = [
    { label: "DUSD token created", url: `${HASHSCAN}/transaction/${hederaTxId(H.pool.dusd.createTx)}` },
    { label: "Drill pool created", url: `${HASHSCAN}/transaction/${H.pool.pool.createTx}` },
    ...H.pool.mints.map((tx, i) => ({ label: i ? "Liquidity deepened" : "Liquidity added", url: `${HASHSCAN}/transaction/${tx}` })),
  ];

  return (
    <>
      <Header state={undefined} block={undefined} />
      <main className="mx-auto max-w-[1280px] px-[4vw] pt-36 pb-32">
        <p className="eyebrow">On-chain · Hedera testnet and Base Sepolia</p>
        <h1 className="mt-4 font-serif text-5xl leading-[1.02] text-ink md:text-7xl">
          Every contract, topic and transaction. <em className="text-emerald-hi">Open any of them.</em>
        </h1>
        <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-mute">
          This page is generated when the site builds, from the saved deployment and run files in the repo
          (<Repo path="contracts/deployments" />, <Repo path="drills/runs" />, <Repo path="ports/bloxchain" />). No address is
          typed by hand. Each line opens on HashScan or BaseScan. {onchain.runs.length} recorded runs, {txCount} transactions.
        </p>

        <Section title="Hedera testnet" sub={`Live since ${date(H.current.deployedAt)} · `} file={`contracts/deployments/${H.current.file}`}>
          <Table rows={hedera} />
          <TxList title="Pool and token setup" txs={poolTxs} />
        </Section>

        <Section title="Hedera Consensus Service topics" sub="What every step writes to · " file="contracts/deployments/hcs-topics.json">
          <Table rows={topics} />
        </Section>

        <Section title="Base Sepolia · Bloxchain and Uniswap" sub="Agents on another chain, held by the Hedera Clock · " file={B.file}>
          <Table rows={base} />
          <TxList title={`Setup transactions (${B.setup.length})`} txs={B.setup} />
        </Section>

        <Section title="Recorded runs" sub="Newest first. Each run's file holds every step; the transactions it sent are below it · " file="drills/runs">
          <ol className="divide-y divide-white/6 border-y border-white/6">
            {onchain.runs.map((r) => (
              <li key={r.file} className="py-4">
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="num w-[150px] shrink-0 text-[12px] text-metal">{date(r.at)}</span>
                    <span className="w-[90px] shrink-0 font-mono text-[11px] tracking-[0.2em] text-emerald-hi uppercase">{r.kind}</span>
                    <span className="min-w-0 flex-1 text-[15px] text-frost">{r.what}</span>
                    <span className="font-mono text-[11px] text-mute">
                      {r.txs.length} tx <span className="inline-block transition-transform group-open:rotate-90">›</span>
                    </span>
                  </summary>
                  <div className="mt-3 pl-0 md:pl-[256px]">
                    <a className="font-mono text-[11px] text-metal underline decoration-white/15 underline-offset-4 hover:text-emerald-hi" href={`${REPO}/${r.folder}/${r.file}`} target="_blank" rel="noreferrer">
                      {r.folder}/{r.file} ↗
                    </a>
                    <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                      {r.txs.map((t) => (
                        <li key={t.hash}>
                          <Ext href={t.url}>
                            <span className="text-mute">{t.chain === "hedera" ? "HashScan" : "BaseScan"}</span> {short(t.hash)}
                          </Ext>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Superseded" sub="Replaced, kept here so every old link still has a home · " file="contracts/deployments/hedera-testnet-v1.json">
          <Table rows={superseded} muted />
        </Section>
      </main>
    </>
  );
}

const short = (h: string) => (h.length > 24 ? `${h.slice(0, 12)}…${h.slice(-8)}` : h);

function Repo({ path }: { path: string }) {
  return (
    <a className="font-mono text-[13px] text-metal underline decoration-white/15 underline-offset-4 hover:text-emerald-hi" href={`${REPO}/${path}`} target="_blank" rel="noreferrer">
      {path}
    </a>
  );
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="font-mono text-[12px] text-frost/90 underline decoration-white/10 underline-offset-4 hover:text-emerald-hi" href={href} target="_blank" rel="noreferrer">
      {children} ↗
    </a>
  );
}

function Section({ title, sub, file, children }: { title: string; sub: string; file: string; children: ReactNode }) {
  return (
    <section className="mt-20">
      <h2 className="font-serif text-3xl text-ink md:text-4xl">{title}</h2>
      <p className="mt-2 text-[13px] text-mute">
        {sub}
        <Repo path={file} />
      </p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Table({ rows, muted }: { rows: Row[]; muted?: boolean }) {
  return (
    <ul className={`divide-y divide-white/6 border-y border-white/6 ${muted ? "opacity-70" : ""}`}>
      {rows.map((r) => (
        <li key={`${r.what}${r.value}`} className="grid gap-1 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-baseline md:gap-6">
          <div className="min-w-0">
            <span className="text-[15px] text-ink">{r.what}</span>
            {r.note ? <span className="ml-3 text-[13px] text-mute">{r.note}</span> : null}
          </div>
          <a className="num break-all text-[12px] text-metal underline decoration-white/10 underline-offset-4 hover:text-emerald-hi" href={r.href} target="_blank" rel="noreferrer">
            {r.value} ↗
          </a>
        </li>
      ))}
    </ul>
  );
}

function TxList({ title, txs }: { title: string; txs: { label: string; url: string }[] }) {
  return (
    <details className="group mt-4">
      <summary className="cursor-pointer list-none font-mono text-[11px] tracking-[0.2em] text-metal uppercase hover:text-ink">
        <span className="inline-block transition-transform group-open:rotate-90">›</span> {title}
      </summary>
      <ul className="mt-3 grid gap-1.5">
        {txs.map((t) => (
          <li key={t.url} className="flex flex-wrap items-baseline gap-x-3 text-[13px]">
            <span className="text-frost/90">{t.label}</span>
            <Ext href={t.url}>{short(t.url.split("/").pop() ?? "")}</Ext>
          </li>
        ))}
      </ul>
    </details>
  );
}
