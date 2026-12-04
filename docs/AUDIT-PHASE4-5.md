# Phase 4–5 audit

**When:** Sat 5 Dec 2026, 01:20–02:20 IST (about H27 of 72).

**Scope:** everything since the phase 2–3 audit: 26 commits, 102 files.
- The Tribunal, with mainnet evidence.
- The v2 contract fixes and the redeploy onto our own drill pool.
- The agents' new behaviour: price trigger, retries, pace-aware sizing.
- The drills (Mirage, Collapse, replay, spike), the keeper, Nexus.
- The Azure deployment, and the move to Node 22.

**Auditor:** Claude Code, at the team's request. The team reviewed the findings.

**Result:**
- No critical findings: 3 high, 6 medium, 7 low.
- Fixed:
  - both technical highs: the server held keys it didn't need; the top-up script drained the operator;
  - the evidence-integrity bug (M-1);
  - the stale facts in the docs (M-4).
- Still open:
  - the team's human-contribution items;
  - three decisions or actions for the team;
  - the documented Low items.

## How we audited

Same method as `docs/AUDIT-PHASE1.md` and `docs/AUDIT-PHASE2-3.md`, plus two areas this time: on-chain configuration and the live server.

| Area | Check |
|---|---|
| Repo = chain | Compared each v2 contract's runtime bytecode with a fresh build, masking only immutables, and compared the metadata hashes. Re-checked Sourcify. Checked git for any change to `contracts/src` since the deploy |
| On-chain config | Read back every Clock threshold, the judges, operator, pool and tokens, the bound list, and each Bunker's agent, owner, Clock, router, fee and caps |
| On-chain claims | Re-queried every transaction cited in `docs/DEPLOYMENTS.md`, `README.md`, `docs/SUBMISSION.md` and `docs/SPIKES.md`, and matched each outcome to the line that cites it |
| Secrets | Searched the middle 32 characters of all 17 keys and API keys in the full git history, every file git can see, the saved runs, and the server's service and setup logs |
| Build and tests | Node 22.23.5: strict tsc, unit and live suites, Foundry fmt, lint, unit, invariant and fork tests, the Nexus build, `npm audit` on both apps, CI on the last 10 pushes |
| Code review | Every changed file, read again for correctness, failure handling and abuse, in order of risk: contracts, Tribunal, agents, keeper, shared modules, Nexus, drills and ops, deploy scripts |
| Live server | Firewall rules, ports reachable from outside, SSH configuration, automatic updates, the service user, memory, restarts, 20 minutes of live logs, the SSH login history |
| Prompt safety | How headlines reach the agents and the judges, and the worst a crafted headline can do |
| Operations | HBAR budgets, model quotas, the restriction budget |
| Docs and prize rules | Every claim in the judge-facing docs against the chain and the code |

## Findings

| ID | Sev | Finding | Status |
|---|---|---|---|
| H-1 | High | **The server held keys it didn't need.** Setup copied the whole of `.env` and `.env.accounts` to the VM: the operator key (it owns the Clock and every Bunker, and holds the treasury), the drill publisher's key, both Bloxchain keys and an unused API key. Least privilege broken on an internet-facing machine. | **Fixed.** `deploy/vm-env.sh` builds the server env from an allowlist of what the four services read: 34 names, 0 forbidden keys. `setup.sh` refuses to start if `.env` ever holds the operator, publisher or Bloxchain keys. The old file was wiped on the VM, and all four services restarted cleanly on the minimal env. The SSH log shows every accepted login came from our own address, so we're not rotating. |
| H-2 | High | **The top-up script drained the operator** to 0.03 HBAR. It had no floor, and funded the agents before Herald and the judges. | **Fixed.** `fundingPlan` funds Herald and the judges first and never takes the operator below a 30 HBAR reserve (4 unit tests). The operator was refilled from the faucet (982.95 HBAR after a safe top-up). |
| H-3 | High | **Human contribution is still thin** (carried). The Mirage headline variants (PHASES 4.4) aren't written. The persona texts were AI-written at the team's request (AI_USAGE says so). The final README wording and the video are still to do. | **Open (team).** The headline variants are needed for phase 7 anyway. |
| M-1 | Med | **The Tribunal could judge the wrong headline.** Herald keeps items in memory and numbers them from 1 again after a restart (every deploy restarts it). Judges fetched "item #N" as cited on Chronicle, so a restart between the herd's decisions and the hearing would have them rule on a different item, unnoticed. | **Fixed.** Agents now record each cited item's hash (`basis` in Chronicle decisions). The Tribunal refuses to rule if Herald's item doesn't carry that hash. Older records without hashes still work. 3 unit tests; a live ruling by judges B and C passed on the new path. **Takes effect on the VM at the next deploy.** |
| M-2 | Med | **Judge A's free-tier model quota ran out.** Today's testing used up Gemini's daily quota for `gemini-3.5-flash`. While it's out, judge A abstains: safe, because B and C can still decide 2-of-3, but one family short. The phase 7 accuracy campaign needs 40+ judge-A calls. | **Open (team).** Before phase 7, give the judges a separate API key (another Google project) or a paid tier for the measurement day, and spread runs over the daily reset. Agents Alpha and Gamma use `flash-lite`, which has its own quota. |
| M-3 | Med | **The phase 7 method is undecided** (carried). The Clock applies at most 3 Mirage halts a day, each run takes about 25 minutes to get back to Dawn, and real-news runs can't be scheduled. | **Open (team decision).** Recommended: measure judgement accuracy at scale off-chain (≥20 fake and ≥20 real headlines, real judges, no votes), plus a few on-chain runs per condition. |
| M-4 | Med | **Judge-facing docs had stale facts:** SUBMISSION's test count (56, now 62), UX naming judge B "Llama", the TRD's Bloxchain port with a `requestExit` that doesn't exist, the README saying phases 1–4, an open PRD question already answered. | **Fixed.** The full SUBMISSION rewrite is phase 8 (open). |
| M-5 | Med | **Nexus isn't hosted,** so judges have no dashboard link. | **Open (team).** Vercel, Root Directory `nexus`. |
| M-6 | Med | **Nothing alerts on low balances.** The agents' gas, Herald's anchors and the keeper's pokes fail quietly when an account runs dry; the drained operator was noticed by chance. | **Partly fixed:** `npm run topup` now reports every shortfall. Running it is a daily operator task from the laptop; the operator key stays off the server by design (H-1). |
| L-1 | Low | `sync()` is permissionless and values a vault at the pool's spot price, so whoever can move the pool picks the moment values refresh. | **Accepted.** It's the same spot-price trust `report()` already has (TRD), bounded by the 40% Petrov Switch and relative across vaults. Production would use a TWAP. |
| L-2 | Low | Upstream hiccups: 7 transient errors in 20 minutes on the VM (Hashio reverting view calls, a mirror 404, a timeout). | **Accepted.** Each is retried on the next tick; no service restarted. The public endpoints come with no SLA. |
| L-3 | Low | After a Tribunal restart within 15 minutes of an Incursion, a judge that abstained posts its abstention again. | **Accepted.** Rare and harmless: it can't vote twice, it only shows twice on HCS. |
| L-4 | Low | The keeper signs with Herald's key: one key, two jobs. | **Accepted.** Both run on the server anyway, and a poke is permissionless and can only tighten. |
| L-5 | Low | The VM's SSH key has no passphrase, and root may log in by key (the Azure default; no root key is installed). | **Accepted** for a hackathon VM; add a passphrase if the key leaves this laptop. |
| L-6 | Low | Herald's store is in memory: items are lost on restart. | **Accepted.** Their hashes stay anchored on HCS, and M-1 keeps judgements tied to the exact item. |
| L-7 | Low | Herald's replay protection for signed posts is in memory (carried from phase 2–3 L-1). | **Accepted.** |

