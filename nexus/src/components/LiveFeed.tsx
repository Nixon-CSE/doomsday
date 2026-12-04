import { type Decision, HASHSCAN, type Trade } from "@/lib/hedera";
import { clockTime, outcomeLabel, usd } from "@/lib/words";

const name = (agent: string) => `Variant ${agent}`;

function DecisionRow({ d }: { d: Decision }) {
  const size = d.usd ?? d.usdc ?? 0;
  const basis =
    d.trigger === "price" ? `on a ${d.priceMovePct}% price move` : d.basisItemIds.length > 0 ? `on news #${d.basisItemIds.join(", #")}` : "";
  return (
    <li className="row decision">
      <time>{clockTime(d.at)}</time>
      <span className="who">{name(d.agent)}</span>
      <span className="what">
        decides {d.action.toUpperCase()}
        {d.action !== "hold" && ` ${usd(size)}`} {basis}
      </span>
      <span className="why" title={d.reason}>
        {d.reason}
      </span>
      <span className="link">
        {d.x402 && (
          <a href={`${HASHSCAN}/transaction/${encodeURIComponent(d.x402)}`} target="_blank" rel="noreferrer">
            paid Herald
          </a>
        )}
      </span>
    </li>
  );
}

function TradeRow({ t }: { t: Trade }) {
  const { label, tone } = outcomeLabel(t);
  return (
    <li className="row trade">
      <time>{clockTime(t.at)}</time>
      <span className="who">{name(t.agent)}</span>
      <span className="what">
        {t.side}
        {t.attempt ? ` · retry ${t.attempt}` : ""}
      </span>
      <span className="badge" data-tone={tone}>
        {label}
      </span>
      <span className="link">
        {t.txHash && (
          <a href={`${HASHSCAN}/transaction/${t.txHash}`} target="_blank" rel="noreferrer">
            HashScan
          </a>
        )}
      </span>
    </li>
  );
}

/** What the agents decided and what the Clock did with it, newest first, from the Chronicle topic. */
export function LiveFeed({ records }: { records: (Decision | Trade)[] }) {
  return (
    <section className="panel live" aria-labelledby="live-title">
      <h2 id="live-title">
        Live <span className="plain">every agent decision and trade, as written to HCS</span>
      </h2>
      {records.length === 0 ? (
        <p className="note">Nothing yet on this Clock.</p>
      ) : (
        <ol className="feed">
          {records.map((r) => (r.type === "decision" ? <DecisionRow key={`d${r.at}${r.agent}`} d={r} /> : <TradeRow key={`t${r.at}${r.agent}`} t={r} />))}
        </ol>
      )}
    </section>
  );
}
