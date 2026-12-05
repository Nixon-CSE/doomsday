# Uniswap developer feedback

From building Doomsday's Base Sepolia leg, where AI agents trade on Uniswap v3 (ETHGlobal Agentic Markets, Dec 2026). The README's "Uniswap integration" section points to the code and transactions.

## What we built on Uniswap

- **Our own v3 pool,** dRISK/dUSD at 0.3%, full range. It was created and seeded through the **NonfungiblePositionManager**: `createAndInitializePoolIfNecessary`, then `mint` ([code](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L214), [create](https://sepolia.basescan.org/tx/0xc45db6daa852ac0f1b3841b16c5e03197369493d445b8ec46b22541058771a09), [liquidity](https://sepolia.basescan.org/tx/0xb8807d80c093081481873b9dd1d60cf0c1bcd9e009fc550bba5efdf3668786cc)).
- **Every agent swap goes through SwapRouter02's `exactInputSingle`.** It's wrapped in our ClockGatedSwap contract ([code](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/src/port/ClockGatedSwap.sol#L117)), which:
  - pins the pool;
  - sends the output back to the agent's own account (`recipient: msg.sender`);
  - caps each swap and each hour;
  - only trades while a Hedera circuit breaker says it's Dawn.
- **Proof on-chain:** a settled agent swap shows the pool's own `Swap` event ([tx](https://sepolia.basescan.org/tx/0xad8047bcb8954615deec257a157f954b4e8f20bd161c0076e439486dce5f4097)).
- **Fork tests run against the real SwapRouter02** and our pool on a Base Sepolia fork ([code](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/test/fork/BaseClockGatedSwapFork.t.sol#L52)).

## What worked well

- **SwapRouter02 and the position manager worked the first time** on Base Sepolia. One `exactInputSingle` with a fixed recipient was all an agent needed.
- **`slot0` made pre-trade quotes easy.** We set each swap's floor from the pool's spot price, not an assumed 1:1, so swaps stay correct even after others trade the pool.
- **Full-range liquidity from one `mint`** gave a predictable pool for drills.

## Friction

1. **Finding the right addresses.** We confirmed the Base Sepolia factory, SwapRouter02, position manager and WETH9 by reading each contract on-chain. One maintained list per testnet, with the deployment block, would save that time.
2. **SwapRouter02 vs the original SwapRouter.** SwapRouter02's `ExactInputSingleParams` has no `deadline` field. Code written against the original router's struct encodes wrongly and fails with a confusing revert. A short "02 differences" note would help.
3. **Ticks for a full-range position.** We had to round MIN/MAX_TICK to the fee tier's spacing (60 for 0.3%) ourselves. A helper, or a documented constant per tier, would avoid a classic first-mint revert.
4. **Testnet API coverage.** The Trading API doesn't cover Base Sepolia, so testnet builders have to go straight to the contracts. Testnet support, or a clearly documented "use the contracts on testnets" path, would help hackathon teams.

## What we'd like next

- **Native per-caller limits.** A hook or permissioned-pool option to cap how much one address can swap per period. We built that cap ourselves (ClockGatedSwap) to make an AI agent's account safe.
- **A documented pattern for "pause on an external signal"** (circuit breakers) for agent-driven flow. That's the core of what we built.
