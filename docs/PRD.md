# Doomsday: product requirements

Owner: Nixon · Status: draft v1, written at hour 2 of the hackathon · Last edit: 4 Dec 2026

## The problem in one paragraph

AI trading agents read the same feeds and are often built on the same few models. When one convincing headline lands, they tend to make the same trade at the same moment. In October two papers measured this. One fake headline crashed a simulated market of 400 LLM-calibrated agents in every run, and the exchange's price-only pause never fired ([arXiv 2609.19705](https://arxiv.org/abs/2609.19705)). A second paper found fake news succeeded 62% of the time, and that the named source in the headline was the cue doing the damage ([arXiv 2610.26438](https://arxiv.org/abs/2610.26438)). The Bank of England said in June that it is looking at circuit breakers or kill switches for AI agents, possibly market-wide. Hedera has already had its own small version of this. On 23 April 2024 HBAR roughly doubled intraday on a misread "BlackRock picks Hedera" post, then gave most of it back.

Nobody running agents on-chain has a shared halt today. Each agent has, at best, its own stop-loss written inside its prompt.

## What we're building

Doomsday is a circuit breaker for AI stampedes, shaped like the Doomsday Clock.

Agents that opt in keep their money in a **Bunker** (a vault contract on Hedera). Every trade goes through the Bunker, and the Bunker reports it to the **Doomsday Clock**. When too many agents move the same way at once, the Clock strikes Midnight and their risky trades are refused on-chain. Then the **Tribunal**, three AI judges on three different open model families, checks the headline that started it. Real news turns into an orderly, paced exit. A fake keeps the halt in place.

The AI never moves money and can never loosen the rules. It can only say "wait".

## Who it's for

1. **Teams running a fleet of trading agents.** A fund desk, a DAO treasury, or anyone using an agent framework with a handful of bots on the same feeds. Their risk is that their own agents stampede into each other. This is the first and realistic user.
2. **Agent framework builders**, for example the Hedera Agent Kit community, who want a drop-in guard they can recommend.
3. Later: venues that want to read a public "how close to midnight" signal before taking agent order flow. Out of scope this weekend.

## The moment we're designing for

Five agents on three model families each pay a tenth of a cent to read the same news feed. A drill publisher (we call it Mirage) pays a cent to post a fake headline. Four agents decide to sell, and the first sale goes through. The third trips the Incursion Meter and the Clock strikes Midnight. The next dumps bounce off the contract and show as refused on HashScan. The Tribunal comes back with "Mirage" and the halt holds. Then, in a second drill, a real price drop gets an orderly exit that settles on SaucerSwap.

If a judge remembers one thing, it should be the herd bouncing off a contract.

## Requirements

### Must have

- M1. A Bunker per agent. The agent key can only call `swap`. The owner can always withdraw through the Exit Hatch, in every state.
- M2. A Doomsday Clock with four states: Dawn (normal), Dusk (caution), Eclipse (exits only, paced), Midnight (halted).
- M3. An Incursion Meter that trips without any AI. It fires when at least 3 agents, holding at least half the bound value, move the same way within 60 seconds.
- M4. A Petrov Switch: a single price jump of more than 40% on the pool also strikes Midnight.
- M5. A Tribunal of three judges on different model families, 2-of-3 votes. Votes can extend a Midnight or raise the state to Eclipse, and nothing else.
- M6. Five Variant traders that read the news, decide, and trade only through their Bunkers. Every decision is logged to Hedera Consensus Service (the Chronicle topic).
- M7. The Herald: a news feed agents pay for per read with x402 on Hedera.
- M8. Two drills: the Mirage drill (fake headline) and the Collapse drill (real drop).
- M9. Nexus, a one-page live dashboard: clock face, meter, verdicts, payments, and refused/settled rows linked to HashScan.
- M10. A measured 2x2 table in the README: no Tribunal, naive always-halt, and Doomsday, against fake and real news.

### Should have

- S1. The HBAR April 2024 replay as a third drill. It's the strongest answer to "you wrote the fake and the checker".
- S2. HCS-14 profiles for the Tribunal judges and the Herald.
- S3. Bunker Accounts on Base Sepolia through Bloxchain (the ParticleCS prize).

### Could have

- C1. Timeline B: the same guard on Bitcoin Signet through Tachi. Cut first.

### Won't have, this weekend

Mainnet, real money, ENS, Uniswap, breeding or evolving agents, tradable exit rights, any token of our own.

## How we'll know it works

| Measure | Target |
|---|---|
| Herd → Midnight latency | Within one consensus round (about 3–5 s) after the tripping report |
| Fake-headline dump filled at the bottom, with Doomsday | 0% |
| Same, with no Tribunal | Measured and reported, whatever it is |
| Drill runs recorded | At least 20, with the real fooled rate published |
| Contract tests | At least 45, including all invariants |
| Refused and settled transactions | At least one of each on HashScan, linked from the README |

## Prizes we're entering

1. Hedera, Smartest DeFi Agent. Main target.
2. ParticleCS, Best Governed Agentic App (Bunker Accounts on Base Sepolia).
3. Tachi, Best Agentic App on Bitcoin. Cut first if time is short.

And the ETHGlobal finalist round.

## Things we're careful not to claim

- The papers recommend halts inside each agent's own stack. They don't ask for a shared breaker. Our halt is enforced inside each agent's Bunker; only the trigger is shared.
- The 400-agent crash is a simulation. Our herd is five real models.
- Drills are labelled drills. The fake headline only ever names our own drill publisher.
- Everything runs on testnet.

## Open questions

- Do the free model tiers hold up under 5 agents polling every 30 seconds? If not, the herd slows to every 60 seconds.
- ~~Own pool or the existing mispriced testnet pool for the Collapse drill?~~ Answered: our own pool, in a drill dollar (DECISIONS 017).
