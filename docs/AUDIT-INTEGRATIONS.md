# Integration audit (every outside system, live)

**When:** Sat 5 Dec 2026, 11:50–14:50 IST (06:20–09:20 UTC). It started right after the server redeploy that put the phase 6–7 fixes live.

**Scope:** only the integrations. Each outside system the project depends on was checked against the real service, now, not from code or old records. Code quality was covered by `docs/AUDIT-PHASE6-7.md`.

**Auditor:** Claude Code, at Nixon's request.

**Result:**
- Every integration is live and working. There are no critical or high findings: 2 medium, 2 low and 2 notes.
- **Seen working by itself after the redeploy, with no drill:**
  1. A real news item reached Herald and was anchored on HCS.
  2. All five agents paid for it over x402.
  3. Each decided with its own model family (Groq, Gemini, local Qwen).
  4. Each recorded its decision on Chronicle from its own account.
- **Not yet seen since the redeploy:** a trade, and the halt that follows a herd (I-2). Only a Mirage drill exercises those, and it spends the Clock's last restriction in the rolling 24 hours.

## The server, after the redeploy

Redeployed at 06:20 UTC with `deploy/vm-env.sh` and `setup.sh`. The server now runs `6e733a2`, which includes the re-quote fix (phase 6–7 audit H-2).

| Check | Result |
|---|---|
| Services | Herald, Tribunal, Variants and keeper: active, 0 restarts in 3 hours |
| Server env | 0 forbidden keys (operator, drill publisher, Bloxchain) |
| Exposure from outside | Only 22, 80 and 443 answer. Herald's 4021 and Ollama's 11434 are closed. HTTP redirects to HTTPS (308) |
| TLS | Let's Encrypt, valid to 4 Mar 2027 |
| Host | Clock synced over NTP; automatic security updates on; 1.2 of 3.9 GB RAM used; disk 19% |
| Ollama | Running `qwen2.5:3b` |

## Each integration

