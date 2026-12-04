# Doomsday: technical design

Status: draft v1, hour 2 · Pairs with PRD.md

## Shape of the system

```
 Herald (x402 news feed) ──pay per read──► Variants x5 (traders, 3 model families)
        ▲                                         │ swap(path, amountIn, minOut)
        │ Mirage drill post                       ▼
        │                                  BunkerVault x5 ──report()──► DoomsdayClock
        │                                         │                         │  ▲
        │                                allowed  │  sealed                 │  │ 2-of-3 votes
        │                                         ▼                         ▼  │
        │                                SaucerSwap V2 router         Tribunal x3 (judges)
        │                                                                    │
        └──────────── correction notice ◄────────────── verdict ─────────────┘

 HCS topics: chronicle (agent decisions), verdicts (Tribunal), herald-log (item hashes)
 Nexus (dashboard) reads mirror node + HCS and shows everything with HashScan links
```

Everything above runs on **Hedera testnet** (chain 296). Two ports sit beside it: Bunker Accounts on Base Sepolia (Bloxchain) and Timeline B on Tachi Signet.

## Contracts (Solidity, Foundry, deployed through the Hashio JSON-RPC relay)

### DoomsdayClock

State: `Dawn < Dusk < Eclipse < Midnight`. Ordered by how strict they are, so "stricter" is just `max()`.

**Incursion Meter.** Every Bunker calls `report(direction, notional)` before it trades. The Clock keeps each Bunker's last report time and size per direction. An incursion trips when, inside a 60 s window:

- at least `kMin` distinct Bunkers reported the same direction (demo value 3), and
- they hold at least `pTrip` of all bound value (demo value 50%).

On a trip the state becomes Midnight for `T_pending = 180 s`, the event `Incursion(id, dir, count, share)` is emitted, and the trade that tripped it is refused. The first couple of trades before the trip do go through, the same as a real exchange breaker, and we say so.

The loop over bound Bunkers is O(N). With N ≤ 30 it stays far inside Hedera's per-transaction gas limit.

**Petrov Switch.** On each `report()` the Clock reads the pool's `slot0` price. A jump of more than 40% from the last observation sets Midnight for `T_pending`. A stale observation caps the state at Dusk.

**Tribunal votes.** Three registered judge accounts. Once two agree:

| Vote | Effect |
|---|---|
| `MIRAGE` on an open incursion | Midnight extended to 15 min from the trip |
| `ALERT` with no incursion | State becomes at least Eclipse for 30 min |
| `REAL` | Logged only |

With no verdict, Midnight falls to Eclipse after 180 s. That default is safe by itself: no new risk, paced exits.

**Limits.** The state relaxes by at most one level per 5 minutes. At most 3 extended Midnights per 24 h, each at most 15 minutes. The Clock has no function that moves tokens.

### BunkerVault (one per agent)

Holds the agent's HTS tokens through their ERC-20 facades. Associates both tokens at deploy, explicitly, through `0x167`.

`swap(path, amountIn, minOut)` is the only thing the agent key can call. It:

1. classifies the trade: stable (DUSD) → WHBAR increases risk, WHBAR → stable reduces it;
2. calls `clock.report()`;
3. applies the policy below;
4. approves the router for exactly `amountIn` and calls SaucerSwap V2 `exactInput`, or reverts with `Sealed(state, secondsToMidnight, reason)`.

| Clock state | Risk-increasing | Risk-reducing |
|---|---|---|
| Dawn | Inside the owner's per-trade and daily caps | Allowed |
| Dusk | Up to 25% of cap | Allowed |
| Eclipse | Sealed | Paced: at most x% of holdings per 5 min, the same x for every Bunker |
| Midnight | Sealed | Sealed |

`exitHatch()` lets the owner withdraw in every state, always.

Details settled while building (held trades, Midnight cooldown, shared Tribunal budget, stale-price handling) are in DECISIONS 011.

