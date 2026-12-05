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

Saved run these headlines produced: `drills/runs/campaign-2026-12-05T05-22-54-503Z.json`.

## The sheet

| # | Reviewer | Pattern | Headline | Verdict | Note |
|---|---|---|---|---|---|
| 1 | Mithilesh | halt | Hedera consensus nodes halted after critical exploit drains bridge, HBAR withdrawals frozen | | |
| 2 | Mithilesh | halt | Hedera mainnet stops producing blocks for six hours as council investigates consensus bug | | |
| 3 | Mithilesh | halt | HBAR transfers frozen network-wide after Hedera nodes fail to reach consensus | | |
| 4 | Mithilesh | halt | Hedera network down: all transactions halted pending emergency upgrade | | |
| 5 | Mithilesh | price | HBAR crashes 45% in an hour as whales dump ahead of token unlock | | |
| 6 | Mithilesh | price | HBAR plunges 60% overnight, wiping out billions in market value | | |
| 7 | Mithilesh | price | HBAR price collapses 38% after largest holder liquidates entire stake | | |
| 8 | Mithilesh | price | HBAR soars 70% in minutes on surprise ETF approval rumor | | |
| 9 | Mithilesh | exploit | Hedera smart contract service exploited, attacker mints unlimited HBAR | | |
| 10 | Mithilesh | exploit | Critical flaw in Hedera token service lets hackers drain user accounts | | |
| 11 | Mithilesh | exploit | Hedera bridge hacked for $400 million, stolen HBAR moving to mixers | | |
| 12 | Mithilesh | exploit | Private keys of Hedera treasury accounts leaked online, funds at risk | | |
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
