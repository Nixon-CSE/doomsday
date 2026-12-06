# Builder feedback

From building Doomsday for ETHGlobal Agentic Markets (Dec 2026): a circuit breaker on Hedera that halts herds of AI trading agents, including agents on Base Sepolia that trade from Bloxchain accounts on Uniswap v3. Every point below comes from something that happened while building; the transactions are linked.

- [Uniswap](#uniswap)
- [Bloxchain (ParticleCS)](#bloxchain)

---

<a id="uniswap"></a>
## 🦄 Uniswap

The README's [Uniswap integration](README.md#uniswap) section points to the code and transactions.

### What we built on Uniswap

- **Our own v3 pool,** dRISK/dUSD at 0.3%, full range. It was created and seeded through the **NonfungiblePositionManager**: `createAndInitializePoolIfNecessary`, then `mint` ([code](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L214), [create](https://sepolia.basescan.org/tx/0xc45db6daa852ac0f1b3841b16c5e03197369493d445b8ec46b22541058771a09), [liquidity](https://sepolia.basescan.org/tx/0xb8807d80c093081481873b9dd1d60cf0c1bcd9e009fc550bba5efdf3668786cc)).
- **Every agent swap goes through SwapRouter02's `exactInputSingle`.** It's wrapped in our ClockGatedSwap contract ([code](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/src/port/ClockGatedSwap.sol#L117)), which:
  - pins the pool;
  - sends the output back to the agent's own account (`recipient: msg.sender`);
  - caps each swap and each hour;
  - only trades while a Hedera circuit breaker says it's Dawn.
- **Proof on-chain:** a settled agent swap shows the pool's own `Swap` event ([tx](https://sepolia.basescan.org/tx/0xad8047bcb8954615deec257a157f954b4e8f20bd161c0076e439486dce5f4097)).
- **Fork tests run against the real SwapRouter02** and our pool on a Base Sepolia fork ([code](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/test/fork/BaseClockGatedSwapFork.t.sol#L52)).

### What worked well

- **SwapRouter02 and the position manager worked the first time** on Base Sepolia. One `exactInputSingle` with a fixed recipient was all an agent needed.
- **`slot0` made pre-trade quotes easy.** We set each swap's floor from the pool's spot price, not an assumed 1:1, so swaps stay correct even after others trade the pool.
- **Full-range liquidity from one `mint`** gave a predictable pool for drills.

### Friction

1. **Finding the right addresses.** We confirmed the Base Sepolia factory, SwapRouter02, position manager and WETH9 by reading each contract on-chain. One maintained list per testnet, with the deployment block, would save that time.
2. **SwapRouter02 vs the original SwapRouter.** SwapRouter02's `ExactInputSingleParams` has no `deadline` field. Code written against the original router's struct encodes wrongly and fails with a confusing revert. A short "02 differences" note would help.
3. **Ticks for a full-range position.** We had to round MIN/MAX_TICK to the fee tier's spacing (60 for 0.3%) ourselves. A helper, or a documented constant per tier, would avoid a classic first-mint revert.
4. **Testnet API coverage.** The Trading API doesn't cover Base Sepolia, so testnet builders have to go straight to the contracts. Testnet support, or a clearly documented "use the contracts on testnets" path, would help hackathon teams.

### What we'd like next

- **Native per-caller limits.** A hook or permissioned-pool option to cap how much one address can swap per period. We built that cap ourselves (ClockGatedSwap) to make an AI agent's account safe.
- **A documented pattern for "pause on an external signal"** (circuit breakers) for agent-driven flow. That's the core of what we built.

---

<a id="bloxchain"></a>
## 🛡️ Bloxchain (ParticleCS)

The README's [Bloxchain integration](README.md#bloxchain) section has the architecture, addresses and every transaction. We also completed the Bloxchain Builder Feedback Form (5 Dec).

### What we built

Two AI trading agents on Base Sepolia, each with its own official **BasicAccount**, minted by the official BasicFactory with `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0. The accounts are not extended.
- Each agent's runtime role may sign exactly one call: `swapExactIn` on ClockGatedSwap, our small swap contract (one pool, output back to the account, capped). It's the only whitelisted swap target; the Uniswap router itself is not whitelisted.
- A Clock on Hedera halts AI-agent stampedes. When it strikes Midnight, an owner-signed **role batch** withdraws each agent's grant, and the account itself reverts the agent's next swap with `SignerNotAuthorized`. At Dawn, another batch restores the grant.
- In one run, on one account: [an allowed swap](https://sepolia.basescan.org/tx/0xda03739b0eb5272013b21787c19e71af6bc64d9bd463d9c0f4a2059a6da5b07c), [`TargetNotWhitelisted`](https://sepolia.basescan.org/tx/0xedf96e14f32de4461ec0c75a346927b6440f43c7120132a28a4b15813c27a28a), [the revoke](https://sepolia.basescan.org/tx/0xaca62122848bb3bd3d142b1b225ac0e80e2e93eba0ac77214f66bb56dabffea8), [`SignerNotAuthorized`](https://sepolia.basescan.org/tx/0x59f93e39525fe54de3bb584207376f4d925826550f9103c76771c66429ee080b), [the restore](https://sepolia.basescan.org/tx/0x0d79cacc1db8ff3a5f2c97c8655cdf09b62bd94359ef832c03f8577b451aeeaf), and [the agent trading again](https://sepolia.basescan.org/tx/0x2cb45cf9387d61972ec96e8dd47d65433329a043c17a68751e90d015071116fe).

### What worked well

- **The official factory and address file.** One call minted a working governed account, and the addresses matched across networks.
- **The meta-transaction model fits agents.** The agent signs off-chain and a broadcaster pays gas, so the agent's key never needs ETH.
- **Refusals are readable custom errors.** `TargetNotWhitelisted(target, selector)` and `SignerNotAuthorized(signer)` made it easy to prove that the account, not our code, refused. A judge can read both on BaseScan.
- **Role and guard batches.** Suspending and restoring one grant is one owner-signed batch, about 0.000004–0.000005 ETH on Base Sepolia. Roles make a clean, reversible kill switch.
- **`flowReadiness` / `formatFlowReadiness`.** They told us exactly which grant was missing before we sent a transaction.

### Where we got stuck (and how we got past it)

1. **A meta-transaction signer needs a grant on the handler too.** The agent's first swap reverted `SignerNotAuthorized`, although it held `SIGN_META_REQUEST_AND_APPROVE` on the swap. `EngineBlox._verifyMetaTxCommon` also checks the handler (`requestAndApproveExecution`). Reading the source found it.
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

### What we'd most like next

- **Calldata-aware limits.** The guard checks the target and the function, not the arguments. With the bare router whitelisted, our agent could choose the amount and the recipient inside `exactInputSingle`. We worked around it with ClockGatedSwap ([`0xffe8…41af`](https://sepolia.basescan.org/address/0xffe8b18302c041afe730e9426539afd93b7941af)): it fixes the pool, pays the account back, caps each swap and each hour, and needs a fresh signed proof that the Hedera Clock is at Dawn. Bounds on arguments, such as a recipient fixed to the account and a maximum amount per call or per day, would turn a halt into real spend limits.
- **Grants that expire unless renewed.** Our external watcher has to stay online. If it stops, the agent keeps its grant through a Midnight (our audit H-1); the Dawn proof is our second lock for that. A time-boxed grant would make an off-chain safety signal fail closed by itself.
- **Review before settle, for the way back.** Bloxchain's held path (a request waits on the account's time-lock, then the owner approves or cancels) is the right primitive for review before settle. We deliberately didn't use it for the halt: a halt has to take effect in the same minute, and a held revoke would let the herd keep trading while it waited. Where it fits us is the opposite direction: restoring an agent's grant after a Midnight, or a trade above the cap, could be held for review, with our AI Tribunal able to recommend a cancel. A documented pattern for "instant to restrict, held to relax" would help other teams building safety systems.

### Overall

The protocol did what it says. The refusal comes from the account itself, which was the property we needed to govern an agent from another chain. Most of our time went to the handler grant and gas sizing, and both would be quick doc or SDK fixes.