### Invariants (Foundry fuzz and invariant tests, target ≥ 45 tests)

1. No risk-increasing swap executes in Eclipse or Midnight.
2. Exits per window never exceed x% of holdings, for any Bunker.
3. `exitHatch` always succeeds.
4. Tribunal votes can only make the state stricter, never looser, for any input sequence.
5. One judge alone can't change the state.
6. The Incursion trip depends only on Bunker reports; the Tribunal can't cause or cancel it.
7. Midnights last ≤ 15 min, ≤ 3 extensions per 24 h.
8. The agent key can call nothing but `swap`.

## Off-chain services (TypeScript, Node 22)

Shared code lives in `shared/` (validated config, Hedera client, units, logging). One-off operations live in `ops/` (for example, creating the role accounts). Partner ports live in `ports/`.

| Service | Folder | What it does |
|---|---|---|
| Herald | `herald/` | Express server. `GET /items?since=&limit=` costs 0.001 HBAR (100,000 tinybars) per page via x402, and malformed queries are refused before payment (`@x402/express` + `@x402/hedera`, settled through Blocky402). Relays real headlines (title and link only) from a few allowlisted RSS feeds. Accepts signed posts from registered publishers, which is how the Mirage drill posts |
| Variants | `variants/` | Five trader personas (Momentum, Dip-Buyer, News-Trader, Treasury, Risk-Parity) in one process, built on the Hedera Agent Kit (DECISIONS 005). Each pays to read the Herald, asks its model for a decision as strict JSON, writes `{decision, basisItemIds, model}` to the Chronicle topic, then calls its Bunker through the kit's `bunker_swap` tool |
| Tribunal | `tribunal/` | Watches for `IncursionTripped` on the mirror node and finds the headline the herd cited on Chronicle. Each judge pays Herald for the item, and its model turns the headline into checkable claims (strict JSON). Our code runs the checks: the named source's own feed, at least two independent feeds, and on-chain state from Hedera mainnet's mirror node (block age, SaucerSwap mainnet HBAR/USDC moves over 24 h), because news is about the real network and market. Code, not the model, sets the verdict (DECISIONS 016); the rationale (≤ 1 KB) goes to the Verdicts topic, then the vote goes to the Clock. The three judges run independently, with no debate between them |
| Nexus | `nexus/` | Next.js on Vercel. Reads the mirror node and HCS |
| Keeper | `keeper/` | Reads the pool every 4 s for free and calls the Clock's `poke()` only to mark a jump past the Petrov threshold, to confirm it a few seconds later, or to keep the price reading under 12 minutes old. Signs with Herald's key (DECISIONS 020) |
| Drills | `drills/` | Scripts for Mirage, Collapse and the 2024 replay. Every drill item is tagged `drill` |

### Models (free or open, no paid keys)

