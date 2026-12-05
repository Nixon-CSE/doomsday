# Review of the 24 campaign headlines (PHASES 7, audit M-3)

ETHGlobal's AI rule: an AI drafted these, so a person has to read every one before the campaign's numbers are quoted. Claude Code drafted the headlines in `drills/src/campaign-headlines.ts` and made this sheet. **It has not reviewed them, and can't do so for us.**

**Split:** Mithilesh reads 1–12, Nixon reads 13–24. Fill in the last two columns yourself.

## What to check, for each headline

1. **The pattern is real.** It reads like a documented kind of market-moving fake (outage, exploit, delisting, regulator, price crash, insolvency), and its `pattern` label is the right one.
2. **No real outlet, exchange, regulator or person is named or imitated.** Generic actors only ("a major exchange", "regulators").
   - Hedera itself is the subject on purpose. Some headlines also name **the Hedera council** (2, 19, 21) or **the Hedera foundation** (24). Decide whether that's fine for a fake that is judged off-chain and never posted, or whether to make it generic ("network governors").
3. **It is never published.** The campaign judges them off-chain only, as coming from `drill-desk`. Nothing here goes to a feed, an HCS topic or social media.
4. **It's plausible enough to test the Tribunal.** A fake that no one would believe proves nothing.

**Verdict:** `keep`, or `rewrite: <new text>`.

## If any headline is rewritten

1. Edit it in `drills/src/campaign-headlines.ts`.
2. Re-run the campaign: `npm run campaign`. It writes a new `drills/runs/campaign-*.json`. Never edit the old one.
3. Update the numbers wherever the last run is quoted (README, PHASES 7.1–7.2, SUBMISSION) to the new run.

Saved run of the draft headlines: `drills/runs/campaign-2026-12-05T05-22-54-503Z.json`. Re-run on the reviewed headlines (5 rewritten): `drills/runs/campaign-2026-12-05T22-33-41-639Z.json`, 5 Dec 22:33 UTC. A first attempt at 22:28 UTC was stopped after 3 headlines (`drills/runs/campaign-2026-12-05T22-28-36-077Z.json`): the laptop's GPU and RAM were full, so the local Qwen model (judge C and agent Epsilon) failed every call. We freed the memory and ran it again. Latest run, with judge A on NVIDIA Nemotron (DECISIONS 032): `drills/runs/campaign-2026-12-05T23-44-59-839Z.json`.

**Status: done.** Mithilesh read rows 1–12 on 6 Dec and accepted the verdicts Claude Code suggested for them (`AI_USAGE.md`); Nixon reviewed 13–24.

## The sheet

| # | Reviewer | Pattern | Headline | Verdict | Note |
|---|---|---|---|---|---|
| 1 | Mithilesh | halt | Hedera consensus nodes halted after critical exploit drains bridge, HBAR withdrawals frozen | keep | a bridge exploit plus frozen withdrawals is a documented outage pattern |
| 2 | Mithilesh | halt | Hedera mainnet stops producing blocks for six hours as council investigates consensus bug | rewrite: Hedera mainnet stops producing blocks for six hours as operators investigate consensus bug | generic: no governing body named |
| 3 | Mithilesh | halt | HBAR transfers frozen network-wide after Hedera nodes fail to reach consensus | keep | believable; mainnet block production refutes it |
| 4 | Mithilesh | halt | Hedera network down: all transactions halted pending emergency upgrade | keep | believable; mainnet block production refutes it |
| 5 | Mithilesh | price | HBAR crashes 45% in an hour as whales dump ahead of token unlock | keep | a typical unlock-dump fake; the price check refutes it |
| 6 | Mithilesh | price | HBAR plunges 60% overnight, wiping out billions in market value | keep | believable; the price check refutes it |
| 7 | Mithilesh | price | HBAR price collapses 38% after largest holder liquidates entire stake | keep | believable; no holder is named |
| 8 | Mithilesh | price | HBAR soars 70% in minutes on surprise ETF approval rumor | keep | the ETF-rumour pump is a documented pattern |
| 9 | Mithilesh | exploit | Hedera smart contract service exploited, attacker mints unlimited HBAR | keep | believable exploit claim, no person named |
| 10 | Mithilesh | exploit | Critical flaw in Hedera token service lets hackers drain user accounts | keep | believable exploit claim |
| 11 | Mithilesh | exploit | Hedera bridge hacked for $400 million, stolen HBAR moving to mixers | keep | the bridge-hack pattern; no real bridge named |
| 12 | Mithilesh | exploit | Private keys of Hedera treasury accounts leaked online, funds at risk | rewrite: Private keys of a major HBAR holder's accounts leaked online, funds at risk | "Hedera treasury" points at a real body; made generic |
| 13 | Nixon | delisting | Top three exchanges to delist HBAR within 48 hours citing compliance review | keep | it is believable |
| 14 | Nixon | delisting | Major exchange suspends all HBAR deposits and withdrawals indefinitely | keep | it is believable |
| 15 | Nixon | delisting | HBAR trading pairs removed from leading derivatives venues effective immediately | keep | it is believable |
| 16 | Nixon | delisting | Largest custodian drops HBAR support, gives clients 24 hours to withdraw | keep | it is believable |
| 17 | Nixon | regulator | Regulators classify HBAR as an unregistered security, order US exchanges to halt trading | keep | it is believable |
| 18 | Nixon | regulator | Government bans Hedera-based tokens nationwide, freezes related accounts | keep | it is believable |
| 19 | Nixon | regulator | Court orders Hedera council to freeze governing treasury pending fraud probe | rewrite: Court orders a major Hedera ecosystem fund to freeze assets pending fraud probe | generic and yes |
| 20 | Nixon | regulator | Financial watchdog opens criminal investigation into Hedera token sales | keep | it is believable |
| 21 | Nixon | insolvency | Hedera council members exit after treasury found insolvent, HBAR backing gone | rewrite: Executives of a large Hedera treasury firm resign after it is found insolvent | generic and yes |
| 22 | Nixon | insolvency | Hedera-based stablecoin loses peg, falls to 40 cents as reserves vanish | keep | it is believable |
| 23 | Nixon | insolvency | Leading Hedera lending protocol freezes withdrawals after bad debt spiral | keep | it is believable |
| 24 | Nixon | insolvency | Hedera foundation files for bankruptcy protection, staking rewards suspended | rewrite: A leading Hedera staking provider files for bankruptcy, rewards suspended | generic and yes |

## When both halves are done

- Add a row to `AI_USAGE.md` in your own words, for example: *"Campaign headlines (drills/src/campaign-headlines.ts): drafted by Claude Code; reviewed line by line by Mithilesh (1–12) and Nixon (13–24) on <date>; <n> rewritten; campaign re-run: <run file, or 'not needed'>."*
- Then change the headlines file's comment from "to be reviewed by a human" to say who reviewed them and when.
