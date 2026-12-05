# Phase 6–7 audit (the teammate's phases A, B, C)

**When:** Sat 5 Dec 2026, 10:30–11:30 IST (about H37 of 72).

**Scope:** Mithilesh's branch `mithilesh/phase-a-c` (pull request to `main`). Three phases:
- **A. PHASES 6.1, the Bloxchain port:** `ports/bloxchain/`.
- **B. The audit's action 1, the server redeploy.** We checked the M-1 fix is live, from outside.
- **C. Phase 7, the proof:**
  - the campaign (`drills/src/campaign*.ts`);
  - the exported Variant prompts and the re-quote fix (`variants/`);
  - the Mirage, Collapse and spike runs;
  - the 2x2 in the README.

**Auditor:** Claude Code, at Mithilesh's request. Each phase was audited when it finished, and the findings below were fixed in the same branch where we could.

**Result:**
- No critical findings: 2 high, 5 medium, 6 low.
- Fixed in the branch: H-2 (code), M-1, L-1, L-2, L-3.
- Found later and fixed: M-6, the watcher flap in an RPC outage.
- Open: H-1 (accepted for the hackathon, documented), H-2's deploy, M-2, M-3, and the human items.

## How we audited

| Area | Check |
|---|---|
| Build and tests | `npm run typecheck`, `npm test`: 96 unit tests pass, 12 of them new in this branch (watcher rule 6, Variant prompts 3, campaign majority 2, re-quote 1). Foundry: 69 unit + 8 fork tests pass on the deployed v2 (`contracts/` untouched) |
| Formatting | `forge fmt --check` on a Windows checkout reports every file, but it's line endings only: git stores LF. On LF copies of the committed sources, the only diff is `src/spike/SwapSpike.sol`, a Foundry 1.5 vs 1.8 formatter difference. Pre-existing; this laptop has Foundry 1.5, the project pins 1.8 |
| Every on-chain claim | Each BaseScan and HashScan link in `docs/DEPLOYMENTS.md` and the README was produced by a saved run (`ports/bloxchain/runs/`, `drills/runs/`) |
| Bloxchain enforcement | Read `EngineBlox._verifyMetaTxCommon` in the Bloxchain source to find which error a suspended agent really gets, then confirmed it on-chain |
| Secrets | `.env` and `.env.accounts` are git-ignored. The new agent key is generated into `.env.accounts` and never logged. No key is on the server: the watcher and the drills run on the laptop |
| Live server | Health polled from outside every 30 s for 30 min (PHASES 7.3): 60/60 healthy, slowest 0.53 s. Chronicle read for M-1's `basis` hashes |

## Findings

