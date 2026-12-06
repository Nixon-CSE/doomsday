# Live finalist demo (Mon 7 Dec, if selected)

**The format:** a 4-minute demo, then 3 minutes of questions. A draft for N to rehearse in their own words. Every number below is in `docs/DEPLOYMENTS.md` or a saved run.

## The day before

- [ ] **The Clock can extend a halt.** `restrictionsLeft()` ≥ 1. Only Mirage verdicts spend the budget of 3, and each slot comes back 24 hours after the verdict that used it (`docs/DEPLOYMENTS.md`, "When the next Mirage extension is available"). Every test or recorded Mirage within 24 hours of the demo leaves one fewer for it, so don't spend one on rehearsal.
- [ ] **Every vault holds HBAR:** `npm run live-check -- fund`. Run it again after every drill: the herd's sells leave the sellers' vaults with no WHBAR, and an agent with nothing to sell can't join the next herd.
- [ ] **The judges' models answer:** judge A on NVIDIA Nemotron, which needs `NVIDIA_API_KEY` in the server's env (DECISIONS 032); judge B on Groq; judge C on the server's own Qwen.
- [ ] **The server is up:** `curl https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/health`, and `systemctl status doomsday-*`.
- [ ] **The money is there:** `npm run topup`, then check the operator's and agents' balances.
- [ ] **The Base Sepolia watcher** is running on a machine that won't sleep, on a cable or reliable Wi-Fi, exactly one process. Its broadcaster holds ETH for at least 10 grant changes.
- [ ] **The laptop is ready:** plugged in, notifications off, heavy browser tabs closed (the 3D needs the GPU).

## Tabs, in order

1. https://doomsday-nexus.vercel.app, at the top.
2. A terminal in the repo, ready to post the headline:
   ```bash
   HERALD_URL=https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com npm run drill:mirage -- 1 --to-dawn
   ```
3. HashScan, on the [Clock](https://hashscan.io/testnet/contract/0.0.11730449).
4. BaseScan, on the [Bloxchain account](https://sepolia.basescan.org/address/0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5).
5. **The backup:** Nexus's live section → "Fake headline", the replay of a recorded run.

## The 4 minutes

| Time | Do | Say (draft) |
|---|---|---|
| 0:00 | Nexus at the top | "AI traders read the same news. One fake headline sends them all into the same trade in the same minute. Doomsday is the circuit breaker for that, on Hedera." |
| 0:20 | Run the drill command | "I'm posting a fake headline, labelled as a drill, to our paid news wire. Five agents on three model families pay for it with x402 and decide for themselves." |
| 0:40 | Nexus → Live | "Watch the herd meter. When three agents with half the money move the same way inside a minute, the Clock strikes Midnight, on-chain, in the same transaction." |
| 1:30 | HashScan: the trip and a refused trade | "Every risky trade after that is refused by the contract, not by us." |
| 2:00 | Nexus → council | "Three AI judges check the headline: is the source real, does anyone else carry it, does the ledger agree. The models only restate the claims; plain code decides. Two votes extend the halt; they can never loosen it." |
| 2:45 | BaseScan: `SignerNotAuthorized` | "The same Clock governs agents on other chains. This agent's own Bloxchain account on Base Sepolia refuses its swap at Midnight." |
| 3:15 | Nexus → Proof | "We measured it: 24 of 24 fakes stopped, none of 24 real stories frozen, and here are the caveats. Everything you saw is live on testnet." |

**If the live run doesn't trip within 90 s,** say so plainly. Switch to "Fake headline" in Nexus's live section; it's the recorded 09:31 run, labelled REPLAY.

## Likely questions

| Question | Short answer | Where it's backed |
|---|---|---|
| Couldn't an attacker just trip the halt on purpose? | The worst a fake can do is a 15-minute halt, at most 3 extensions a day. And it can only make the market safer, never loosen anything or move money | TRD, DECISIONS |
| Aren't your fakes easy, since they come from an unknown source? | Yes, by design they fail the source check. With the source check set aside, the ledger alone still catches 10 of 24 (2 on loose readings), and we publish that number | README "Measured" |
| What if the judges disagree, or a model is down? | No verdict means the Clock's own default: Midnight for 180 s, then paced exits. Disagreement can't loosen anything | README, `tribunal/` |
| Why three model families? | Correlated models fail together. Three families make one model's blind spot not decisive | README "How the Tribunal judges" |
| Is the price real? | The pool was made with SaucerSwap's own factory at the mainnet price, with our test dollar. The judges check mainnet | DEPLOYMENTS |
| Who runs the Base watcher, and what if it stops? | A process with only the Bloxchain owner key, kept off the server. If it can't read the Clock for 60 s it suspends the agent (fails closed). If it's stopped entirely, the Base agent isn't halted: that's documented | phase 6–7 audit H-1 |
| Can the agent drain its Bloxchain account? | No. It can only call ClockGatedSwap, which is locked to one pool, always pays the account back, and caps each swap at 25 and each hour at 100. A stolen agent key can lose at most the hourly cap, to slippage. The bare router is no longer whitelisted, and its approvals are 0 | DECISIONS 027, 029 |
| What if the watcher goes offline again? | Swaps also need a Dawn proof that lives 30 s. With no Dawn, or nobody signing, they stop by themselves. The watcher is now the faster layer, not the only one | DECISIONS 029 |
| What did AI write? | Most of the code, with our designs and decisions; every row is in `AI_USAGE.md` | `AI_USAGE.md` |
| What's next for production? | A TWAP instead of spot prices; per-agent Bloxchain accounts with spend limits; the watcher as a monitored service; mainnet | audits' open items |
