# Phase 1 audit

**When:** Fri 4 Dec 2026, 03:20–03:45 IST (about H5 of 72).
**Scope:** everything in the repo at `e16d960`, plus the testnet state it claims: phases 0 and 1 of `docs/PHASES.md`.
**Auditor:** Claude Code, at the team's request. The team reviewed the findings.
**Result:** no critical findings. 3 high, 7 medium, 8 low. **All but four are fixed in this pass**; the four left open are actions only the team can take, listed at the end.

## How we audited

Every claim was checked against a primary source, not taken from our own notes.

| Area | Standard or reference | How it was checked |
|---|---|---|
| On-chain claims | The chain itself | Re-queried every tx in `SPIKES.md`: Hedera mirror node `/contracts/results` and `/transactions`; Base Sepolia receipts with `cast` |
| Secrets | OWASP ASVS v4 V6 (stored secrets), 12-Factor III (config) | Searched all git history for each of the 14 real keys; file modes; `.gitignore` coverage |
| Input handling | OWASP ASVS V5 (validation) | Live probes of Herald: browser headers, bad queries, unknown routes, HEAD |
| Dependencies | OWASP Top 10 A06 (vulnerable components) | `npm audit --omit=dev`; version pins against npm |
| Solidity | SWC registry, Foundry lint and fmt | `forge build`, `forge fmt --check`, fresh-checkout build |
| TypeScript | Strict mode, no unsafe casts | `tsc` (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), test run |
| Bloxchain port | Bloxchain `integrator-checklist.md` and getting-started §7–9 | Pinned versions, official addresses, direct EOA mint with catalog gas, inner-status assertion, whitelist plus role locks |
| Hedera | Hedera EVM docs, kickoff kit §1–2 | Explicit association, fixed gas on refusals, one SDK copy |
| x402 | `@x402/hedera` README, Hedera x402 skill | Facilitator pays fees, `payTo` is an account id, client spend controls, resource server holds no keys |
| Event rules | ETHGlobal rules (`docs/hackathon/winning.md` §A–F) | From Scratch, commit history, AI disclosure, open source, licence |
| Prize fit | Hedera Smartest DeFi checklist (kickoff kit §9), ParticleCS track text, judging rubric | Mapped what phase 1 proves against what each requires |

## Findings

Severity: **High** = could cost eligibility or money, or misleads a judge. **Medium** = a judge or a user would notice. **Low** = hygiene.