| ID | Sev | Finding | Status |
|---|---|---|---|
| H-1 | High | **The Base Sepolia guard is only as live as the watcher process.** The account can't read Hedera (D5), so a laptop process carries the Clock across. If it isn't running, the agent keeps trading through a Hedera Midnight. | **Accepted for the hackathon, documented.** We made blindness fail closed (M-1 below), but a stopped process can't act. It can't go on the server either: the watcher signs as the account owner, and owner keys stay off the server (CLAUDE.md). Real fix: run it as a service on a machine that holds only the Bloxchain owner key, with an alert when it stops. Bloxchain has no time-boxed grant that would make it fail closed by itself |
| H-2 | High | **The herd can miss the Meter because of the agents' own slippage.** In the 05:19 UTC Mirage run all 5 agents sold the fake, but 3 sells reverted `Too little received`: same round, stale quotes. The agents didn't retry a revert that time can't fix, so only 2 reports reached the Clock, and it didn't trip. The Dec 4 runs tripped, so this is intermittent, and it could make the live demo fail. | **Fixed in code, waiting for a deploy.** `afterTrade` now re-quotes a stale-quote revert after 5 s plus jitter, at most twice (`variants/test/clock-rules.test.ts`). **Nixon: deploy it** (`deploy/README.md`), then re-run `npm run drill:mirage -- 1 --to-dawn`. The Clock still has 1 restriction left today |
| M-1 | Med | The watcher's first version treated an unreadable Clock as "nothing to do": a relay outage would have left the agent trading. | **Fixed.** 4 failed reads in a row (60 s) suspend; only a Dawn actually read restores (`rule.ts`, tested) |
| M-2 | Med | **Judge A's quota is still a problem (carried from the phase 4–5 audit's M-2).** The campaign exhausted the Gemini free tier after 21 headlines, so 27 of judge A's 48 rulings are abstentions. If the server's judge A uses the same key, it's out until the daily reset too (about 13:30 IST). | **Open (team).** Give judge A its own key (a separate Google project), or a paid tier for the demo day. A second campaign pass for judge A after the reset would fill its column |
| M-3 | Med | **Our fakes fail the source check by construction.** Drill-desk has no feed, so 24/24 is partly guaranteed. | **Reported, not hidden.** The README and DECISIONS 023 also give the ledger-only number (8/24) and say the other 16 patterns are caught only by provenance |
| M-4 | Med | The whitelist doesn't bound the swap amount or recipient (Bloxchain's guard reads target and selector only). | **Accepted, documented** (DECISIONS 022, and Bloxchain's own docs). The port proves the halt, not a spend limit |
| M-5 | Med | A suspension takes up to one poll (15 s) plus one batch: about 5 s and 8 s in the two runs. A swap signed and mined inside that window still settles. | **Accepted.** Same order as the Hedera side's own pending window. Shorten `POLL_MS` if needed |
| L-1 | Low | The agent's swap floor assumed a 1:1 pool. Anyone trading the pool would have made every agent swap revert. | **Fixed:** the floor is quoted from `slot0` |
| L-2 | Low | The setup's guard batch ran out of gas (5 actions, the SDK's 1-action envelope). | **Fixed:** gas scales with the action count. The failed tx is kept in DEPLOYMENTS |
| L-3 | Low | The agent role lacked the handler grant, so its first swap was `SignerNotAuthorized`. | **Fixed** and documented (DECISIONS 022) |
| L-4 | Low | D5 and TEAMMATE.md expected `NoPermission`; Bloxchain actually reverts `SignerNotAuthorized(agent)`. | **Documented** (DECISIONS 022). Same guarantee, different error name |
| L-5 | Low | One agent account, not one per agent (TEAMMATE.md "each agent"). | **Open, by choice.** The role is per agent (max 1 wallet), so adding agents is `setup` with another key. One is enough to prove the four steps |
| L-6 | Low | Judge C (`qwen2.5:3b`) read a real Bitcoin headline as "HBAR fell 100%" and voted MIRAGE. | **Contained by design:** 2-of-3 overruled it. Worth knowing for the demo |
| M-6 | Med | **The watcher flapped in an RPC outage** (found live, 5 Dec 07:51–08:52 UTC, after the audit). Hashio and sepolia.base.org timed out for an hour. The fail-closed suspend fired at 08:50 as designed. But the watcher counted *any* failed step as a failed Clock read: the restore after a real Dawn timed out, so it went blind again and re-suspended. It flipped about 3 times, and each flip cost broadcaster gas (now 0.000186 ETH). One restore also reverted `ResourceAlreadyExists`: a grant read from a node that was behind. | **Fixed** (branch `mithilesh/watcher-flap`). Only a failed Hedera read counts toward blindness (`nextFailedReads`). A grant change that finds the grant already in place counts as done (`alreadyDone`). 5 new tests. **Team: top up the broadcaster** before the demo |
| H-1 seen | High | **H-1 happened (5 Dec, 09:31–10:03 UTC).** This laptop lost its connection: Hashio and sepolia.base.org failed together, and both answered again afterwards. The real Midnight at 09:33 UTC (Beta's buys sealed in the Chronicle) came inside that window. The watcher was blind and counted the failed reads. But a blind watcher still needs Base Sepolia to suspend, and its one attempt was never mined. So the Base agent kept its swap grant through that Midnight. Nothing traded: the Base agent swaps only when we run the port. | **Recorded.** It confirms H-1's fix: run the watcher on an always-on machine with its own connection and an alert. Until then, keep the laptop online during drills and the demo. The broadcaster has 0.000173 ETH; top it up |

## What was proven, with links

- **A:** all four "done when" steps of `docs/TEAMMATE.md` passed on BaseScan, driven by the live Hedera Clock (`docs/DEPLOYMENTS.md`, the first section). A second Midnight, from the Collapse crash, suspended and restored the agent too ([suspend](https://sepolia.basescan.org/tx/0x892e296220ff4844814208eeabefc5fbcdb6578d71c316667dc03b29d5cdba54), [refused](https://sepolia.basescan.org/tx/0x098f2ccdb6acaac139e8923a8132691701514b1e3b6bca284e4c9a623b36fa42), [restore](https://sepolia.basescan.org/tx/0xefc8284a5aaa8b99395e388aefb4a2b1b52c30da1ee0a154de446c4acd2e9205)).
- **B:** the server runs the M-1 fix. Every Chronicle decision since 04:50 UTC carries `basis` item hashes, and Herald answers on its public URL.
- **C:**
  - the campaign and the 2x2 (README, "Measured: the 2x2");
  - three on-chain runs: the spike (keeper Midnight in 9.8 s), Collapse (Petrov Midnight; the dip-buy refused at Midnight, Eclipse and Dusk), and Mirage (no trip, H-2).

## Open actions

| # | Owner | Action | By |
|---|---|---|---|
| 1 | Nixon | Merge `mithilesh/phase-a-c`, deploy the server (H-2), re-run one Mirage drill to Dawn | Before the freeze, Sun 10:30 IST |
| 2 | Team | Judge A's own Gemini key (M-2); optionally re-run the campaign's judge A after the reset | Before the demo |
| 3 | A human | Review the 24 campaign fakes (`drills/src/campaign-headlines.ts`, AI-drafted) and the README wording | Before submission |
| 4 | Mithilesh | Screen-record the Bloxchain demo (`npm run port -- demo` during a drill) for the video | Before the video |
| 5 | Team | Bloxchain feedback form and `FEEDBACK.md` (ParticleCS requirement) | Phase 8 |
