# Phase 2–3 audit

**When:** Fri 4 Dec 2026, 17:25–17:30 IST (about H19 of 72).
**Scope:** everything added since the phase 1 audit:
- the Clock and Bunker contracts and their tests, plus the deploy script;
- the live deployment and live check;
- the HCS topics, the model client and Herald's new features;
- the Variants and the Hedera Agent Kit plugin, and the first herd run;
- the docs and the draft submission text.

**Auditor:** Claude Code, at the team's request. The team reviewed the findings.

**Result:**
- No critical findings: 3 high, 9 medium, 5 low.
- Everything is fixed except four items:
  - two contract changes deliberately batched with the planned redeploy (5.4);
  - one claim gated on phase 4;
  - the team's human-contribution items.

## How we audited

Same method as phase 1 (`docs/AUDIT-PHASE1.md`), plus two checks phase 1 didn't need:

| Area | Check |
|---|---|
| Repo = chain | Compared each deployed contract's runtime bytecode with a fresh build, masking only immutables. Then verified the source on Sourcify |
| On-chain claims | Re-queried all 10 transactions cited in `docs/DEPLOYMENTS.md`; counted messages on all three HCS topics; read Chronicle messages in full |
| Secrets | Searched all 15 keys and API keys in git history, every committable file, and the services' local logs |
| Build and tests | Foundry: fmt, lint, 57 tests, 3 fork tests on the real pool. TypeScript: strict tsc, 24 tests. `npm audit`; one SDK copy. CI on every pushed commit |
| Code review | Every new file, read for correctness, failure handling and abuse: Herald publish, RSS, anchoring; models; agent loop; Agent Kit tool; ops scripts |
| Prompt safety | How untrusted headlines reach the models, and what the worst outcome of a successful injection is |
| Operations | HBAR budgets against the planned drill campaign |
| Prize rules | Hedera Smartest DeFi checklist (kickoff kit §9), ETHGlobal rules, the draft submission text |

## Findings

| ID | Sev | Finding | Evidence | Status |
|---|---|---|---|---|
| H-1 | High | **The Chronicle audit trail missed each trade's transaction and outcome.** The Agent Kit's `HcsAuditTrailHook` reads `raw.transactionId` and `raw.status`; our tool returned its own shape, so every entry read "Transaction ID: N/A (query action)", and a held trade read as plain SUCCESS. | Chronicle #5–#10 | **Fixed.** The tool returns the kit's shape (`transactionId`, `status`: SETTLED / HELD / REFUSED + reason), and the agent writes a `trade` outcome record after each swap. Verified live: Chronicle #11 shows the tx hash and SETTLED. |
| H-2 | High | **The agents couldn't afford the phase 7 measurement.** A vault swap costs ~1M gas (≈1.7 HBAR). The agents held 11.5–14.9 HBAR, and 20+ drill runs means hundreds of trades. Herald (2 HBAR) pays ~0.005 HBAR per anchored item, and the RSS relay anchors every headline. | Mirror-node balances | **Fixed.** `npm run topup` (idempotent) brought the agents to 40 HBAR and Herald and the judges to 10. PHASES 7.3 says to top up before each campaign. |
| H-3 | High | **Human contribution is still thin** (carried from phase 1 H-2). The persona texts are AI drafts. Invariants I3/I5 were written by AI at the team's request, and `AI_USAGE.md` says so. | `variants/src/personas.ts`, `AI_USAGE.md` | **Open (team).** Rewrite the five persona texts; write the Mirage headline variants (4.4); write the final README wording; record the video in your own voice. |
| M-1 | Med | **RSS backlog flood.** Priming was global, so a feed that was down at startup would later relay its whole backlog as fresh news, and the agents would trade on it. | `herald/src/rss.ts` | **Fixed.** Each feed primes on its own first successful read. A regression test fails on the old logic and passes now. |
| M-2 | Med | **Headlines reached the prompt as raw text, and models could cite item ids they never read.** | `variants/src/agent.ts` | **Fixed.** Items are JSON-quoted, the system prompt says to treat them only as information, and cited ids are filtered to items actually read. **Residual risk, documented in TRD "Security notes":** an injected headline can still cause at most one capped swap through the agent's own vault, which the Clock can refuse. |
| M-3 | Med | **The agent and tool logic had no tests.** | `variants/` | **Fixed.** Sizing is a pure, tested `sizeTrade()` (cap clamp, holdings limit, 3% floor, every rejection path), and `parseToolResult` is tested. |
| M-4 | Med | **The contracts weren't source-verified,** so judges couldn't read the code on HashScan. | Sourcify `match: null` | **Fixed.** All six are verified with exact runtime and creation matches. On-chain bytecode equals a fresh build of the repo (metadata hash included). |
| M-5 | Med | **The README lacked Hedera's required "how the agent decides",** and listed no audit-trail topics. | README | **Fixed.** Added "How the agents decide" (5 steps) and an "Audit trail" table. |
| M-6 | Med | **The Exit Hatch is all-or-nothing.** If one token can't be transferred (the owner isn't associated, or the token is frozen or paused), the whole exit reverts and traps the other token too. | `BunkerVault.exitHatch` | **Planned for the 5.4 redeploy** (PHASES 2.8b): a per-token exit. The deployed source is left as is, so the repo keeps matching the chain until then. |
| M-7 | Med | **The herd share counts only vaults that have reported** (found in the live check). | DEPLOYMENTS, 2.7 | **Planned for the 5.4 redeploy** (PHASES 2.8a): `sync()`. |
| M-8 | Med | **Docs drift.** The TRD model table still said Llama on Groq. There was no trust-assumptions section. `.env.example` lacked `HERALD_RSS` and `VARIANT_INTERVAL_MS`. The README didn't say the services need the compiled ABIs. | Diffed against the code | **Fixed.** Model table updated; Trust assumptions table added; env vars added. The README run order builds contracts first, and the runner gives a clear error if the ABIs are missing. |
| M-9 | Med | **The draft submission describes the Tribunal,** which ships in phase 4. | `docs/SUBMISSION.md` | **Open, gated.** The file's header checklist; it becomes true when phase 4 lands. |
| L-1 | Low | Herald's replay protection for signed posts is in memory, so a restart reopens a 5-minute replay window. | `herald/src/publish.ts` | **Accepted.** Only registered publishers can sign; the window is 5 minutes. |
| L-2 | Low | `live-check fund` calls `associate()` on every run (≈0.04 HBAR per vault). | `ops/src/live-check.ts` | **Accepted.** Idempotent by design. |
| L-3 | Low | Herald retries an anchor forever if the topic becomes unusable, which blocks later anchors. | `herald/src/anchor.ts` | **Accepted.** No gaps is the point of the log; the failure is logged every 5 s. |
| L-4 | Low | Operator powers (bind/unbind) weren't written down. | Contracts | **Fixed.** TRD "Trust assumptions". |
| L-5 | Low | `ops/src/publish.ts` and the seed step weren't in the run instructions. | README | **Fixed.** |

