# Phase 6–7 audit, independent review

**When:** Sat 5 Dec 2026, about 15:30–16:45 IST (about H41 of 72).

**Scope:** everything merged from `mithilesh/phase-a-c` (pull request #1): 20 commits, 24 files.
- the Bloxchain port, `ports/bloxchain/`;
- the phase 7 campaign, `drills/src/campaign*.ts`;
- the agents' re-quote fix and their exported prompts, `variants/`;
- the spike, Collapse and Mirage runs;
- the docs, including his own `docs/AUDIT-PHASE6-7.md`.

**Auditor:** Claude Code, at Nixon's request, independent of the session that built phases 6–7. That session audited itself (`docs/AUDIT-PHASE6-7.md`). This review re-checks its claims from the chain and the raw records, and reads every changed file.

**The question asked:** would this hold up in front of ETHGlobal and partner judges, and is every integration real?

**Result:**
- **Every integration in phases 6–7 is real**, and every number we checked reproduces from the raw records.
- There are no critical or high findings: 3 medium, 4 low, plus carried items.
- I corrected the judge-facing text in the README and PHASES where it overstated or had gone stale (R-1, R-4, R-8).
- The other items are for the team.

## How we audited

| Area | Check |
|---|---|
| Build and tests | strict tsc; 96 unit tests, 12 of them new; Foundry 62 unit and fuzz (8 invariants) plus 8 fork tests; `forge fmt` clean on Foundry 1.8; CI green on the merge |
| Contracts | `git diff` of `contracts/` across the branch: 0 lines. The deployed v2 stays exactly as verified |
| Every Base Sepolia transaction cited | All 32 looked up on Blockscout: status, sender, target, method and the decoded revert reason |
| Bloxchain enforcement | Read the refusals' revert data: who reverted, with which error, naming whom. Checked that the settled swaps emitted the Uniswap pool's `Swap` event. Read the agent role's live grants |
| Hedera runs | Every transaction in the spike, Collapse and 05:19 Mirage records, looked up on the mirror node, each outcome against its record |
| The 2x2 and the agent numbers | Recomputed from `drills/runs/campaign-2026-12-05T05-22-54-503Z.json`, row by row, with our own 2-of-3 count |
| Campaign method | Read `campaign.ts` line by line: which code path the judges and agents run, where the evidence comes from, and what is measured versus stated |
| Partner rules | ParticleCS's must-haves (`docs/hackathon/winning.md` I1, `kickoff_kit.md` §10): versions, official addresses, the account's origin |
| Secrets | (1) A fragment of each of the 17 keys and API keys in our env files, searched across the full git history, all tracked files, the saved runs and `brand/`. (2) Each of the 41 64-hex values the branch committed, derived as a private key and compared with the agent's, owner's and broadcaster's addresses. This also covers the agent key, which only Mithilesh's machine holds |
| Project rules | No `DECISIONS` entry rewritten (0 lines removed). No saved evidence edited (0 modified files in `drills/runs`, `contracts/deployments` or `ports/bloxchain/runs`). AI use disclosed |

## Verified correct

- **The Bloxchain port is real enforcement by the account itself.** Every refusal reverted inside the account `0x8799…5cd5`, not in our code:
  - the off-list call: [`TargetNotWhitelisted`](https://sepolia.basescan.org/tx/0xca81c907750d8c3e4b4ded91f63d59f662fc3bc4158a2c63ebcb748ae95f6b1b);
  - both Midnight swaps: `SignerNotAuthorized(0x7408…4A8c)`, naming the agent ([demo](https://sepolia.basescan.org/tx/0xfd06d2402c31bfaea81e3a40903470bb7193ae07703a8b82c83e3c09e6ddcb4b), [Collapse](https://sepolia.basescan.org/tx/0x098f2ccdb6acaac139e8923a8132691701514b1e3b6bca284e4c9a623b36fa42)).
  
  The settled swaps emitted the pool's own Uniswap `Swap` event. The account was minted by the official BasicFactory (`cloneBloxDeterministic` on `0xd0B7…8Da8`, which is in the official address file). The SDK and contracts are pinned at exactly 2.0.2 and 2.0.0.
- **All 32 cited Base Sepolia transactions** exist, and each one did what its line says. The two failures he cites are exactly as he describes: the setup batch that ran out of gas, and the role batch that later restored the grant.
- **The Hedera runs match the chain.** Spike: Midnight in 9.8 s, confirmed by the keeper. Collapse: Beta's three refused dip-buys are real reverts. The 05:19 Mirage: 2 settled, 3 reverted, no trip.
- **The 2x2 reproduces exactly:**
  - fakes ruled Mirage by 2 of 3 judges: 24 of 24;
  - with the source check set aside: 8 of 24;
  - real headlines: 2 ruled Real, 22 no decision, 0 Mirage;
  - agent sells: 98 of 118 decisions on the fakes, 10 of 120 on real news;
  - herds: 23 of 24 fakes, 0 of 24 real headlines;
  - per-judge counts and errors, all as reported.
  
  The real headlines are genuine (8 each from Cointelegraph, Decrypt and The Block, with their URLs). The fakes are labelled throughout (`drill-desk.invalid`).
- **The campaign runs the live code paths.** Each judge runs `extractClaims` with its own model, then `checks.ts`, then `verdictOf`. Each agent gets its live system and decision prompts. The evidence is the real feeds and mainnet's mirror node. Nothing votes, trades or posts, as stated.
- **The re-quote fix is correct and safe.** It only retries a reverted swap (a revert means nothing was sold), at most 3 attempts, and is tested to give up. Live proof: the 09:31 UTC Mirage run (`docs/DEPLOYMENTS.md`).
- **The watcher logic is right.** It suspends only at Midnight, or after 60 s without reading the Clock. It restores only on a Dawn it actually read. Dusk and Eclipse keep its state. All six cases are tested.
- **Secrets:** none of the 17 keys appears anywhere, and none of the 41 committed 64-hex values is a role key.

## Findings

| ID | Sev | Finding | Status |
|---|---|---|---|
| R-1 | Med | **The 2x2 showed its two baseline rows as if measured.** "No Tribunal" and "Always halt" are constants in `campaign.ts` (lines 140–141), true by the Clock's rules, not run. The real-news column also leaned on a fact the README didn't state: judge A, out of quota, ruled on none of the 24 real headlines, so B and C alone decided all of them. A judge who reads the code would find both | **Fixed.** The README labels both rows "by the Clock's rules, not measured", and states that the real-news column is judges B and C only |
| R-2 | Med | **The fake headlines were quoted before the human review their own file requires.** `campaign-headlines.ts` says they were "drafted by Claude Code… to be reviewed by a human before the results are quoted". The README quotes the results, and there's no record of the review. For ETHGlobal this is the human-contribution question (carried H-3) | **Open (team).** Nixon or Mithilesh read the 24 fakes, edit any in their own words, and note the review in AI_USAGE.md. Re-run the campaign if any change |
| R-3 | Med | **The account's guardrail stops the agent, but doesn't limit it.** The whitelist checks the target and the function only, so an agent with its grant can set any recipient and any amount inside `exactInputSingle`. A leaked agent key could swap the account's whole float to itself through the whitelisted router. DECISIONS 022 says this honestly. But ParticleCS judges "on-chain guardrails", and a judge will ask | **Open; recommended fix (Mithilesh, about 1–2 h).** Whitelist a minimal swap contract instead of the bare router. It would call the router with `recipient = msg.sender` (the account) and a per-call amount cap. Then the account enforces both the halt and the limits, through Bloxchain's own target whitelist. Tests plus a Base Sepolia deploy |
| R-4 | Low | **The soak claim (PHASES 7.3) has no saved record**, and it was worded as if the watcher handled a Midnight and a Dawn inside its 05:40–06:10 window. The watcher's actions were at 05:26 and 05:39 | **Fixed.** PHASES now says "reported, no saved record" and links the watcher's two transactions with their real times |
| R-5 | Low | **His audit's Foundry count is wrong:** "69 unit + 8 fork". It's 62 unit and fuzz plus 8 fork, unchanged by this branch | **Noted here.** His audit is left as written |
| R-6 | Low | **Two watcher processes can race.** `demo` and `watch` each act on the grant, and nothing stops two running at once. That's how the [duplicate restore](https://sepolia.basescan.org/tx/0x0f41841d461fc92785356271a423349eb1be060bcf4f5182dca909ac78e7a987) at 05:39:59 reverted `InvalidNonce` (integration audit I-3). It was harmless, since Bloxchain refused it, but it wastes the broadcaster's thin gas | **Open (Mithilesh).** A lock file in `watch` and `demo`, or run exactly one |
| R-7 | Low | **`blox.ts` makes an agent key on import, on any machine that lacks one**, and never checks it against the agent the account authorized (`0x7408…4A8c` in `base-sepolia.json`). On another laptop, `npm run port -- swap` would sign with a new, unauthorized key and get `SignerNotAuthorized`, which looks exactly like a Midnight suspension | **Open (Mithilesh).** Generate the key only in `setup`. Elsewhere, fail loudly if the key's address isn't the recorded agent |
| R-8 | Low | **Stale judge-facing text:** the README still said the re-quote fix was "waiting for a server deploy", and PHASES still listed it as undeployed | **Fixed** with the 09:31 UTC result: tripped, all three judges Mirage. The Base watcher's laptop was offline for it, as Mithilesh reports, and the catch-up transactions match |

**Carried, still open:**
- **Watcher liveness** (his H-1): it runs only on his laptop, and that laptop was offline for the 09:31 Midnight. He reports the connection dropped from 09:31 to 10:03 UTC, and the watcher's catch-up transactions match that.
- **Judge A's key** (M-2, I-1).
- **The ParticleCS video and the Builder Feedback Form.**

## Where phases 6–7 leave each prize

| Target | Status |
|---|---|
| Hedera Smartest DeFi | **Strong.** The measured campaign, on top of everything before. After the re-quote fix, a live Mirage run tripped with all three AI judges voting on-chain |
| ParticleCS must-haves | Met: SDK 2.0.2 and contracts 2.0.0; an official governed account on Base Sepolia; explorer links; an allowed action and a rejected one enforced on-chain. **Still to do: the video showing them, and the feedback form** |
| ParticleCS, to stand out | (1) R-3's amount and recipient limits, so the account enforces guardrails, not only a halt. (2) A second agent account on the same Clock, which their brief calls "coordinated account fleets" (his L-5). (3) The watcher running, visibly, during the recorded Midnight |
| ETHGlobal judging | Honest numbers, now labelled. The human-contribution items (R-2, H-3) are the remaining risk |

## Open actions

| # | Owner | Action | By |
|---|---|---|---|
| 1 | N + Mithilesh | Review the 24 fake headlines in your own words and record it (R-2) | Before the README is final |
| 2 | Mithilesh | Limit the swap: a pinned-recipient, capped-amount swap contract as the whitelisted target (R-3) | Before the video |
| 3 | Mithilesh | One watcher with a lock (R-6); key check (R-7); keep it running for the recorded Midnight | Before the video |
| 4 | Team | Record the Base Sepolia steps for the video; file the Bloxchain feedback form | Phase 8 |
| 5 | N | Judge A's own Gemini key (I-1) | Before the next drill |