| Integration | What we checked, live | Result |
|---|---|---|
| **Hedera JSON-RPC relay (Hashio)** | `eth_chainId`; the Clock's `state()` | Chain 296; Dawn |
| **Mirror node** | The Clock's `state()` through `contracts/call`; topics; balances; transactions | Dawn, same as the relay |
| **Contract verification (Sourcify)** | The Clock and all five Bunkers | Exact match, runtime and creation, all six |
| **SaucerSwap V2 and HTS (DUSD)** | Live suite, `ops/test/live/drill-pool.test.ts` | 4 of 4 pass:<br>- SaucerSwap's own WHBAR/DUSD pool at 0.15%;<br>- DUSD has a fixed supply and no keys;<br>- our swap math equals SaucerSwap's QuoterV2 on the pool as it is now;<br>- the Clock prices on this pool and counts all five Bunkers |
| **HCS** | Latest messages on all three topics | [Chronicle](https://hashscan.io/testnet/topic/0.0.11727739) #399–403 and [Herald log](https://hashscan.io/testnet/topic/0.0.11727741) #24 were written after the redeploy. [Verdicts](https://hashscan.io/testnet/topic/0.0.11727740) is readable; its last message is from the 4 Dec drills, since there has been no hearing since |
| **x402 through Blocky402** | Blocky402's `/supported`; a paid read from the laptop to the public HTTPS Herald; the live suite | Blocky402 lists Hedera. The paid read [settled](https://hashscan.io/testnet/transaction/0.0.7162784%401796451856.231190277): Herald +0.001 HBAR, the payer −0.001 HBAR. Live x402 tests 3 of 3 |
| **Real news feeds** | Herald's start-up and the first new item | Three feeds (Cointelegraph, Decrypt, The Block) marked their existing items as seen. A new Cointelegraph item arrived at 07:53:19 UTC as Herald item 1 and was anchored as Herald log #24 |
| **Agents end to end (Agent Kit, x402, models, HCS)** | What the five agents did with that item | Each paid Herald 0.001 HBAR for it (below), decided, and wrote the decision to Chronicle from its own account. All five held. Delta's record carries the item's hash (`basis`), the evidence fix from the phase 4–5 audit at work |
| **Model providers, from the server** | One minimal call per model with the server's own keys (status codes only) | `gemini-3.5-flash-lite` 200; Groq `gpt-oss-120b` 200; Groq `gpt-oss-20b` 200; Ollama `qwen2.5:3b` 200. Judge A's `gemini-3.5-flash` returned **429 at 06:24 and 200 at 09:15** (I-1) |
| **Judges, live suite** | `tribunal/test/live/tribunal.test.ts` | Judges B and C read the drill headline correctly. Judge A failed only on its quota. The live suite passed 28 of 30, and both failures are that quota |
| **Mainnet evidence** | Live suite | Fresh mainnet blocks, a real 24-hour HBAR move from SaucerSwap's mainnet pool, and the herd's cited headline found from Chronicle |
| **Keeper** | The Clock's transactions | It pokes every 12 minutes from its own account and resumed after the restart: 06:26:51, then [08:51](https://hashscan.io/testnet/transaction/0x5e4623c3f7c3843876cf5cc1bad9c10f22ff412d10caf56434f551f695775eba), [09:03](https://hashscan.io/testnet/transaction/0x02e9240b537dac3a59a169bd3ae99569a57b07a8b3f8ba0bdaa7da8c3d2cf126), [09:15](https://hashscan.io/testnet/transaction/0x02196ff40d40fd87afd48336eb63d34e62af095bba67a99ea4277c7cd5a00edb) UTC |
| **Bloxchain on Base Sepolia** | A keyless read of the account's state, made "as" the broadcaster, since Bloxchain reads are role-gated | Chain 84532. The account is deployed. The agent role holds the swap grant, which is correct at Dawn. The account holds both drill tokens, and the Uniswap pool has liquidity. The last suspend and restore were at 05:26 and 05:39 UTC (`docs/DEPLOYMENTS.md`) |
| **GitHub Actions** | The last three pushes | All green, the merge of pull request #1 included |
| **Nexus** | — | Not hosted at the time of this audit. **Hosted later the same day** at https://doomsday-nexus.vercel.app (`docs/DEPLOYMENTS.md`) |

**The agents' x402 payments for item 1** were all 0.001 HBAR to Herald, each settled by Blocky402:
- [Gamma](https://hashscan.io/testnet/transaction/0.0.7162784%401796457196.064250081)
- [Beta](https://hashscan.io/testnet/transaction/0.0.7162784%401796457196.639077100)
- [Delta](https://hashscan.io/testnet/transaction/0.0.7162784%401796457197.931495812)
- [Alpha](https://hashscan.io/testnet/transaction/0.0.7162784%401796457199.391178967)
- [Epsilon](https://hashscan.io/testnet/transaction/0.0.7162784%401796457199.609930271)

**Balances at 06:24 UTC (HBAR):**

| Account | Balance |
|---|---|
| Operator | 916.08 |
| Herald (also the keeper) | 24.64 |
| Each agent | about 38 |
| Each judge | 10.00 |
| Drill publisher | 2.00 |

**On Base Sepolia (ETH):**
- the broadcaster has 0.000217, which pays for every suspend and restore;
- the owner has 0.000102.

## Findings

| ID | Sev | Finding | Action |
|---|---|---|---|
| I-1 | Med | **Judge A's Gemini quota is shared between testing and the live server.** The live tests and the campaign use the same key as the server's judge A. When testing used up the free tier, the server's judge A was out too (429 at 06:24 UTC, back at 09:15). Any hearing in that window would have had two judges. That's safe (no ruling means the halt runs its capped 15 minutes), but it's one family short. This confirms M-2 from both earlier audits | Give the server's judge A its own key, from a separate Google project. Keep the current key for testing |
| I-2 | Med | **The trade path hasn't run since the redeploy.** Real news reached all five agents and every one held, so nothing has yet exercised, live:<br>- the Agent Kit swap through a Bunker;<br>- SaucerSwap;<br>- the re-quote fix (H-2);<br>- the Meter, Midnight, the hearing and the votes;<br>- the Base Sepolia watcher.<br>The last on-chain runs were before the fix | Run `npm run drill:mirage -- 1 --to-dawn` from the laptop. Judge A has quota again, and the Bloxchain watcher should be running on Mithilesh's machine. **It spends the Clock's last restriction** (1 left in the rolling 24 hours) |
| I-3 | Low | **Two Bloxchain watchers raced.** The restore at 05:39:58 UTC [settled](https://sepolia.basescan.org/tx/0xefc8284a5aaa8b99395e388aefb4a2b1b52c30da1ee0a154de446c4acd2e9205). An identical restore one second later [reverted](https://sepolia.basescan.org/tx/0x0f41841d461fc92785356271a423349eb1be060bcf4f5182dca909ac78e7a987) with `InvalidNonce(11, 12)`, so two processes acted on the same Dawn. It was harmless, because Bloxchain's nonce check refused the duplicate, but it wasted gas and isn't in the phase 6–7 audit | Run exactly one watcher. Recorded here |
| I-4 | Low | **Upstream hiccups:** the Hashio relay answered `FAIL_INVALID` to read calls from 08:19 to 08:22 UTC. That caused 9 keeper and 2 agent tick failures | **Accepted** (as L-2 in the phase 4–5 audit). Each was retried on the next tick, no service restarted, and the keeper's next scheduled poke went through |
| N-1 | Note | **Base Sepolia gas runway:** a suspend costs about 0.0000037 ETH and a restore about 0.0000050 ETH, so the broadcaster's balance covers about 45 actions. The owner only pays for setup | Enough for the hackathon. Top up the broadcaster before a day of drills |
| N-2 | Note | **The watcher's liveness (phase 6–7 audit H-1) can't be seen from the chain while the Clock is at Dawn.** An idle watcher sends nothing | It shows only at the next Midnight: I-2's drill is that check |

## Open actions

| # | Owner | Action |
|---|---|---|
| 1 | Nixon | A separate Gemini key for the server's judge A (I-1), then redeploy the env (`deploy/vm-env.sh` + `setup.sh`). **Done, 5 Dec ~22:15 IST:** the server runs on its own key (`SERVER_GEMINI_API_KEY`, `deploy/README.md`), and judge A answers on it (200). Laptop tests keep a separate key |
| 2 | Nixon + Mithilesh | **Hedera half done** (I-2): the Mirage drill at 09:31 UTC tripped, all three judges voted Mirage, and the re-quote fix carried the herd (`docs/DEPLOYMENTS.md`). **Base half still open:** the watcher's laptop was offline from 09:31 to 10:03 UTC (Mithilesh's report; its catch-up transactions are at 10:02–10:03). Keep it online during the next Midnight |
| 3 | Mithilesh | One watcher process only (I-3); top up the broadcaster before drill days (N-1) |
| 4 | Team | Host Nexus (M-5, carried). **Done:** https://doomsday-nexus.vercel.app |
