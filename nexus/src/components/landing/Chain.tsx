"use client";

import type { ChainFacts, Moment } from "@/lib/chain";
import { Proof as Link, REPO, txUrl as tx } from "./links";

const baseTx = (hash: string) => `https://sepolia.basescan.org/tx/${hash}`;
const plus = (s: number) => (s >= 60 ? `+${Math.round(s / 60)} min` : `+${s} s`);

/** One line of the timeline: when, after the Hedera strike, and what happened on which chain. */
function Beat({ at, chain, children, proofs = [] }: { at: string; chain: "HEDERA" | "BASE" | "HEDERA → BASE"; children: string; proofs?: { href: string; label: string }[] }) {
  return (
    <li className="smoke flex gap-4 px-5 py-3.5" data-rise>
      <span className="w-16 shrink-0 pt-0.5 font-mono text-xs text-ink">{at}</span>
      <div className="min-w-0">
        <p className="font-mono text-[11px] tracking-[0.2em] text-mute">{chain}</p>
        <p className="mt-0.5 font-serif text-[17px] leading-snug text-frost/90">{children}</p>
        {proofs.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {proofs.map((p) => (
              <Link key={p.href} href={p.href}>
                {p.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

const each = (moments: Moment[]) => moments.map((m) => ({ href: baseTx(m.tx), label: m.account }));
const first = (moments: Moment[]) => Math.min(...moments.map((m) => m.afterS));

export function ChainBeats({ chain, file }: { chain: ChainFacts; file: string }) {
  return (
    <>
      <p className="over-scene font-serif text-[clamp(19px,1.45vw,23px)] leading-snug text-frost/90" data-split="words">
        {`${chain.accounts} AI agents trade on Base Sepolia from Bloxchain accounts. They can't see Hedera: every swap must carry a 30-second proof that the Clock is at Dawn.`}
      </p>
      <ol className="mt-6 space-y-2">
        <Beat at="0 s" chain="HEDERA" proofs={[{ href: tx(chain.strike.tx), label: "the strike" }]}>
          The Clock strikes Midnight.
        </Beat>
        <Beat at={plus(chain.attesterStoppedAfterS)} chain="HEDERA → BASE">
          {`The attester stops vouching for Dawn. The agents' last proof runs out at ${plus(chain.proofRanOutAfterS)}.`}
        </Beat>
        <Beat at={plus(first(chain.expired))} chain="BASE" proofs={each(chain.expired)}>
          Both swap anyway, still holding their grants. Refused: the proof expired. Nobody had to act.
        </Beat>
        <Beat at={plus(first(chain.suspended))} chain="BASE" proofs={each(chain.suspended)}>
          The watcher withdraws their grants too: a second lock.
        </Beat>
        <Beat at={plus(first(chain.refused))} chain="BASE" proofs={each(chain.refused)}>
          Refused again, now by the account itself.
        </Beat>
        <Beat at={plus(chain.restoredAfterS)} chain="BASE" proofs={each(chain.settledAgain)}>
          Dawn on Hedera. Grants restored, a fresh proof, and both trade again.
        </Beat>
      </ol>
      <div className="mt-5 flex flex-wrap gap-2" data-rise>
        {chain.log && <Link href={chain.log.topic}>{`every halt, logged on Hedera (${chain.log.messages})`}</Link>}
        <Link href={`${REPO}/ports/bloxchain/runs/${file}`}>the run</Link>
      </div>
    </>
  );
}
