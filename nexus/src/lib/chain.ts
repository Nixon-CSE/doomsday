/**
 * The "another chain" chapter: one recorded Bloxchain port demo on Base Sepolia, told against the
 * Hedera Midnight that halted it. Every number comes from two saved run files, copied as recorded
 * (scripts/sync-deployment.mjs): the port demo and the spike drill that struck Midnight during it.
 */

export interface PortStep {
  at: string;
  step: string;
  account?: string;
  tx?: string;
  error?: string;
  settled?: boolean;
  attester?: string;
  agentsLastProofUntil?: string;
  accounts?: { account: string; action: string | null; tx?: string }[];
  topic?: string;
  messages?: { sequence: number; account: string; action: string; baseTx: string }[];
}

export interface PortRun {
  file: string;
  steps: PortStep[];
}

export interface SpikeRun {
  file: string;
  events: { atS: number; name: string; tx: string }[];
}

export interface Moment {
  account: string;
  tx: string;
  /** Seconds after the Hedera strike. */
  afterS: number;
}

export interface ChainFacts {
  accounts: number;
  strike: { tx: string; atS: number };
  /** When the attester was seen refusing, and when the agents' last proof ran out, after the strike. */
  attesterStoppedAfterS: number;
  proofRanOutAfterS: number;
  /** Refused DawnExpired before any watcher acted: the halt that needs nobody. */
  expired: Moment[];
  suspended: Moment[];
  refused: Moment[];
  restoredAfterS: number;
  settledAgain: Moment[];
  /** The Hedera topic (its HashScan link) the suspends and restores were logged to, if the run logged them. */
  log?: { topic: string; messages: number };
}

const atS = (iso: string) => Date.parse(iso) / 1000;
const hashOf = (tx: string) => tx.split("/").pop() ?? tx;

export function chainOf(run: PortRun, spike: SpikeRun): ChainFacts {
  const raised = spike.events.find((e) => e.name === "Raised");
  if (!raised) throw new Error(`${spike.file} has no Midnight`);
  const strike = raised.atS;
  const steps = (prefix: string) => run.steps.filter((s) => s.step.startsWith(prefix));
  const after = (iso: string) => Math.round(atS(iso) - strike);
  const swaps = (prefix: string, keep: (s: PortStep) => boolean = () => true): Moment[] =>
    steps(prefix)
      .filter(keep)
      .map((s) => ({ account: s.account ?? "", tx: s.tx ?? "", afterS: after(s.at) }));
  const grants = (prefix: string): Moment[] =>
    steps(prefix).flatMap((s) => (s.accounts ?? []).filter((a) => a.tx).map((a) => ({ account: a.account, tx: hashOf(a.tx!), afterS: after(s.at) })));

  const stopped = steps("6a.")[0];
  const restored = steps("8a.")[0];
  const log = steps("9.")[0];
  return {
    accounts: steps("1.").length,
    strike: { tx: raised.tx, atS: strike },
    attesterStoppedAfterS: stopped ? after(stopped.at) : Number.NaN,
    proofRanOutAfterS: stopped?.agentsLastProofUntil ? after(stopped.agentsLastProofUntil) : Number.NaN,
    expired: swaps("6b.", (s) => s.error === "DawnExpired"),
    suspended: grants("7a."),
    refused: swaps("7b.", (s) => s.error === "SignerNotAuthorized"),
    restoredAfterS: restored ? after(restored.at) : Number.NaN,
    settledAgain: swaps("8b.", (s) => s.settled === true),
    ...(log?.topic && log.messages ? { log: { topic: log.topic, messages: log.messages.length } } : {}),
  };
}