| ID | Sev | Finding | Evidence | Status |
|---|---|---|---|---|
| H-1 | High | Pre-kickoff research and idea specs (`docs/hackathon/`, 7,354 lines) were committed in one go with no note saying what they are. Under From Scratch rules ("no prior project-specific designs") and "no large commits", an unexplained bulk import reads badly. | `c76bfc1`; file dates 2–3 Dec, all before the 22:30 kickoff | **Fixed.** Added `docs/hackathon/README.md` (dates, what each file is, no code) and an `AI_USAGE.md` entry. We keep the files: hiding research that informed the project would be worse than showing it. |
| H-2 | High | All code so far is AI-written. The human contribution is decisions, accounts, funding and commits. ETHGlobal can strip finalist and partner eligibility without "meaningful team contribution". | `AI_USAGE.md` code table | **Open, tracked.** The human-owned items are fixed in `PHASES.md`: at least two invariant tests (2.5), persona prompts (3.5), Mirage headlines (4.4), README wording, the video. The first one is in phase 2. |
| H-3 | High | Herald asked for payment *before* validating the query, so an agent paid and then got a 400. That charges for nothing. | `curl /items?limit=999` → 402 | **Fixed.** Validation now runs before the paywall. 4 new test cases cover `limit=999`, `limit=0`, `since=-1` and `since=abc`. |
| M-1 | Med | 7 production dependency advisories (4 high), all from `ws` below 8.23 via viem and ethers. | `npm audit --omit=dev` | **Fixed.** `overrides.ws = 8.23.1`; audit shows 0; CI fails on any new high. |
| M-2 | Med | No licence file, so GitHub showed "no license". The repo must be open source. | GitHub API `license: null` | **Fixed.** MIT `LICENSE`; `"license": "MIT"` in `package.json`. |
| M-3 | Med | The README had no way to run anything and no proof, and its Status section was stale. Judges read the README first. | `README.md` | **Fixed.** Proof table with links, run instructions, layout, licence. |
| M-4 | Med | Docs drifted from reality: TRD priced Herald at "0.1¢" (it's 0.001 HBAR); the TRD didn't mention the Agent Kit (DECISIONS 005) or `shared/`, `ops/`, `ports/`; `SPIKES.md` said "about 990 HBAR left" (it's 884.7); `PHASES.md` had no progress. | Diffed against code and chain | **Fixed.** |
| M-5 | Med | No CI, so nothing proved the build on a clean machine. | Repo | **Fixed.** `.github/workflows/ci.yml`: `npm ci`, typecheck, tests, prod audit; `forge install` from scratch, `fmt --check`, `build`. The contracts job was dry-run from a fresh checkout. |
| M-6 | Med | Four decisions taken in phase 1 weren't recorded: facilitator choice, toolchain pins, Base Sepolia, frozen spikes. | `DECISIONS.md` | **Fixed.** Entries 007–010. |
| M-7 | Med | Mid-audit, formatting and lint fixes were applied to `SwapSpike.sol`. That contract is already deployed, so the repo source would no longer match the bytecode on-chain, which breaks verification. | Our own change, caught before commit | **Fixed.** Restored the deployed source byte for byte from `3dbffc4`. `src/spike/` is now excluded from fmt and lint (DECISIONS 010). Build shows 0 warnings. |
| L-1 | Low | `scripts/setup-hcli.sh` passes the key to `hcli` as an argument, which `ps` can see while it runs. | Script | **Accepted.** Testnet key, single-user machine, the command runs for under a second; hcli has no stdin option. Recorded here. |
| L-2 | Low | `create-accounts.ts` logged the new account id only after writing the key file. A write failure would leave a funded account nobody could find. | Code | **Fixed.** It logs the public id first. |
| L-3 | Low | Herald's store accepted a blank `source`. | Code | **Fixed,** with a test. |
| L-4 | Low | `as never` cast in the Bloxchain spike hid a type. | Code | **Fixed.** Uses the SDK's `OfficialAddressesFile`. |
| L-5 | Low | GitHub repo has no topics. | GitHub API | **Open (team, 1 min).** |
| L-6 | Low | Spike leftovers: `SwapSpike` holds 10.69 USDC and 0.425 WHBAR; the governed account holds 999 drill A and 1,000 drill B. | Chain | **Accepted.** Testnet, labelled, harmless. |
| L-7 | Low | hcli operator not set; HashPack and `/mcp` sign-in not done. | `hcli network list` | **Open (team).** Not blocking phase 2. |
| L-8 | Low | Ollama isn't installed, so the third model family isn't ready. | `which ollama` | **Open (team).** Needed by phase 3 (H10). |

Two suspected issues turned out fine:
- **The browser paywall path works.** A browser gets an HTML 402 page and Herald stays up, even though `@x402/paywall` is not installed.
- **The "`ws@1.0.7`" in the dependency tree is `isows`,** not `ws`.

## Verified correct

- **On-chain: 12 of 12 claims hold.**
  - Hedera: 5 SUCCESS, 1 `CONTRACT_REVERT_EXECUTED` as claimed, and the x402 transfer SUCCESS.
  - Base Sepolia: mint, two batches and the allowed tx succeeded; the refused tx reverted.
  - Token balances afterwards match.
- **Secrets:**
  - None of the 14 real keys appears anywhere in git history or in tracked files.
  - `.env` and `.env.accounts` are mode 600 and git-ignored, and keys were never printed.
  - Herald holds no private key.
- **Build and tests:**
  - `tsc` strict is clean, and 13 of 13 tests pass.
  - `forge build` passes with 0 lint warnings; fmt is clean.
  - `npm audit` shows 0.
  - There is one copy of `@hiero-ledger/sdk` (2.90.1).
- **Sponsor packages are current:** `@bloxchain/sdk` 2.0.2 and `@x402/hedera` 2.33.0 are both the latest on npm.
- **Keys work:**
  - Gemini and Groq both answer 200, and Blocky402 testnet is healthy.
  - Hedera has 884.7 HBAR plus 94 HBAR across the role accounts; Base Sepolia has 0.00025 ETH (owner) and 0.00009 ETH (broadcaster).
- **Bloxchain integrator checklist:**
  - versions are pinned exactly and the official address file comes from the package;
  - the mint is a direct EOA call with the catalog gas limit;
  - every batch asserts inner `COMPLETED`;
  - both locks (whitelist and grants) are in place;
  - the refusal was sent with fixed gas so it lands on-chain.
- **Hedera:** association is explicit (response code 22), refusals are sent with a fixed gas limit, and HTS approvals go through the ERC-20 facade.
- **x402:** the client has a spend cap (0.002 HBAR per payment); `payTo` is an account id; the facilitator pays the fee, so the agent's cost is exactly the price.
- **Git:**
  - 13 commits in about 2 hours, all pushed and authored by the team account.
  - The two large commits are a lockfile and the documented research record.

## Where phase 1 leaves each prize

| Target | Required | Proven now | Still to build |
|---|---|---|---|
| Hedera Smartest DeFi: an AI decides and executes a DeFi action | Allowed and refused swap from the agent's vault | The swap and refusal mechanics from a contract (spike) | The real BunkerVault and Clock (phase 2), agents deciding (phase 3) |
| Hedera extra: pays for its own data with x402 | Settlement tx with the agent as payer | **Done:** Variant Alpha paid Herald | Agents doing it in their loop |
| Hedera extras: guardrails, HCS audit trail, multiple agents | Invariant tests, topic ids, agents table | Role accounts for 5 agents and 3 judges exist | Phases 2–4 |
| ParticleCS: allowed and rejected on-chain, latest SDK, official addresses, feedback form | Tx links and video | **Done** with drill tokens | Swap to the vault's `swap`/`requestExit` (6.1), video, feedback form |
| ETHGlobal finalist: Technicality, Originality, Practicality, Usability, WOW | A working product with a demo moment | Foundations only | Phases 2–7; the 2×2 and the Mirage drill are the WOW |
| ETHGlobal rules: From Scratch, history, AI disclosure, open source | Clean record | **Compliant** after H-1, M-2 | Keep committing hourly; close H-2 |

## Schedule

Plan: spikes finish by H6. Actual: all four spike gates passed by H4.5, including the Bloxchain spike, which wasn't due until a teammate had a wallet. We're about 1 hour ahead. The next hard gate is H14: one Sealed and one settled transaction from the real contracts.

## Open actions

| # | Owner | Action | Needed by |
|---|---|---|---|
| 1 | Team | Write at least two invariant tests yourselves (PHASES 2.5); closes H-2 | Phase 2 |
| 2 | Team | Decide solo or teammate (PHASES 0.7) | Fri 23:30 IST feedback session |
| 3 | Team | Install Ollama and `ollama pull qwen2.5:7b` (L-8) | H10 |
| 4 | Team | GitHub topics; run `bash scripts/setup-hcli.sh`; HashPack + `/mcp` sign-in (L-5, L-7) | Any time |
