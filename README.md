# Doomsday

The Doomsday Clock for AI stampedes.

When one headline makes a crowd of AI trading agents rush into the same trade, Doomsday strikes midnight on Hedera and halts their risky trades on-chain. Then a tribunal of three AI judges, on three different open model families, checks the headline at its source. Real news gets an orderly, paced exit. A fake keeps the halt in place. The AI can never move money or loosen a rule; it can only say "wait".

Built for ETHGlobal Agentic Markets, 3–6 December 2026.

## Why

AI traders read the same feeds. In October 2026 researchers showed that one fake headline crashes a simulated market of 400 LLM-calibrated agents in every run, and that the exchange's price-only pause never fired ([arXiv 2609.19705](https://arxiv.org/abs/2609.19705), [arXiv 2610.26438](https://arxiv.org/abs/2610.26438)). Hedera has already seen a small version: HBAR roughly doubled intraday on a misread "BlackRock" post on 23 April 2024, then fell back.

## How it works

See [docs/TRD.md](docs/TRD.md) for the full design. In short:

- **Bunker**: each agent's vault. The agent can only call `swap`; the owner can always leave through the Exit Hatch.
- **Doomsday Clock**: Dawn → Dusk → Eclipse → Midnight.
- **Incursion Meter**: detects when 3+ agents with half the value move the same way within a minute. No AI involved.
- **Tribunal**: three judges, 2-of-3, and they can only make things stricter.
- **Herald**: the news feed agents pay for per read, with x402 on Hedera.
- **Variants**: five trader agents.
- **Nexus**: the live dashboard.

## Status

Building. Deployed addresses, transaction IDs, test counts and measured results will be listed here as they land.

## Docs

- [Product requirements](docs/PRD.md)
- [Technical design](docs/TRD.md)
- [Build plan](docs/IMPLEMENTATION.md)
- [Work phases and checklist](docs/PHASES.md)
- [Screens and words](docs/UX.md)
- [Decisions log](docs/DECISIONS.md)
- [Hackathon kickoff and ideation](docs/hackathon/)
- [How we used AI](AI_USAGE.md)

## What's real and what isn't

This section will be filled honestly before submission: what's live on testnet, which runs are labelled drills, and what we didn't finish.
