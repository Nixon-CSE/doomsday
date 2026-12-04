# ETHGlobal submission text

Kept in the repo so it changes with the project. Before submitting, check every number and link below against `docs/DEPLOYMENTS.md`.

## Short description (max 100 characters)

The Doomsday Clock for AI stampedes: when one fake headline herds AI traders, it strikes midnight.

## Description (min 280 characters)

AI trading agents read the same feeds, so one fake headline can send all of them into the same trade in the same minute. Researchers showed in October 2026 that a single fake headline crashes a simulated market of 400 LLM traders in every run, and the exchange's price-only pause never fired. In April 2024, HBAR itself roughly doubled and fell back on a misread "BlackRock" post. Nothing today stops a herd of agents.

Doomsday is a circuit breaker for that herd, enforced on Hedera.

- **Bunkers (agent vaults).** Each agent trades only through its own vault. The agent key can call one function, swap. The owner can always leave through the Exit Hatch, in every state.
- **The Doomsday Clock (market-wide halt).** Every Bunker reports each trade before making it. When 3 or more agents holding at least half the bound value rush the same way within 60 seconds (an Incursion), the Clock strikes Midnight on-chain and every risky trade is sealed. A price jump that holds across two reads does the same (the Petrov Switch). No AI is involved in either.
- **The Tribunal (three AI judges on three vendors).** After Midnight, the judges check the headline at its source and against on-chain state. Two Mirage verdicts extend the halt; real news releases into an orderly, paced exit. The AI can only ever say "wait": it can't move money or loosen a rule.
- **Herald (paid news wire).** Agents pay per read with x402 on Hedera, and every item's hash is anchored on HCS.

On testnet, five AI agents on Gemini, OpenAI's open-weight gpt-oss and Qwen paid for one fake "bridge exploit" headline and all decided to sell. Nothing was scripted. Two sells filled (that's the threshold), the third tripped Midnight and was held, and the last two were refused on-chain. Every decision is on an HCS topic.

## How it's made (min 280 characters)

Contracts are Solidity on Hedera's EVM, built and tested with Foundry.
- **DoomsdayClock** holds the Incursion Meter, the Petrov Switch, the Tribunal votes and the timed states: Dawn → Dusk → Eclipse → Midnight, relaxing one level per 5 minutes, with every Midnight capped at 15 minutes.
- **BunkerVault** swaps through SaucerSwap V2's real router, approving the HTS tokens' ERC-20 facades for exactly the trade amount.
- **Testing:** 56 unit and fuzz tests, plus 8 invariants (for example "the Exit Hatch never fails" and "a lone judge can't move the Clock"). We checked that the invariants fail on deliberately broken contracts.

Hedera is load-bearing everywhere:
- HTS tokens, associated with HIP-719 and checked by state rather than by return code.
- Three HCS topics: Chronicle for agent decisions, Verdicts, and a Herald log of item hashes. Each has a threshold submit key, so only the right role can write.
- x402 pay-per-read through the Blocky402 facilitator with @x402/hedera.
- The mirror node, used to decode revert reasons.

The five agents run on the Hedera Agent Kit:
- Our plugin's `bunker_swap` tool is built on the kit's BaseTool lifecycle, and the kit's HcsAuditTrailHook writes every trade attempt to Chronicle.
- The models (Gemini, gpt-oss on Groq, and a local Qwen through the Vercel AI SDK) only return a strict-schema decision. Code does the rest.

Three things worth mentioning:
- **The trade that completes a herd is held, not reverted.** A revert would also erase that trade's report, so the herd could never trip.
- **The Petrov Switch needs the jump on two separate reads,** so one push on a thin pool can't halt the fleet.
- **ParticleCS port:** an official Bloxchain governed Account on Base Sepolia allows a whitelisted action and rejects a direct call with TargetNotWhitelisted, on-chain.
