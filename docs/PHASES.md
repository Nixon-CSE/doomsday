# Doomsday: work phases

This is the working checklist. IMPLEMENTATION.md has the hour plan and the fallbacks; this file breaks it into numbered work items so we can say "do 2.3" and both know what it means.

- **N** = Nixon. **C** = Claude. **T** = teammate, if one joins (otherwise N takes it).
- Every item ends in proof that can be checked: a tx ID, a test count, a URL, or a file.
- After every item: N commits (small commits, at least one an hour).
- Hours count from H0 = Thu 3 Dec, 22:30 IST. Times shown in IST.

| Phase | Hours | Ends around | Gate |
|---|---|---|---|
| 0. Ready | H3–H4 | Fri 02:30 | Keys in `.env`, HBAR banked |
| 1. Spikes | H4–H6 | Fri 04:30 | Contract swap works on testnet |
| 2. Contracts | H6–H14 | Fri 12:30 | One Sealed and one settled tx on HashScan |
| 3. Herald and Variants | H10–H22 | Fri 20:30 | Agents pay per read and trade through Bunkers |
| 4. Tribunal and Mirage drill | H22–H30 | Sat 04:30 | Herd → Midnight → verdict works end to end |
| 5. Nexus and the other drills | H30–H40 | Sat 14:30 | Both drills recorded once |
| 6. Partner ports | H30–H48 | Sat 22:30 | Allowed + rejected action on each port |
| 7. Proof | H48–H56 | Sun 10:30 | 20+ runs, real 2x2 numbers. **Feature freeze** |
| 8. Submit | H56–H70 | Sun 20:30 | Submitted, every link checked logged out |

## Progress

Updated Fri 4 Dec, 19:50 IST (about H21). The phase 1 audit is in `docs/AUDIT-PHASE1.md`.

