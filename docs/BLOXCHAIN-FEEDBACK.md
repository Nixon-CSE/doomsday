# Bloxchain Builder Feedback (draft for the form)

> **The current copy is in the root [`FEEDBACK.md`](../FEEDBACK.md#bloxchain)**, where the ParticleCS track asks for it. This is the draft the form was filled in from on 5 Dec, kept as it was.

**The form:** https://forms.gle/DKkTisEkeEeh7nay7, required by the ParticleCS track. A draft for N to edit and paste. Every point comes from what happened building `ports/bloxchain/` on Base Sepolia (DECISIONS 022, `docs/DEPLOYMENTS.md`, `docs/AUDIT-PHASE6-7.md`, `docs/AUDIT-PHASE6-7-REVIEW.md`).

## What we built

An AI trading agent with its own official BasicAccount on Base Sepolia. It was minted by the official BasicFactory, with `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0. The agent's runtime role may sign one call: `exactInputSingle` on Uniswap's SwapRouter02.

A Clock on Hedera halts AI-agent stampedes. When it strikes Midnight, an owner-signed role batch withdraws the agent's grant, and the account itself reverts the agent's swap with `SignerNotAuthorized`. At Dawn, the grant is restored. All four steps are on BaseScan.

## What worked well

- **The official factory and address file.** One call minted a working governed account, and the addresses matched across networks.
- **The meta-transaction model fits agents.** The agent signs off-chain and a broadcaster pays gas, so the agent's key never needs ETH.
- **Refusals are readable custom errors.** `TargetNotWhitelisted(target, selector)` and `SignerNotAuthorized(signer)` made it easy to prove that the account, not our code, refused. A judge can read both on BaseScan.
- **Role and guard batches.** Suspending and restoring one grant is one owner-signed batch, about 0.000004–0.000005 ETH on Base Sepolia.
- **`flowReadiness` / `formatFlowReadiness`.** They told us exactly which grant was missing before we sent a transaction.

## Where we got stuck (and how we got past it)

1. **A meta-transaction signer needs a grant on the handler too.** The agent's first swap reverted `SignerNotAuthorized`, although it held `SIGN_META_REQUEST_AND_APPROVE` on `exactInputSingle`. `EngineBlox._verifyMetaTxCommon` also checks the handler (`requestAndApproveExecution`). Reading the source found it.
   - *Suggestion:* say this in the getting-started guide, or have `flowReadiness` list the handler grant.
2. **The error name differs from what we expected.** We planned for `NoPermission` at Midnight; a suspended signer actually gets `SignerNotAuthorized`. It's the same guarantee.
   - *Suggestion:* a short table in the docs mapping each kind of refusal to its error.
3. **Batch gas envelopes are sized for one action.** A guard batch of 5 actions ran out of gas at 970,975 of 1,000,000 ([`0xaee66d71…97ec`](https://sepolia.basescan.org/tx/0xaee66d719080a16191fc8b9f874acf2c1648b7f68397206e193d2b09d2bc97ec)). We now scale the envelope by the action count.
   - *Suggestion:* an SDK helper that sizes a batch's gas.
4. **Permission reads are role-gated.** Reading `getActiveRolePermissions` needs a caller that holds a role, so a monitor or dashboard must act "as" the broadcaster.
   - *Suggestion:* a public view for "does role R hold selector S".
5. **Two processes signing for the same owner collide.** Two watcher processes restored the same grant one second apart, and the second reverted `InvalidNonce` ([`0x0f41841d…a987`](https://sepolia.basescan.org/tx/0x0f41841d461fc92785356271a423349eb1be060bcf4f5182dca909ac78e7a987)). It was harmless, but it cost gas.
   - *Suggestion:* document nonce handling for several signers, or allow per-process nonce lanes.
6. **Decoding a mined refusal.** To get the custom error of a reverted execution, we replayed the call one block earlier.
   - *Suggestion:* an SDK helper that returns the decoded error for a transaction hash.
7. **viem types on OP-stack chains.** Base's formatters widen viem's client types, so we cast to the SDK's `PublicClient`/`WalletClient`. Minor, but it confused us at first.

## What we'd most like next

- **Calldata-aware limits.** The guard checks the target and the function, not the arguments. With the bare router whitelisted, our agent could choose the amount and the recipient inside `exactInputSingle`. We worked around it: the only whitelisted target is now a small contract of ours, ClockGatedSwap ([`0xffe8…41af`](https://sepolia.basescan.org/address/0xffe8b18302c041afe730e9426539afd93b7941af)). It fixes the pool, pays the account back, caps each swap and each hour, and needs a fresh signed proof that the Hedera Clock is at Dawn. Bounds on arguments, such as a recipient fixed to the account and a maximum amount per call or per day, would turn a halt into real spend limits.
- **Grants that expire unless renewed.** Our external watcher has to stay online. If it stops, the agent keeps trading through a Midnight (our audit H-1). A time-boxed grant would make an off-chain safety signal fail closed by itself.
- **"Review before settle" for agents.** A built-in hold-for-approval path for high-risk calls would map directly onto our AI Tribunal.

## Overall

The protocol did what it says. The refusal comes from the account itself, which was the property we needed to govern an agent from another chain. Most of our time went to the handler grant and gas sizing, and both would be quick doc or SDK fixes.