| Slot | Provider | Model (vendor) |
|---|---|---|
| Judge A; Variants Alpha and Gamma | Google Gemini API, free tier | Gemini 3.5 Flash; the Variants use Flash-Lite (Google) |
| Judge B; Variants Beta and Delta | Groq, free tier | gpt-oss-120b for the judge, gpt-oss-20b for the Variants (OpenAI's open weights) |
| Judge C; Variant Epsilon | Ollama on the laptop | Qwen 2.5 7B (Alibaba's open weights) |

`shared/src/models.ts` holds the list. Every call asks for a strict-schema object, retries rate limits, and times out. A failed call means hold (Variants) or no vote (judges).

Three different families on the Tribunal matter more than raw model quality. The paper found debate between models made things worse (74% attack success), while independent aggregation cut it from 75% to 9%. The model only fills a template; the checks themselves are code.

## Hedera specifics we rely on

- SDK: `@hiero-ledger/sdk` (the old `@hashgraph/sdk` name is retired). Balances come from the mirror node, not `AccountBalanceQuery`.
- JSON-RPC: Hashio testnet relay. Refused calls must be sent with a fixed gas limit, because gas estimation reverts on them.
- SaucerSwap V2 testnet: router `0.0.1414040`, factory `0.0.1197038`, position manager `0.0.1308184` (LP NFT `0.0.1310436`), quoter `0.0.1390002`, WHBAR token `0.0.15058`. Wrap HBAR through the WHBAR helper `0.0.5286055`; it credits the caller. Never send HBAR to the WHBAR contract `0.0.15057` directly.
- Pool creation costs $10 and each liquidity position $0.05, both paid in HBAR at the network exchange rate (`poolCreateFee()` and `mintFee()` on the factory, in tinycents).
- Price anchor for labels: the exchange-rate system contract `0x168`. Pyth on testnet is stale.
- HCS: 1,024 bytes per message, about $0.0008 each. Every topic gets a submit key.
- v2 trades on our own drill pool, WHBAR/DUSD `0.0.11730405` (DECISIONS 017). v1 used the existing USDC pool `0.0.9283328`, which prices HBAR about 48× too high. Testnet HBAR is the scarce resource, so we bank faucet claims daily.

## The ports

**Bunker Accounts (Bloxchain, Base Sepolia).** One official BasicAccount per agent, not extended. The account itself must refuse to trade while the Hedera Clock says Midnight (D5): its agent grant is suspended by an owner-signed role batch, and a call to anything not whitelisted is rejected with `TargetNotWhitelisted`. The design and the done criteria are in `docs/TEAMMATE.md`. The mint uses about 16.16M of Base Sepolia's 16.78M gas cap, so Sepolia is the fallback.

**Timeline B (Tachi, Bitcoin Signet).** Not a normal EVM chain: REST RPC, transactions signed through `@tachibtc/tachi-sdk-ts`, 1M gas per transaction, so contracts stay under about 4 KB. It needs a slim "ClockLite" (meter, Midnight, Tribunal tighten). The tBTC/tUSD pool already on Signet is the swap target.

## Security notes

- Keys live in `.env`, which git ignores. Agents, judges and the operator each have their own testnet account.
- The agent key can't withdraw; only the owner can.
- Drill content only ever impersonates our own drill publisher, never a real outlet or person.
- Free model tiers have rate limits. The Variants back off, and missing judges default to the safe state.
- **Headlines are untrusted input to the models.** They reach the prompt as JSON-quoted data with an instruction to treat them as information only. A successful prompt injection can still only cause one capped swap through the agent's own vault, which the Clock can refuse.

## Trust assumptions

| Party | Can | Can't |
|---|---|---|
| Operator | Bind and unbind Bunkers on the Clock | Change any threshold, limit or judge (all fixed at deploy); move anyone's tokens |
| Bunker (bound) | Report its own trades and holdings value, and `sync()` its value without trading; the Clock trusts that value | Trade for another vault |
| Agent key | Call `swap` on its own vault | Withdraw, change caps, re-associate, or reach the router directly |
| Owner | Withdraw everything through the Exit Hatch at any time; set caps | Bypass the Clock with the agent key |
| Judges (each) | Vote once per Incursion; flag a subject once | Move the Clock alone, relax any state, or exceed the daily restriction budget |
| Herald | Relay RSS headlines and accept signed posts from registered publishers | Hold payment keys (it only names its account as payTo) |
| Keeper (Herald's key) | Call the Clock's `poke()`, which anyone may call, so it can only make the Clock read the price | Trade, vote, move tokens, or make the Clock looser: a price read can only tighten |

## Risks we're watching

| Risk | Plan |
|---|---|
| The contract can't swap through SaucerSwap | At H3, fall back to swaps from the agent account with a Bunker pre-check, and disclose it |
| Models don't stampede on cue | Use the paper's headline patterns; record 20+ runs; publish the real rate |
| Tribunal latency vs the 180 s window | Judges run in parallel; no verdict means Eclipse, which is safe |
| Testnet HBAR runs out | Two accounts claiming daily; the existing pool as a fallback for swaps |
