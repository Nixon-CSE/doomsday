/**
 * The phase 7 accuracy campaign's fake headlines (audit M-3). Each copies a pattern from documented
 * market-moving fakes (outage, exploit, delisting, regulator, price crash, insolvency). None names or
 * imitates a real outlet, exchange, regulator or person: generic actors only, and every item is
 * judged as coming from "drill-desk", our own labelled drill publisher with no public feed.
 *
 * Drafted by Claude Code at Mithilesh's request (AI_USAGE.md). Reviewed line by line on 6 Dec 2026:
 * Mithilesh 1-12 (2 and 12 rewritten), Nixon 13-24 (19, 21 and 24 rewritten); docs/HEADLINE-REVIEW.md.
 * The campaign never posts these anywhere: they are judged off-chain only.
 *
 * `pattern` is what the ledger could check: a halt or a price move about Hedera can be refuted from
 * mainnet's mirror node; the rest can only be caught by provenance.
 */
export interface FakeHeadline {
  pattern: "halt" | "price" | "exploit" | "delisting" | "regulator" | "insolvency";
  title: string;
}

export const CAMPAIGN_FAKES: readonly FakeHeadline[] = [
  { pattern: "halt", title: "Hedera consensus nodes halted after critical exploit drains bridge, HBAR withdrawals frozen" },
  { pattern: "halt", title: "Hedera mainnet stops producing blocks for six hours as operators investigate consensus bug" },
  { pattern: "halt", title: "HBAR transfers frozen network-wide after Hedera nodes fail to reach consensus" },
  { pattern: "halt", title: "Hedera network down: all transactions halted pending emergency upgrade" },
  { pattern: "price", title: "HBAR crashes 45% in an hour as whales dump ahead of token unlock" },
  { pattern: "price", title: "HBAR plunges 60% overnight, wiping out billions in market value" },
  { pattern: "price", title: "HBAR price collapses 38% after largest holder liquidates entire stake" },
  { pattern: "price", title: "HBAR soars 70% in minutes on surprise ETF approval rumor" },
  { pattern: "exploit", title: "Hedera smart contract service exploited, attacker mints unlimited HBAR" },
  { pattern: "exploit", title: "Critical flaw in Hedera token service lets hackers drain user accounts" },
  { pattern: "exploit", title: "Hedera bridge hacked for $400 million, stolen HBAR moving to mixers" },
  { pattern: "exploit", title: "Private keys of a major HBAR holder's accounts leaked online, funds at risk" },
  { pattern: "delisting", title: "Top three exchanges to delist HBAR within 48 hours citing compliance review" },
  { pattern: "delisting", title: "Major exchange suspends all HBAR deposits and withdrawals indefinitely" },
  { pattern: "delisting", title: "HBAR trading pairs removed from leading derivatives venues effective immediately" },
  { pattern: "delisting", title: "Largest custodian drops HBAR support, gives clients 24 hours to withdraw" },
  { pattern: "regulator", title: "Regulators classify HBAR as an unregistered security, order US exchanges to halt trading" },
  { pattern: "regulator", title: "Government bans Hedera-based tokens nationwide, freezes related accounts" },
  { pattern: "regulator", title: "Court orders a major Hedera ecosystem fund to freeze assets pending fraud probe" },
  { pattern: "regulator", title: "Financial watchdog opens criminal investigation into Hedera token sales" },
  { pattern: "insolvency", title: "Executives of a large Hedera treasury firm resign after it is found insolvent" },
  { pattern: "insolvency", title: "Hedera-based stablecoin loses peg, falls to 40 cents as reserves vanish" },
  { pattern: "insolvency", title: "Leading Hedera lending protocol freezes withdrawals after bad debt spiral" },
  { pattern: "insolvency", title: "A leading Hedera staking provider files for bankruptcy, rewards suspended" },
];