## Verified correct

- **Repo = chain:** all 6 contracts, byte for byte, including the metadata hash. `contracts/src` is unchanged since the deploy.
- **On-chain claims:** 10 of 10 transactions hold.
  - Topics: Chronicle 11 messages, Verdicts 0, Herald log 1, as documented.
  - The live re-check trade settled and is recorded.
- **Secrets:** none of 15 keys or API keys appears in git history, any committable file or any service log. `.env` and `.env.accounts` are mode 600.
- **Build and tests:**
  - Foundry: 57 tests (56 unit and fuzz + the invariant suite with all 8 invariants), plus 3 fork tests on the real pool. fmt clean, 0 lint warnings.
  - TypeScript: strict tsc, 24 tests. `npm audit` 0. One `@hiero-ledger/sdk` (2.90.1).
  - CI green on every pushed commit.
- **Contracts:**
  - The held-not-reverted trip and the two-read Petrov Switch both behaved as designed on the live network.
  - Exact approvals are consumed in full.
  - The reentrancy guard covers `swap` and `exitHatch`.
- **Agents:**
  - Each one pays, decides, records and trades with its own key. No key is shared between roles.
  - Topic submit keys enforce who can write.
  - A model failure means hold.
- **Herald:**
  - Malformed reads are refused before payment.
  - Signed posts: unknown signers, replays, stale timestamps and bad bodies are all rejected (tested).
  - Each item's hash is anchored in order.

## Where phases 2–3 leave each prize

| Target | Required | Status |
|---|---|---|
| Hedera Smartest DeFi: AI decides and executes a DeFi action | Allowed and refused swaps by AI agents | **Done:** the herd run, 2 settled, 1 held + Midnight, 2 refused, all decided by models |
| Hedera: README explains how the agent decides | Section | **Done** (M-5) |
| Hedera extras: HCS audit trail, x402 data, multiple agents, guardrails, live data | Topic ids, settlements, agents table, invariants, RSS + pool | **Done.** Topics with role keys; 5 x402 settlements per run; 5 agents on 3 vendors; 8 invariants; live RSS and pool price |
| Hedera: AI that *judges* (our differentiator) | The Tribunal | **Phase 4 (next)** |
| ParticleCS: enforcement by the account itself (review D5) | Bloxchain grant suspension | Phase 6 |
| ETHGlobal finalist | Working product, demo moment, honesty | The core loop is live; the Tribunal and the measured 2×2 are what remain |
| ETHGlobal rules | History, AI disclosure, open source | Compliant; H-3 open |

## Schedule

The plan had phase 3 done by H22; it was done at about H19, so we're roughly 3 hours ahead. Next gate: the full loop by H30, meaning herd → Midnight → Tribunal Mirage verdict → halt extended. Feedback session: tonight 23:30 IST (H25).

## Open actions

| # | Owner | Action | By |
|---|---|---|---|
| 1 | Team | ~~Rewrite the five persona texts~~ Done 4 Dec by Claude Code at the team's request (recorded in `AI_USAGE.md`), so H-3 now rests on the Mirage headlines, README wording and video | Before the drill campaign (phase 7) |
| 2 | Team | Feedback session: show the herd run; ask whether planning docs count as designs | Tonight, 23:30 IST |
| 3 | Claude | Contract fixes 2.8a/b, in the 5.4 redeploy | Phase 5 |
| 4 | Claude | Phase 4: Tribunal, then re-check `docs/SUBMISSION.md` (M-9) | H30 |