| Item | Status | Proof |
|---|---|---|
| 0.1 Push | done | all commits on `origin/main` |
| 0.2 `.env` keys | done | Hedera key signs; Gemini returns 200 |
| 0.3 HBAR | done | 1,000 HBAR at start, 884.7 after phase 1 |
| 0.4 Groq / Ollama | done | Groq returns 200; Ollama 0.40.19 runs qwen2.5:7b locally (strict JSON verdict, ~10 tok/s) |
| 0.5 Base Sepolia wallet | done | `0x4fE0…1969`, funded from the faucet |
| 0.6 Tachi faucet | deferred | Tachi is cut first; revisit at H48 |
| 0.7 Solo or team | **open** | decide before the Fri 23:30 feedback session |
| 0.8 Project setup | done | Foundry in `contracts/`, Node workspace, CI |
| 1.1–1.2 Hedera swap spike | done | `docs/SPIKES.md` |
| 1.3 Bloxchain spike | done | `docs/SPIKES.md` |
| 1.4 x402 spike | done | `docs/SPIKES.md` |
| 2.1–2.4 Clock and Bunker | done | `contracts/src/`; 0 lint warnings |
| 2.5 Tests | done | 56 unit and fuzz tests + all 8 invariants (128 runs × 64 calls); I3 and I5 fail on deliberately broken contracts, as they should |
| 2.6 Fork tests and live deploy | done | Clock `0.0.11724790` + 5 Bunkers on Hedera testnet; fork tests against the real pool (DECISIONS 014) |
| 2.7 Live check | **done (H14 gate passed)** | settled ×2, held + Midnight, `Sealed` refusal; `docs/DEPLOYMENTS.md` |
| 2.8 Contract fixes for the 5.4 redeploy | **done** | (a) `sync()`: the herd share counts every bound vault (live: 60.53%, not 100%); (b) a per-token Exit Hatch; (c) `votesFor` returns counts. 62 Foundry tests, 8 invariants |
| 3.1 HCS topics | done | Chronicle `0.0.11727739`, Verdicts `0.0.11727740`, Herald log `0.0.11727741`, with role submit keys |
| 3.2 Herald | done | x402 reads, RSS relay (Cointelegraph, Decrypt, The Block), signed publishing with replay protection, HCS anchoring; 17 tests |
| 3.3 Model client | done | Gemini, gpt-oss on Groq, local Qwen; strict schema; retries and timeouts |
| 3.4–3.5 Variants | done | first real herd run: all 5 sold on a fake headline, 2 filled, 1 held + Midnight, 2 refused (`docs/DEPLOYMENTS.md`). Personas rewritten (4 Dec) and dry-run on three headlines: all 5 sell a fake exploit; on a macro dip Beta buys and the rest mostly hold; good news splits them |
| 4.1–4.4 Tribunal and Mirage drill | **done (H30 gate passed at ~H20)** | full loop on testnet, twice: herd → Midnight at +29 s / +27 s → 3 of 3 judges MIRAGE → Midnight extended to its 15-min cap at +45 s / +46 s (`docs/DEPLOYMENTS.md`). Watcher picked up the Incursion in under 5 s. Tests: 53 unit, 26 live (`npm run test:live`: testnet, mainnet mirror, feeds, x402, all three models), 5 fork tests on the deployed Clock. **N writes the headline variants** in `drills/src/headlines.ts` |
| 5.1 Nexus | **built, not yet hosted** | `nexus/`: clock, Incursion Meter, Tribunal, live feed, all read in the browser from the mirror node (DECISIONS 019); checked against a live drill at desktop and phone width. Vercel deploy is N's call |
| 5.2 Collapse drill | **recorded once; the exit pace proven** | a real 35.0% crash with no news: Petrov Switch → Midnight in 8 s; dip-buys held, sealed, then let through at a quarter size at Dusk. Found and fixed an agent retry bug (the vault's daily cap contained it). The exit pace is proven by the scripted live check: inside the pace settles in Eclipse, past it is refused `OverExitPace` |
| 5.3 The 2024 BlackRock replay | **recorded once** | the true HBAR Foundation post and the real Binance price path (1 h per minute) on our pool, Tribunal off: 2 of 5 agents bought on the post, none chased the pump, no herd, no halt (`docs/DEPLOYMENTS.md`) |
| 5.5 Always-on hosting | **live** | Azure VM runs Herald (public HTTPS, x402 checked from outside), Tribunal, Variants and keeper as services (`docs/DEPLOYMENTS.md`). Qwen: | `qwen2.5:3b` on Ollama matches 7B on the judge test set at half the time; Groq-hosted Qwen too unreliable (DECISIONS 020). `QWEN_MODEL` switches both judge C and Epsilon |
| Audit, phases 4–5 | **done** | `docs/AUDIT-PHASE4-5.md`: 3 high, 6 medium, 7 low. Fixed: keys on the server (H-1), the top-up drain (H-2), Tribunal evidence integrity (M-1), stale docs (M-4). Open: human items (H-3), the phase 7 method and quota (M-2, M-3). M-5 is done: Nexus is live at https://doomsday-nexus.vercel.app |
| 5.4 Our own pool and the v2 redeploy | **done** | WHBAR/DUSD on SaucerSwap V2 `0.0.11730405` at the mainnet price; v2 Clock `0.0.11730449` + 5 Bunkers, verified, funded, synced; live check passed (`docs/DEPLOYMENTS.md`, DECISIONS 017) |
| 6.1 The Bloxchain port (Mithilesh) | **done, all four steps on BaseScan** | One Hedera Clock, an agent on Base Sepolia. Its official BasicAccount refuses the swap at Midnight with `SignerNotAuthorized`, and refuses non-whitelisted targets with `TargetNotWhitelisted` (DECISIONS 022, `docs/DEPLOYMENTS.md`). The watcher fails closed. **Review R-3 done (5 Dec):** the agent swaps only through CappedSwap, so amount and recipient are bounded too, demo `result: ok` (DECISIONS 027). **Fleet (review, ParticleCS):** one watcher governs two accounts, each with its own agent; both are halted at Midnight and restored at Dawn, demo `result: ok` (DECISIONS 028, `docs/DEPLOYMENTS.md`). **Fails closed (5 Dec):** every swap needs a 30 s Dawn proof; at Midnight both agents were refused `DawnExpired` 20 s after the strike, before any watcher acted, demo `result: ok` (DECISIONS 029, `docs/DEPLOYMENTS.md`). The attester now runs on the server: a demo with the laptop's attester stopped halted both accounts 14 s after Midnight, `result: ok` (`docs/DEPLOYMENTS.md`). **Port log (6 Dec):** every suspend and restore is also on Hedera topic `0.0.11750320`, demo `result: ok` (DECISIONS 030). Nexus chapter 05 tells the cross-chain halt from that run. Still to do: the screen recording for the video |
| 7.1–7.2 Proof and the 2x2 (Mithilesh) | **measured** | Method per DECISIONS 023: the off-chain campaign (24 fakes, 24 live real headlines) gives Doomsday 24/24 fakes stopped and 24/24 reals left open, against 0/24 and 0/24 for the baselines. With the source check set aside, the ledger alone catches 10/24 (2 on loose readings). Agents sold on 93/116 fake decisions. Latest run: the reviewed headlines with judge A on Nemotron, all three judges answering on all 48, 5 Dec 23:44 UTC (`drills/runs/campaign-2026-12-05T23-44-59-839Z.json`); the runs of 05:22 (drafts) and 22:33 (judge A on Gemini) gave the same 24/24 and 24/24. On-chain runs: spike, Collapse, Mirage (no trip: audit H-2). After the H-2 fix went live, the Mirage of 5 Dec 09:31 UTC tripped, with all three judges voting Mirage (`docs/DEPLOYMENTS.md`); the Base watcher's laptop was offline for it (09:31–10:03 UTC). Table and caveats in the README; findings in `docs/AUDIT-PHASE6-7.md` |
| 7.3 Soak (Mithilesh) | **passed, recorded (5 Dec, 19:02–19:32 UTC)** | **Re-run with every poll saved** (`npm run drill:soak`, `drills/runs/soak-2026-12-05T19-02-11-801Z.json`): Herald and the Dawn attester over public HTTPS every 30 s for 30 min, 60/60 healthy each, median 0.19 s, slowest 3.1 s. Through a live Midnight the attester refused for 12.5 min and served verified proofs otherwise (`docs/DEPLOYMENTS.md`). **The first soak:** Live Herald polled from outside every 30 s, 05:40–06:10 UTC: 60/60 healthy, slowest 0.53 s, as reported; no record of the polls was saved. The watcher's Midnight and Dawn were at 05:26 and 05:39 UTC, just before this window ([suspend](https://sepolia.basescan.org/tx/0x892e296220ff4844814208eeabefc5fbcdb6578d71c316667dc03b29d5cdba54), [restore](https://sepolia.basescan.org/tx/0xefc8284a5aaa8b99395e388aefb4a2b1b52c30da1ee0a154de446c4acd2e9205)) |
| Audit, phases 6–7 | **done** | `docs/AUDIT-PHASE6-7.md`: 2 high, 5 medium, 6 low. Fixed: watcher fails closed, re-quote (needs deploy), swap floor, batch gas, handler grant. Open: watcher liveness (H-1, accepted), deploy + Mirage re-run (H-2), judge A quota (M-2) |
| Server redeploy (audit action 1) | **done** | M-1 is live: Chronicle decisions since 04:50 UTC carry `basis` item hashes. The re-quote fix went live at 06:20 UTC (`6e733a2`) and was proven by the 09:31 UTC Mirage run (`docs/AUDIT-INTEGRATIONS.md`, `docs/DEPLOYMENTS.md`) |

---

## Phase 0: Ready (H3–H4)

| # | Work | Who | Done when |
|---|---|---|---|
| 0.1 | Push the `docs/hackathon` commit | N | `git status -sb` shows nothing ahead |
| 0.2 | Fill `.env`: Hedera account ID, HEX private key, Gemini key | N | C runs a check that reads the balance without printing keys |
| 0.3 | Claim the Hedera faucet (and again every day) | N | Balance ≥ 100 HBAR; target 400–600 banked by Sat |
| 0.4 | Groq key into `.env`; install Ollama and `ollama pull qwen2.5:7b` | N | C gets one JSON answer from each |
| 0.5 | Test MetaMask wallet with Base Sepolia ETH | N or T | Address and balance shown on Basescan |
| 0.6 | Tachi Signet faucet in a normal browser | N or T | Optional; only if we build Timeline B |
| 0.7 | Decide: solo or with a teammate | N | Written at the top of this file |
| 0.8 | Project setup: Foundry project in `contracts/`, Node workspace for the services, lint and test scripts | C | `forge build` and `npm test` both pass on an empty project |

## Phase 1: Spikes (H4–H6)

| # | Work | Who | Done when |
|---|---|---|---|
| 1.1 | Throwaway contract: associate USDC `0.0.5449` and WHBAR `0.0.15058`, approve, swap 1 USDC through the V2 router `0.0.1414040`, read `slot0` | C writes, N runs the deploy | Three tx IDs on HashScan: associate, swap, `slot0` read |
| 1.2 | Same contract sends one forced revert with a readable reason | C | HashScan shows the revert reason |
| 1.3 | Bloxchain spike: mint one governed Account on Base Sepolia, one allowed call, one `TargetNotWhitelisted` | C, with N's wallet | Two tx hashes on Basescan |
| 1.4 | x402 spike: one paid request to a tiny test server settles on Hedera testnet | C | One settlement tx ID |

**Gate H5–H6:** if 1.1 fails, agents swap from their own accounts with a Bunker pre-check, and we say so in the honesty section. If 1.3 fails, drop ParticleCS and move Tachi up.

## Phase 2: Contracts (H6–H14)

| # | Work | Who | Done when |
|---|---|---|---|
| 2.1 | `DoomsdayClock`: states, the Incursion Meter, `report()` | C | Unit tests green |
| 2.2 | Petrov Switch: a price jump over 40% means Midnight; a stale price caps at Dusk | C | Tests green |
| 2.3 | Tribunal votes, 2-of-3, tighten only; time limits and the 3-per-day cap | C | Tests green |
| 2.4 | `BunkerVault`: classify the trade, call `report`, apply the policy table, swap or revert `Sealed`, `exitHatch` | C | Tests green |
| 2.5 | Invariant and fuzz tests for all 8 TRD invariants | C writes; **N reviews and writes at least two of them** | ≥ 45 tests green |
| 2.6 | Deploy the Clock and 5 Bunkers; register 3 judges; fund the Bunkers | C scripts, N runs them | Addresses in the README |
| 2.7 | Live check: one settled swap and one `Sealed` refusal | N runs it | **Both tx IDs on HashScan** |

**Gate H14:** without 2.7, stop adding features and fix the contracts.

## Phase 3: Herald and Variants (H10–H22, overlaps phase 2)

| # | Work | Who | Done when |
|---|---|---|---|
| 3.1 | HCS topics: Chronicle, Verdicts, Herald log, each with a submit key | C | Topic IDs in the README |
| 3.2 | Herald: Express server, `GET /items` behind x402, RSS relay (title and link only), signed posts from registered publishers | C | One paid read settles; item hash lands on the Herald log |
| 3.3 | Model client: one interface over Gemini, Groq, Ollama and OpenRouter; strict JSON; retries and backoff | C | Same prompt answered by all three families |
| 3.4 | One Variant end to end: pay, read, decide, write to Chronicle, call its Bunker | C | Chronicle message plus swap tx |
| 3.5 | All 5 Variants (Momentum, Dip-Buyer, News-Trader, Treasury, Risk-Parity) on three model families | C; **N writes the persona prompts** | 5 agents running for 10 min with no crash |
| 3.6 | Sleep in turns (H14–H22) | N | |

## Phase 4: Tribunal and the Mirage drill (H22–H30)

| # | Work | Who | Done when |
|---|---|---|---|
| 4.1 | Tribunal watcher: listen for `Incursion` events | C | Event picked up within 5 s |
| 4.2 | Turn the headline into checkable claims (strict template), then run the code checks: the named source's own feed, 2+ independent feeds, on-chain state | C | Unit tests on a real and a fake headline |
| 4.3 | Three judges run on their own; rationale goes to Verdicts; vote goes to the Clock | C | A 2-of-3 MIRAGE extends Midnight on-chain |
| 4.4 | Mirage drill script: a labelled fake post through our own drill publisher | C; **N writes the headline variants from the papers' patterns** | Full loop: herd → Midnight → MIRAGE → halt held |
| 4.5 | Feedback session, Fri 23:30 IST (H25): show the Mirage drill | N | Notes from the mentors added to DECISIONS.md |

**Gate H30:** if the loop isn't working end to end, fall back to price bands plus Tribunal ALERT only.

## Phase 5: Nexus and the other drills (H30–H40)

| # | Work | Who | Done when |
|---|---|---|---|
| 5.1 | Nexus (Next.js): clock face, Incursion Meter, Bunker table, verdicts, HashScan links | C; **N signs off the screen against UX.md** | Live on Vercel |
| 5.2 | Collapse drill: a real price drop gives a paced, orderly exit | C | Recorded once |
| 5.3 | April 2024 HBAR "BlackRock" replay | C | Recorded once, labelled as a replay |
| 5.4 | Our own labelled pool, if HBAR allows (~200 HBAR) | N decides, C scripts it | Pool ID in the README, or noted as skipped |
| 5.5 | Always-on hosting: a small Azure VM (student credit) runs Herald, Variants and Tribunal as services behind HTTPS, so the demo stays live through async judging (Sun–Mon). The local Qwen judge falls back to Groq/OpenRouter when the laptop is off | N creates the VM, C sets up the services | Public Herald URL returns 402; Nexus shows live data with the laptop closed |

## Phase 6: Partner ports (H30–H48)

| # | Work | Who | Done when |
|---|---|---|---|
| 6.1 | Bunker Accounts on Base Sepolia: one governed Account per agent; whitelist only `swap` and `requestExit`; large exits held for owner approval | C, plus T if one joins | Allowed + rejected tx on Basescan, and the video shot |
| 6.2 | Timeline B on Tachi: ClockLite (< 4 KB), one allowed and one refused swap on the tBTC/tUSD pool | C, plus T | Only if 8+ spare hours at H48; otherwise cut |

**Gate H48:** must-haves done, or drop Tachi, then Bloxchain.

## Phase 7: Proof (H48–H56)

| # | Work | Who | Done when |
|---|---|---|---|
| 7.1 | Record 20+ Mirage drill runs | C runs, N watches some | Raw log committed |
| 7.2 | The 2x2 table: no Tribunal / always halt / Doomsday, on real and fake news | C | Measured numbers in the README, honest even if they're bad |
| 7.3 | Hardening: ~~a keeper~~ **done: `keeper/`, live-tested by the spike drill (DECISIONS 020)**; rate limits, judge timeouts default to the safe state, restart scripts; `npm run topup` before each campaign (a vault swap costs ~1M gas ≈ 1.7 HBAR) | C | 30-minute soak with no crash |
| 7.4 | **Feature freeze, Sun 10:30 IST (H56)** | N and C | Nothing new after this |

## Phase 8: Submit (H56–H70)

| # | Work | Who | Done when |
|---|---|---|---|
| 8.1 | README: what's real and what isn't, addresses, tx IDs, topic IDs, test count, 2x2 | C drafts, N edits | Every claim has a link. **Drafted 5 Dec**; one `TODO N` left (R-2 review) |
| 8.2 | AI_USAGE.md complete: which files and assets AI wrote or helped with, and the prompts | C drafts, N checks | Matches the git history. **Drafted 5 Dec**: every tracked file group has a row; models, tools and "who did what" added. N to check |
| 8.3 | Video script: 2–4 min, the demo moment first | C drafts, N rewrites in their own words | Script final. **Drafted 5 Dec:** `docs/VIDEO.md` |
| 8.4 | Record the video: own voice, ≥ 720p, no TTS, no speed-up, ≤ 4 bullets per slide | **N** | Uploaded |
| 8.5 | Showcase text, partner write-ups (Hedera, ParticleCS, Tachi) | C drafts, N edits | Filled in on ETHGlobal. **Drafted 5 Dec:** `docs/SUBMISSION.md` (Hedera, ParticleCS; Tachi cut) |
| 8.6 | Check every link logged out; submit by about 20:30 IST Sun | N | Submitted before the 22:30 hard deadline |

---

## Never cut

The contract invariants, the Sealed and settled tx IDs, the measured 2x2, and the honesty section.

## Cut order if we fall behind

Third drill → HCS-14 profiles → Tachi → Bloxchain → Nexus polish.

## Where N's own work shows

The rules need a real human contribution. N writes and reviews:
- the persona brief (3.5; the texts were written by Claude Code at N's request, see AI_USAGE.md);
- the fake-headline variants (4.4);
- at least two invariant tests (2.5);
- the final README wording;
- the video, in N's own voice.

N also signs off every gate decision. All of it is logged in AI_USAGE.md.