## Verified correct

- **Repo = chain.** All six v2 contracts match a fresh build byte for byte, metadata hash included. Sourcify has exact runtime and creation matches. No commit has touched `contracts/src` since the deploy.
- **On-chain config:** 53 of 53 values as documented: thresholds, judges, operator, pool, tokens, the five bound Bunkers, and their agents, owner, router, fee and caps.
- **On-chain claims:** all 58 transactions cited in the docs exist and match their lines: 43 contract calls succeeded, 13 refusals reverted as documented, and 2 x402 settlements.
- **Secrets:** none of the 17 keys or API keys appears in git history, any of the 168 visible files, the saved runs, or the server's logs. The server's `.env` is mode 600, owned by the service user, and holds no key it doesn't use (H-1).
- **Build and tests, on Node 22.23.5:**
  - strict tsc;
  - 84 unit tests;
  - Foundry: 62 unit and fuzz tests with all 8 invariants, and 8 fork tests on the deployed v2 Clock; fmt clean, 0 lint findings;
  - Nexus: typecheck and build;
  - `npm audit`: 0 on both apps;
  - CI: green on the last 10 pushes.
  - The live suite passed 30 of 30 earlier in the audit. On the re-run after the M-1 fix, the two tests needing judge A failed on its exhausted quota (M-2), and the same ruling with B and C passed.
- **The server.**
  - Exposure: only 22, 80 and 443 are open. Herald's 4021 and Ollama's 11434 are closed from outside, and HTTP redirects to HTTPS.
  - Hardening: password SSH is off, and automatic security updates are on.
  - Services: all four run as a non-root user with 0 restarts, about 550 MB used and 2.7 GB free.
- **Prompt safety.**
  - Headlines reach both agents and judges as JSON-quoted data.
  - Model output is schema-bound, and the judges' key terms are filtered against the headline itself.
  - The verdict is set by code. The worst a crafted headline can do is draw a Mirage, which means a halt of at most 15 minutes, at most 3 a day. It never loosens anything.

## Where phases 4–5 leave each prize

| Target | Status |
|---|---|
| Hedera Smartest DeFi: AI decides and executes, plus the extras | **Strong.** Agents trade on a real SaucerSwap pool through the Agent Kit; three AI judges with on-chain votes; HCS audit trail; x402; a keeper; drills with on-chain records; all of it running always-on |
| Hedera: "how the agent decides" | **Done** (README) |
| ParticleCS: enforcement by the account (D5) | **Phase 6, teammate** (`docs/TEAMMATE.md`) |
| ETHGlobal finalist: working product, demo moment, honesty | The product is live. Still missing: the measured table (phase 7), the hosted dashboard, the video |
| ETHGlobal rules | History and AI disclosure are compliant. H-3 is open |

## Open actions

| # | Owner | Action | By |
|---|---|---|---|
| 1 | Team | **Redeploy the server** (push, then `vm-env.sh` + `setup.sh` as in `deploy/README.md`) so M-1 is live | Before any further drill |
| 2 | N | Write the Mirage headline variants (H-3, PHASES 4.4) | Before phase 7 |
| 3 | Team | Decide the phase 7 method (M-3); plan the judge-A quota (M-2) | Before phase 7 |
| 4 | N | Host Nexus on Vercel (M-5) | Before submission |
| 5 | Team | `npm run topup` daily from the laptop (M-6) | Daily |
| 6 | Teammate | Phase 6.1, the ParticleCS port (`docs/TEAMMATE.md`) | Sat 22:30 IST (H48) |
| 7 | Team | Phase 8: rewrite SUBMISSION, finish README "What's real", the video | Sun |
