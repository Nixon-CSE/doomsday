# Decisions log

Short records of choices we made and why, newest first. If we change one, we add a new entry instead of editing the old one.

### 004 · Free and open models only (4 Dec)

We don't have paid API keys. The Tribunal and the Variants run on the Gemini free tier, Groq's free tier (open-weight Llama or Qwen) and a local open model through Ollama. Three families keep the judges independent, which matters more than model size here. The cost is weaker claim extraction from the small local model; that's acceptable because the actual checks are code.

### 003 · Sponsors: Hedera, then Bloxchain, then Tachi (3 Dec)

Hedera's Smartest DeFi Agent track is the main target, because every extra point it lists is part of the product. Bloxchain's brief describes our Bunker almost exactly, so it's second. Tachi's guarded-DeFi idea fits too, but it needs a slim contract on a non-standard chain, so it's third and cut first. We dropped ENS (our use was narrow) and Uniswap (not on Hedera).

### 002 · The AI can only tighten (2 Dec)

The Incursion Meter and the Petrov Switch work without any model. Tribunal votes can extend a halt or raise the state, never relax it. This keeps the model outside the trust boundary, and it's tested as an invariant.

### 001 · Pace real exits instead of blocking them (2 Dec)

When news is real, everyone gets the same small exit allowance every five minutes instead of a freeze. A long freeze during a real crash traps people. The SEC removed money-market fund gates in 2023 for the same reason.
