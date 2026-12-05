# Security note: ClockGatedSwap and the Dawn attester (6 Dec)

**Scope.**
- `contracts/src/port/ClockGatedSwap.sol`, live at [`0xffe8…41af`](https://sepolia.basescan.org/address/0xffe8b18302c041afe730e9426539afd93b7941af).
- `ports/bloxchain/src/attester.ts` and `dawn.ts`.
- How these sit with the Bloxchain account's grants (DECISIONS 027, 029).

**What we did.**
- Slither ran over every contract in `contracts/src`. Its raw output is in `docs/slither/2026-12-06.txt`.
- We read the swap and the attester by hand, looking for the ways a proof could be faked, replayed or stretched.

**Verdict:** no finding that lets anyone trade at Midnight on their own. The ways it can still fail are listed below and accepted, each with the layer that still holds.

**Re-run:** use a throwaway virtualenv and `pip install slither-analyzer==0.11.6`. Then, in `contracts/`:

```bash
slither . --filter-paths "lib/|test/" --exclude-dependencies
forge build --force   # Slither runs `forge clean` and builds without the tests
```

## Slither: 102 detectors, 35 contracts, 54 results

| Finding | Where | What it is | Verdict |
|---|---|---|---|
| **High** `unchecked-transfer` ×2 | `src/spike/SwapSpike.sol` `sweep()` | Phase 1's spike contract ignores the bool from two token transfers, in an owner-only cleanup. | **Accepted.** It's a one-off spike (`docs/SPIKES.md`) with nothing in the live path. A failed sweep leaves tokens where they were; the owner sees it and retries. |
| `uninitialized-local` | `ClockGatedSwap.swapExactIn` `tokenOut`, and the same in CappedSwap | Declared, then set in every branch of an `if / else if / else revert`. | **False positive.** No path reaches the router with `tokenOut` unset. |
| `unused-return` | `ClockGatedSwap.checkDawn`, on `ECDSA.tryRecover` | The third value, the error's detail, is dropped. | **False positive.** The error code *is* checked: anything but `NoError` becomes signer `0`, which is refused as `NotDawnAttester(0)`. A unit test covers it (garbage signature). |
| `incorrect-equality` | `CappedSwap` `s.start == 0` | A strict `== 0` near a timestamp. | **False positive.** `0` means "this caller has no window yet", not a time. ClockGatedSwap has the same line. |
| `timestamp` | ClockGatedSwap ×2, CappedSwap | The Dawn expiry and the hourly window compare with `block.timestamp`. | **Accepted.** A Base sequencer can move a timestamp by seconds, not tens of seconds. Against a 30 s proof, that's at most a few seconds longer. |
| `reentrancy-events` | ClockGatedSwap, CappedSwap | `Swapped` is emitted after the router call. | **Accepted.** The router is fixed at deploy, the caps are written *before* the call, and the event only reports. |
| `incorrect-equality`, `uninitialized-local`, `unused-return`, `timestamp` | `DoomsdayClock.sol`, `BunkerVault.sol` | State comparisons (`s == Midnight`), zero balances, counters that start at 0, `slot0()` fields we don't need, and HRC-719 `associate()`. | **False positives or by design.** `_associate` checks `isAssociated()` instead of the response code, as its comment says. These are the deployed v2 contracts, unchanged here. |
| `reentrancy-no-eth` | `BunkerVault.swap` | State is written after `clock.report`. | **Accepted, as the code notes.** The Clock and router are fixed at deploy and `swap` is `nonReentrant`. |
| Low and informational | mostly `SwapSpike`, `DrillToken` | Missing zero checks, low-level calls, an unindexed event, a variable that could be immutable. | No action: test-only contracts. |

## By hand: how a Dawn proof could be abused

Ranked by how much they matter.

1. **Medium: the attester key, or what it reads, could lie.** With the key, or with control of the JSON-RPC relay it reads the Clock through, someone could sign "Dawn" during a Midnight.
   - **What still holds:** the proof is only one of three locks. A swap also needs the agent's key, which is not on the server, and the agent's grant, which the watcher withdraws at Midnight (7a/7b in every demo). The caps (25 per swap, 100 an hour) bound what's left.
   - **The case we accept:** all three fail together: the key or relay is subverted, the watcher is offline, and an agent key is stolen. Then trading inside the caps is possible through a Midnight. DECISIONS 029 says the same.
2. **Low: a proof is public and not tied to a caller.** `/dawn` serves it to anyone, and any caller may present it. That's by design: the proof says *when* trading is allowed, not *who*. Who is decided by the account's grants, and the caps are per caller (`spent[msg.sender]`). Anyone may also swap their own tokens through ClockGatedSwap; the output always goes back to them, so it touches no one else's funds.
3. **Low: a proof outlives the Dawn it was signed in, by at most its life.** Proofs run 30 s, and the contract refuses any proof running more than 60 s ahead (`DawnTooFar`), so even the attester can't sign a long one. On the two live runs, the last proof ran out 20 s and 14 s after the strike (`docs/DEPLOYMENTS.md`).
4. **Covered: replay on another contract or chain.** The EIP-712 domain binds the proof to this contract's address and chain ID 84532. Unit test: "a proof for another deployment".
5. **Covered: a forged or malformed signature.** OpenZeppelin's `tryRecover` rejects malleable (high-s) signatures and bad lengths, and anything that doesn't recover to the attester is refused. On-chain, an agent signing its own proof was refused `NotDawnAttester(agent)`.
6. **Covered: allowance left behind.** `forceApprove(router, amountIn)` is spent in full by `exactInputSingle`, so the contract never holds a standing approval.
7. **Fails safe: the attester or the server is down.** No proof means no swap. Agents stop trading, which is the safe failure.

## Not covered

- No formal verification and no external audit.
- Slither doesn't model the Bloxchain account's grants. The three-lock argument above rests on the on-chain demos, not on a tool.
