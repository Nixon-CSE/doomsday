# How we used AI tools

ETHGlobal asks every team to say where AI helped. This file is kept up to date as we build.

## Planning (before and at kickoff)

- Research on past ETHGlobal winners, sponsor tracks, papers and partner docs was done with Claude Code acting as a research assistant. Its notes informed the choices in `docs/DECISIONS.md`.
- The idea, the sponsor choices and the theme were decided by us. Claude Code proposed options and we picked.
- The docs in `docs/` were drafted with Claude Code from our decisions and then edited by us.

## Code

| Area | Files | Written by | AI assistance |
|---|---|---|---|
| (filled in as we go) | | | |

## Inside the product

Doomsday itself uses language models at runtime:

- The **Variants** (trader agents) use Gemini, Llama/Qwen via Groq, and a local Qwen model.
- The **Tribunal** judges use one model family each. The models only fill a strict template; the source and on-chain checks are ordinary code.
