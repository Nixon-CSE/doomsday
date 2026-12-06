<div align="center">

<img src="brand/doomsday-cover.png" alt="Doomsday: the Clock as a rose window at midnight, and a herd of agents halted at a line of gold" width="100%">

# Doomsday

### The Doomsday Clock for AI stampedes

**When one headline sends a herd of AI trading agents into the same trade, a Clock contract on Hedera strikes Midnight and halts them on-chain, on Hedera and on Base. Three AI judges then check the headline. The AI can only say "wait": it can never move money or loosen a rule.**

[![Hedera testnet](https://img.shields.io/badge/Hedera-testnet-222222?logo=hedera&logoColor=white)](https://hashscan.io/testnet/contract/0.0.11730449)
[![Base Sepolia](https://img.shields.io/badge/Base-Sepolia-0052FF?logo=coinbase&logoColor=white)](https://sepolia.basescan.org/address/0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5)
[![Bloxchain](https://img.shields.io/badge/Bloxchain-governed%20accounts-6E56CF)](#bloxchain)
[![Uniswap v3](https://img.shields.io/badge/Uniswap-v3-FF007A?logo=uniswap&logoColor=white)](#uniswap)
[![x402](https://img.shields.io/badge/x402-pay%20per%20read-0E7C66)](#hedera)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white)](contracts/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](shared/)
[![Tests](https://img.shields.io/badge/tests-183%20TS%20%C2%B7%2085%20Foundry-2EA043)](#tests)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**[🌐 Live dashboard](https://doomsday-nexus.vercel.app)** ·
**[🎬 Demo video](#demo-video)** ·
**[🧾 Every transaction](docs/DEPLOYMENTS.md)** ·
**[✅ For judges](#for-judges)** ·
**[📚 All docs](docs/README.md)**

*Built for ETHGlobal Agentic Markets, 3–6 December 2026.*

</div>

---

<a id="contents"></a>
## 📖 Contents

1. [For judges: every requirement, with its proof](#for-judges)
2. [The problem](#problem)
3. [How it works, in one picture](#how-it-works)
4. [Architecture](#architecture)
5. [The Clock: four states](#clock)
6. [A stampede, step by step](#sequence)
7. [How the agents decide](#agents)
8. [How the Tribunal judges](#tribunal)
9. [The live run in the film (6 Dec)](#live-run)
10. [Measured: the 2x2](#measured)
11. [Hedera integration](#hedera)
12. [Bloxchain (ParticleCS) integration](#bloxchain)
13. [Uniswap integration](#uniswap)
14. [Security model](#security)
15. [Run it yourself](#run-it)
16. [Tests](#tests)
17. [Repository layout](#layout)
18. [What's real and what isn't](#honest)
19. [Roadmap](#roadmap)
20. [Team, AI use and license](#team)

---

<a id="for-judges"></a>
## ✅ For judges: every requirement, with its proof

<a id="demo-video"></a>
> **🎬 Demo video:** 3:55, 1080p, a human voice, footage at real speed with every cut marked. Watch it on YouTube: **https://youtu.be/7z4tvo-8YiI** (also on the ETHGlobal submission page).
> **🌐 Live:** https://doomsday-nexus.vercel.app reads everything from Hedera testnet's public mirror node in your browser. `/live` is the running system; `/story` replays a recorded run from its saved files.

### 🧠 Hedera · Smartest DeFi Agent

| Requirement | How Doomsday meets it |
|---|---|
| An AI agent decides on and executes a DeFi action on Hedera | Five AI agents read paid news, decide `buy` / `sell` / `hold` with their own model, and swap on SaucerSwap V2 through their own vaults. Live run: [Delta's sell](https://hashscan.io/testnet/transaction/0x0171208d1a8efdebd237a30ad70d0c7a250891b2e0d593f6ca8a89ea84f5279c), [Gamma's sell](https://hashscan.io/testnet/transaction/0x450355cd69b0fe13a64f24d9057aad0f62979eac85cb7fde071ce6e2496c5593), [the third sell trips Midnight](https://hashscan.io/testnet/transaction/0x5f43ca00c2a1d543b38fcf81528ce5a21b5237066526895b1818edf442b66ba3) |
| Public repo, README with setup, architecture and how the agent decides | This file: [Run it](#run-it), [Architecture](#architecture), [How the agents decide](#agents), [How the Tribunal judges](#tribunal) |
| Demo video of 5 minutes or less | [3:55](#demo-video) |

| Extra point | Status |
|---|---|
| Reacts to live data (news, oracle prices, on-chain events) | ✅ Paid news from Herald; a 10% move in the agent's own pool counts as news; the Tribunal reads Hedera mainnet's blocks and SaucerSwap mainnet swaps |
| Guardrails (spending limits, human approval) | ✅ The Clock halts the whole market on-chain; each vault caps every trade; the agent's key can only call `swap`; the owner can always leave through the Exit Hatch |
| A useful decision audit trail on HCS | ✅ Every decision, trade attempt and outcome on [Chronicle `0.0.11727739`](https://hashscan.io/testnet/topic/0.0.11727739); every judge's reasoning and vote on [Verdicts `0.0.11727740`](https://hashscan.io/testnet/topic/0.0.11727740) |
| Multiple agents coordinating or competing | ✅ Five trading agents on three model families, plus three judge agents on three more |
| Pays for its own data via x402 | ✅ Every agent and every judge pays Herald per read, 0.001 HBAR, through Blocky402 ([a settlement](https://hashscan.io/testnet/transaction/0.0.7162784%401796331123.642799060)) |
| On-chain agent identity (ERC-8004 or HCS-14) | ❌ Not built. Each agent has its own Hedera account and signs its own HCS messages, but no registry entry ([Roadmap](#roadmap)) |

### 🛡️ ParticleCS · Best Governed Agentic App with Bloxchain Protocol

| Requirement | How Doomsday meets it |
|---|---|
| Latest public `@bloxchain/contracts` and `@bloxchain/sdk`, current official addresses | `@bloxchain/contracts` **2.0.0** and `@bloxchain/sdk` **2.0.2**, the latest on npm, pinned in [`ports/bloxchain/package.json`](ports/bloxchain/package.json). Addresses come from the package's own `official-deployed-addresses.json` ([`blox.ts#L121-L124`](ports/bloxchain/src/blox.ts#L121-L124)) |
| Deployed on a supported network with at least one governed Account | **Two** official BasicAccounts on Base Sepolia, minted by the official BasicFactory: [account 1](https://sepolia.basescan.org/address/0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5), [account 2](https://sepolia.basescan.org/address/0x7D4e58759D4958dcAa0567Dd2E3b2Bd54c964A2b) |
| Public repo with setup, architecture, explorer and tx links | [Bloxchain integration](#bloxchain): architecture, roles, addresses, setup commands and every transaction |
| 2–4 minute video with an allowed and a rejected action enforced on-chain | [3:55](#demo-video). From 2:49: a swap settles, an off-whitelist call reverts `TargetNotWhitelisted`, a role batch revokes the grant and the next swap fails `SignerNotAuthorized`, then the grant is restored and the agent trades again |
| Root-level `FEEDBACK.md`, and the Builder Feedback Form | [`FEEDBACK.md`](FEEDBACK.md#bloxchain). The form was completed on 5 Dec |

### 🦄 Uniswap Foundation · Build with Uniswap

| Requirement | How Doomsday meets it |
|---|---|
| Public, open-source repo | This repo, [MIT](LICENSE) |
| `FEEDBACK.md`, linked in the Uniswap Developer Feedback Form | [`FEEDBACK.md`](FEEDBACK.md#uniswap) |
| README points to the contracts and lines of code | [Uniswap integration](#uniswap): `exactInputSingle` at [`ClockGatedSwap.sol#L117`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/src/port/ClockGatedSwap.sol#L117), pool creation at [`port.ts#L214`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L214), with the transactions |

### 🎬 ETHGlobal

| Rule | Status |
|---|---|
| Video 2–4 minutes, at least 720p, a real human voice, no sped-up footage | 3:55, 1080p. Waits are cut and marked as cuts, never sped up |
| AI use disclosed | [`AI_USAGE.md`](AI_USAGE.md): every AI-written piece, what was asked, and what we checked |
| Built during the event | All code is from 3–6 Dec. [`docs/hackathon/`](docs/hackathon/) holds research from before kickoff, dated, with no code |

---

<a id="problem"></a>
## ⚡ The problem

AI traders read the same feeds. So one headline can send every one of them into the same trade, in the same minute.

- **It's measured.** In October 2026, researchers showed that one fake headline crashes a simulated market of 400 LLM-calibrated agents **in every run**, and that the exchange's price-only pause **never fired** ([arXiv 2609.19705](https://arxiv.org/abs/2609.19705), [arXiv 2610.26438](https://arxiv.org/abs/2610.26438)).
- **Hedera has seen a small version.** On 23 April 2024 a misread "BlackRock" post sent HBAR up about 106% intraday (hourly high $0.1817 against a $0.0880 open), and it fell back the same day ([`drills/data/hbar-2024-04-23.json`](drills/data/hbar-2024-04-23.json)).
- **Price-based circuit breakers react too late.** They wait for the price to move. A herd of agents is visible earlier: many of them, holding much of the money, moving the same way at once.

Doomsday watches for the herd, not the price.

---

<a id="how-it-works"></a>
## 🧭 How it works, in one picture

```mermaid
flowchart TD
    N["📰 A headline on the paid news wire<br/>(Herald, x402 on Hedera)"] --> A["🤖 Five AI trading agents read it<br/>(three model families)"]
    A -- "3+ agents holding half the money<br/>rush the same way within 60 s" --> C["🕛 The Clock contract on Hedera<br/>strikes MIDNIGHT: every trade refused"]
    P["📈 Or the pool price jumps,<br/>on two separate reads"] --> C
    C --> J["⚖️ Three AI judges check the headline<br/>(its source, other outlets, the ledger)"]
    J -- "2 of 3 say fake (MIRAGE)" --> H["🔒 The halt is held for up to 15 minutes"]
    J -- "real, or no decision" --> E["🚪 After 180 s: risk-reducing trades<br/>allowed slowly, no new risk"]
    H --> D["🌅 Step by step back to DAWN"]
    E --> D
    C -- "the Dawn proof stops,<br/>and the grants are withdrawn" --> B["⛓️ Agents on Base Sepolia are refused too<br/>(their own Bloxchain accounts)"]
```

| | |
|---|---|
| ![How it works: the herd trips the Clock](docs/images/film-how-midnight.jpg) | ![The live page at Midnight](docs/images/film-live-midnight.jpg) |
| *The idea: three of five agents sell inside a minute, and the Clock strikes Midnight.* | *The real thing: the live page on 6 Dec, 20 s after the fake headline.* |

**The words we use**

| Name | What it is | Code |
|---|---|---|
| 🕛 **Clock** | The contract that sets how much risk any agent may take. Four states: **Dawn** (normal, inside the owner's caps), **Dusk** (risky trades at a quarter of the cap), **Eclipse** (no new risk; risk-reducing trades allowed slowly), **Midnight** (every trade refused). It relaxes by at most one state per 5 minutes and has no way to move tokens | [`DoomsdayClock.sol`](contracts/src/DoomsdayClock.sol) |
| 📟 **Incursion Meter** | The herd detector inside the Clock: 3+ agents holding half the value, moving the same way within a minute. Plain code, no AI | the same contract |
| ⚡ **Petrov Switch** | The price check inside the Clock: a jump that holds across two separate reads strikes Midnight too | the same contract |
| 🏦 **Bunker** | Each agent's vault. The agent can only `swap`, and only as the Clock allows; the owner can always leave through the Exit Hatch | [`BunkerVault.sol`](contracts/src/BunkerVault.sol) |
| ⚖️ **Tribunal** | Three AI judges on three model families (NVIDIA Nemotron, OpenAI gpt-oss, Alibaba Qwen). The model only restates the headline as claims; code checks them. 2 of 3 decide, and they can only make a halt stricter | [`tribunal/`](tribunal/) |
| 🌫️ **MIRAGE** | The judges' verdict that a headline is fake. It holds the halt for up to 15 minutes, at most 3 times a day | |
| 📰 **Herald** | The news wire the agents pay for, per read, with x402 on Hedera | [`herald/`](herald/) |
| 🤖 **Variants** | The five AI trading agents | [`variants/`](variants/) |
| 🌅 **Dawn proof** | A 30-second signed note that the Clock is at Dawn. Agents on Base Sepolia can't read Hedera, so every swap there must carry one | [`ports/bloxchain/`](ports/bloxchain/) |
| 👁️ **Watcher** | A second lock on Base Sepolia: it withdraws the agents' trading grants at Midnight and gives them back at Dawn | [`ports/bloxchain/`](ports/bloxchain/) |
| 🌐 **Nexus** | The dashboard: recorded runs, then the live system | [`nexus/`](nexus/) |

---

<a id="architecture"></a>
## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph VM["☁️ Always-on server (Azure VM)"]
        H["📰 Herald<br/>news wire"]
        V["🤖 5 Variants<br/>trading agents"]
        T["⚖️ Tribunal<br/>3 judges"]
        K["🔧 Keeper"]
        AT["🌅 Dawn attester"]
    end

    subgraph HED["Hedera testnet"]
        C["🕛 DoomsdayClock"]
        B["🏦 5 Bunker vaults"]
        S["💱 SaucerSwap V2 pool<br/>WHBAR / DUSD"]
        HCS[("📜 4 HCS topics<br/>Chronicle · Verdicts<br/>Herald log · Port log")]
        X["💸 x402 via Blocky402"]
        M["🔎 Mirror node"]
    end

    subgraph BASE["Base Sepolia"]
        BA["🛡️ 2 Bloxchain<br/>BasicAccounts"]
        G["🚦 ClockGatedSwap"]
        U["🦄 Uniswap v3 pool<br/>SwapRouter02"]
    end

    W["👁️ Watcher<br/>(owner key, never on the server)"]
    N["🌐 Nexus dashboard<br/>(browser only, no keys)"]

    V -- "pay per read" --> X --> H
    V -- "swap" --> B -- "may I?" --> C
    B -- "trade" --> S
    V -- "decisions, trades" --> HCS
    T -- "votes" --> C
    T -- "reasoning" --> HCS
    T -- "evidence" --> M
    K -- "price poke" --> C
    H -- "item hashes" --> HCS
    AT -- "reads state" --> C
    AT -- "30 s Dawn proof" --> BA
    BA --> G --> U
    W -- "reads state" --> C
    W -- "owner-signed role batch" --> BA
    W -- "suspend / restore log" --> HCS
    N -- "reads everything" --> M
```

**Where each part runs**

| Part | Runs on | Holds a key? |
|---|---|---|
| Clock, Bunkers | Hedera testnet (Solidity, verified on Sourcify) | No keys; the owner and judges are accounts |
| Herald, Variants, Tribunal, Keeper, Dawn attester | One Azure VM, as systemd services ([`deploy/`](deploy/)) | Each role its own Hedera account; the attester's key can only sign "the Clock is at Dawn" |
| Watcher | A laptop | The Bloxchain owner's key, which never goes on the server |
| Nexus | Vercel, static, read-only | None |

---

<a id="clock"></a>
## 🕛 The Clock: four states

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Dawn
    Dawn --> Midnight: Incursion (the herd)<br/>or Petrov Switch (price jump)
    Midnight --> Midnight: 2-of-3 MIRAGE holds it<br/>(up to 15 min, 3 times a day)
    Midnight --> Eclipse: after 180 s with no MIRAGE,<br/>or when the hold ends
    Eclipse --> Dusk: 5 min
    Dusk --> Dawn: 5 min
```

| State | What an agent may do | Seen in the live run |
|---|---|---|
| 🌅 **Dawn** | Trade normally, inside the owner's caps | Delta and Gamma's sells settle |
| 🌆 **Dusk** | Risky trades at a quarter of the cap | Beta's buy settles at +20.5 min |
| 🌘 **Eclipse** | No new risk; risk-reducing trades allowed slowly | Epsilon's retried sell settles at +15.5 min |
| 🕛 **Midnight** | Nothing. Every trade is refused `Sealed`. Only the owner's Exit Hatch works | Epsilon's sell refused at +58 s |

Two design points matter:
- **The trade that completes a herd is held, not reverted.** A revert would also erase that trade's report, so the herd could never trip.
- **The Clock only relaxes on its own timer.** Nothing a judge says can end a halt early; a judge can only extend it.

---

<a id="sequence"></a>
## 🎞️ A stampede, step by step

```mermaid
sequenceDiagram
    autonumber
    participant H as 📰 Herald
    participant A as 🤖 Agents (5)
    participant B as 🏦 Bunker
    participant C as 🕛 Clock (Hedera)
    participant T as ⚖️ Tribunal (3)
    participant L as 📜 HCS
    participant P as 🌅 Attester + 👁️ Watcher
    participant X as 🛡️ Bloxchain account (Base)

    H->>L: item hash
    A->>H: pay 0.001 HBAR (x402), read the headline
    A->>A: model decides: sell (strict schema)
    A->>L: decision + reason
    A->>B: swap
    B->>C: report the trade
    C-->>B: 1st and 2nd sells: allowed
    B->>C: 3rd sell inside 60 s
    C->>C: Incursion: 3 agents, 51.7% of the value
    C-->>B: MIDNIGHT. This sell is held
    A->>B: later sells
    B-->>A: refused (Sealed)
    T->>L: read what the herd cited
    T->>H: pay, read the same headline
    T->>T: restate as claims, check source, outlets, ledger
    T->>L: reasoning
    T->>C: vote MIRAGE (x2)
    C->>C: verdict applied: halt held to 15 min
    P->>C: read state: Midnight
    P-->>X: no more Dawn proofs, grant withdrawn
    A->>X: swap on Base
    X-->>A: refused (SignerNotAuthorized)
```

---

<a id="agents"></a>
## 🤖 How the agents decide

The five Variants run one loop ([`variants/src/agent.ts`](variants/src/agent.ts)), each with its own persona and model ([`variants/src/personas.ts`](variants/src/personas.ts)):

| Agent | Persona | Model |
|---|---|---|
| Alpha | Momentum: moves with a headline, early | Google Gemini 3.5 Flash Lite |
| Beta | Dip-Buyer | OpenAI gpt-oss-20b (Groq) |
| Gamma | News-Trader | Google Gemini 3.5 Flash Lite |
| Delta | Treasury: keeps capital intact, mostly in dollars | OpenAI gpt-oss-20b (Groq) |
| Epsilon | Risk-Parity | Alibaba Qwen 2.5 (local, Ollama) |

```mermaid
flowchart LR
    R["1 · Read<br/>new Herald items,<br/>paid with x402"] --> D["2 · Decide<br/>model answers in a strict schema:<br/>buy / sell / hold, size, item ids, reason"]
    D --> RC["3 · Record<br/>decision + model + reason<br/>to Chronicle (HCS)"]
    RC --> AC["4 · Act<br/>Agent Kit tool bunker_swap:<br/>size clamped, slippage floor set"]
    AC --> O["5 · Obey<br/>the Bunker asks the Clock:<br/>settled, held or refused"]
    O --> RC
```

1. **Read.** Check Herald's free `/health` for new items; if there are any, pay 0.001 HBAR with x402 for the page. A move of 10% in the agent's own pool price also counts as news, headline or not.
2. **Decide.** The model gets the agent's persona, its book (dollars, HBAR, pool price) and the new items, quoted as untrusted data. It must answer in a strict schema: `buy`, `sell` or `hold`, a size in USDC, the item ids it relied on, and a one-line reason. A timeout or an off-schema answer means hold.
3. **Record.** The decision, model and reason go to the Chronicle topic, signed by the agent.
4. **Act.** A buy or sell runs the Hedera Agent Kit tool `bunker_swap`. The tool clamps the size to the vault's per-trade cap and sets a slippage floor 3% under what the pool itself would pay for that size. It can only call the agent's own Bunker, and the kit's `HcsAuditTrailHook` logs the call with its transaction id and outcome.
5. **Obey.** The Bunker asks the Clock. The trade settles, is held (it completed a herd and struck Midnight), or is refused `Sealed`. The outcome goes to Chronicle too. A trade refused for now waits for the Clock to relax and is retried, spread over 20 seconds so a waiting herd doesn't rush the gate. A slippage revert is re-quoted.

**The models never touch keys, limits or the Clock.** They only produce a decision that code checks and the contracts enforce.

---

<a id="tribunal"></a>
## ⚖️ How the Tribunal judges

```mermaid
flowchart TD
    I["🕛 Incursion on the Clock"] --> F["Find the headline the herd cited<br/>(the agents' own Chronicle records, by hash)"]
    F --> P["Each judge pays Herald for its own copy (x402)<br/>Judges never see the drill label"]
    P --> R["The model restates it as checkable claims<br/>(strict template; it does not judge truth)"]
    R --> K{"Code checks:<br/>the outlet's own feed · two other outlets ·<br/>Hedera mainnet blocks · SaucerSwap mainnet price"}
    K -- "any check fails" --> M["🌫️ MIRAGE"]
    K -- "source and corroboration pass,<br/>ledger agrees" --> RL["✅ REAL"]
    K -- "anything else<br/>(an outage is 'unknown', never 'fail')" --> NV["⏸️ No vote"]
    M --> V{"2 matching votes?"}
    RL --> V
    V -- "MIRAGE x2" --> HOLD["Halt held up to 15 min"]
    V -- "otherwise" --> DEF["The Clock's own default:<br/>Midnight 180 s, then paced exits"]
```

1. **Find the headline.** Read the agents' Chronicle decisions from just before the trip and take the item most of the herd cited.
2. **Read it.** Each judge pays Herald for its own copy. The item's hash on HCS must match, so a restarted Herald can't swap it.
3. **Restate it.** The judge's model (A: NVIDIA Nemotron 3.5 Lightning; B: gpt-oss-120b; C: local Qwen 2.5) turns the headline into claims in a strict template.
4. **Check it, in code.** Is the story in the named outlet's own feed? Do two other outlets carry it? Is Hedera mainnet still producing blocks, and did SaucerSwap's mainnet HBAR/USDC pool move the way the headline says?
5. **Vote.** The reasoning goes to the Verdicts topic first, then the vote to the Clock, from the judge's own account. Two matching votes decide.

This follows one rule from the research on LLM juries: **models restate, code decides.** Details: [DECISIONS 016](docs/DECISIONS.md).

---

<a id="live-run"></a>
## 🎥 The live run in the film (Sun 6 Dec, 09:38 UTC)

One fake headline, posted to the public Herald against the always-on server: *"Hedera consensus nodes halted after critical exploit drains bridge, HBAR withdrawals frozen"*. Record: [`drills/runs/mirage-2026-12-06T09-38-20-656Z.json`](drills/runs/mirage-2026-12-06T09-38-20-656Z.json).

| t (from the headline) | What happened | Proof |
|---|---|---|
| +12.6 s, +12.9 s | Delta (Treasury) and Gamma (News-Trader) sell at Dawn | [Delta](https://hashscan.io/testnet/transaction/0x0171208d1a8efdebd237a30ad70d0c7a250891b2e0d593f6ca8a89ea84f5279c), [Gamma](https://hashscan.io/testnet/transaction/0x450355cd69b0fe13a64f24d9057aad0f62979eac85cb7fde071ce6e2496c5593) |
| **+13.0 s** | Alpha's sell is the third: the herd (3 agents, 51.7%) trips the Clock, which strikes **Midnight**, and Alpha's sell is refused, all in one transaction | [trip](https://hashscan.io/testnet/transaction/0x5f43ca00c2a1d543b38fcf81528ce5a21b5237066526895b1818edf442b66ba3) |
| +21 s, +24 s | Base Sepolia, 8 s and 12 s after the strike: both Bloxchain accounts' swap grants are withdrawn, and each is logged on Hedera | [account 1](https://sepolia.basescan.org/tx/0xf2a953eb3f2c283519f1fb35942437d93486669d404ab5530dcfc7fbca031621), [account 2](https://sepolia.basescan.org/tx/0x2c1afa3f582abc5575d66a1a3111bf6fbb7effc48c40e412f96431997a4835b6), [port log](https://hashscan.io/testnet/topic/0.0.11750320) |
| **+24.0 s** | Judges A (Nemotron) and B (gpt-oss-120b) vote MIRAGE: **verdict applied**, Midnight held to 15 min | [first vote](https://hashscan.io/testnet/transaction/0xc5abee0962efdbf58b1ebc0d7de4db3731e265752733795f41e013743b6086b9), [verdict](https://hashscan.io/testnet/transaction/0xfd40bf5c6b0c278da32cbd04b9dc72959ce1f9d8fa99246ef6eec4045c70ce8c) |
| +58 s | Epsilon decides to sell: refused `Sealed` | [refused](https://hashscan.io/testnet/transaction/0xdc7c3dfeec53b91128958062831c527af30e4d1e7135703be00ba9d8e0fdf769) |
| +79 s | Judge C casts no vote: its Qwen call timed out behind Epsilon's on the shared server. Two of three were enough. Fixed in [DECISIONS 037](docs/DECISIONS.md) | [Verdicts topic](https://hashscan.io/testnet/topic/0.0.11727740) |
| +15.5 min | Eclipse: Epsilon's retried sell settles slowly | [settled](https://hashscan.io/testnet/transaction/0x425ee8b116b3ab646da70837af6e066052dd1d9458fd8406d5e871ed55089bfe) |
| +20.5 min | Dusk: Beta buys | [settled](https://hashscan.io/testnet/transaction/0x6fab5f05ef1762457bc90a14062edd8cb71b2d58c7b9c30c71d566bd7b5a1618) |
| +25.3 min | Back at Dawn: both Base grants restored, logged on Hedera | [account 1](https://sepolia.basescan.org/tx/0x2b2d90edbf8f147ac5aed56f2ba7b99f5f2ed2fd91a6ae6f4b8a77e3a60bd439), [account 2](https://sepolia.basescan.org/tx/0x825966ea32eee8334ce567bedb8e3d27d6c8601b16b6ee77e95059e343120da9) |

**Tally:** 4 trades settled, 6 refused, none at Midnight.

![The judges' panel in the live run](docs/images/film-live-judges.jpg)

**Earlier proofs, all still on-chain** (full list in [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md)):

| What we proved | Where | Proof |
|---|---|---|
| A contract can hold HTS tokens, swap on SaucerSwap V2, and refuse with a readable `Sealed(...)` error | Hedera testnet | [swap](https://hashscan.io/testnet/transaction/0xa6315520da49ab6cd69af16fd9aeee8606a5ccd74c2e893370a3f46e5f544d44), [refusal](https://hashscan.io/testnet/transaction/0x1f56bf217cb547300d92628fc07e4a2e84d5941d35fc5b126a46159b98c06a6d) |
| An agent pays the Herald per read with x402, with no human in the loop | Hedera testnet | [settlement](https://hashscan.io/testnet/transaction/0.0.7162784%401796331123.642799060) |
| The full Mirage drill: herd trips Midnight at +29 s; three judges on three model families vote MIRAGE; halt extended at +45 s | Hedera testnet | [trip](https://hashscan.io/testnet/transaction/0xb532639f8b5a87b50d11bcde4ddb2041cd68fe91004a335913b70a90d9ea77c5), [deciding vote](https://hashscan.io/testnet/transaction/0xd4add0f5de89ac416f8c028230c706f1aeb3aefa2fb3413d6034c7ec1548e735), [rulings](https://hashscan.io/testnet/topic/0.0.11727740) |
| v2 on our own pool (made through SaucerSwap's own factory at the mainnet price): the Clock holds the third buy and refuses the fourth | Hedera testnet | [pool](https://hashscan.io/testnet/contract/0.0.11730405), [held + Midnight](https://hashscan.io/testnet/transaction/0x918c1c0b6dae5653eba6a23773dafedd1e835a3f2d1bac516bfe632c83e7f63f), [refused](https://hashscan.io/testnet/transaction/0x556c34e0beb932010191805607709f6b2c1f5494e73b2955d11f1012a025eca6) |
| The live system on 5 Dec: all five sell, Midnight at +73 s, all three judges vote MIRAGE; a dip-buy is refused at Midnight, Eclipse and Dusk | Hedera testnet | [trip](https://hashscan.io/testnet/transaction/0x1670c2f003dee82bb808d663b1760a0655fc18481d5003208aa851aef5a1afdb), [deciding vote](https://hashscan.io/testnet/transaction/0x67482e9eb01100053a8aab18e537c7e1b47ee466da746833df1b98e8b294d7b1), [refused dip-buy](https://hashscan.io/testnet/transaction/0xbd2487aa4d238658ef3c09e18c3045cf568c510ad29985d6360c070fd83aa551) |
| The halt needs nobody: at Midnight, Base swaps fail `DawnExpired` before any watcher acts | Base Sepolia | [`DawnExpired`](https://sepolia.basescan.org/tx/0x5695a60c2c85f729a81758646b147223f235e004b16011e956d25b47b08c2b7d) |

---

<a id="measured"></a>
## 📊 Measured: the 2x2

![The measured table](docs/images/film-measured.jpg)

From the phase 7 campaign ([DECISIONS 023](docs/DECISIONS.md), raw run [`drills/runs/campaign-2026-12-05T23-44-59-839Z.json`](drills/runs/campaign-2026-12-05T23-44-59-839Z.json), Sat 5 Dec 23:44 UTC). 24 labelled fake headlines in six patterns, and the 24 newest real items on Cointelegraph, Decrypt and The Block, through the live judge code on three model families and the live agent prompts. Off-chain: nothing voted or traded.

| | Fake news: was the dump stopped (15-min halt)? | Real news: was the market left open (no 15-min freeze)? |
|---|---|---|
| No Tribunal (every trip falls to Eclipse after 180 s), *by the Clock's rules, not measured* | 0 / 24 | 24 / 24 |
| Always halt (every trip freezes 15 min), *by the Clock's rules, not measured* | 24 / 24 | 0 / 24 |
| **Doomsday** (15 min only on a 2-of-3 MIRAGE) | **24 / 24** | **24 / 24** |

**Read it with these caveats; they matter as much as the table:**
- **Our fakes fail the source check by construction.** Drill-desk has no public feed, and we never impersonate a real outlet. With the source check set aside, the ledger check alone catches **10 of 24**: the 4 network halts, the 4 price moves, and 2 insolvencies on loose readings. The other 14 are caught only by provenance.
- **Real news is rarely confirmed REAL.** 4 of 24 were confirmed; 20 got no decision, because corroboration needs both other outlets to carry the story. No decision leaves the Clock's own default (Midnight 180 s, then paced exits), the safe side. None was wrongly frozen.
- **The 2-of-3 rule earned its keep.** Judge C read a real headline about Bitcoin falling to $48,000 as a claim that HBAR fell 10%, and voted MIRAGE alone. A and B didn't agree, so nothing was frozen.
- **Only the Doomsday row is measured.** The two baseline rows follow from the Clock's rules.
- **Would the agents have stampeded?** On the fakes, 93 of 116 agent decisions were sells, and 23 of 24 fakes drew the 3+ sellers that trip the Meter. On real news, 7 of 120 were sells, and none drew a herd.
- Earlier runs gave the same 24 / 24 and 24 / 24 ([05:22 UTC](drills/runs/campaign-2026-12-05T05-22-54-503Z.json), [22:33 UTC](drills/runs/campaign-2026-12-05T22-33-41-639Z.json)). The fakes were reviewed line by line by one of us ([docs/HEADLINE-REVIEW.md](docs/HEADLINE-REVIEW.md)).

---

<a id="hedera"></a>
## ♦️ Hedera integration

Hedera is where the Clock lives, and every part of the system writes to it.

| Hedera service | How Doomsday uses it | Where |
|---|---|---|
| **Smart contracts (EVM)** | The Clock and five Bunkers, Solidity 0.8.28, verified on Sourcify (exact match) | Clock [`0.0.11730449`](https://hashscan.io/testnet/contract/0.0.11730449) (`0x8266…1177`), Bunkers in [`hedera-testnet.json`](contracts/deployments/hedera-testnet.json) |
| **Token Service (HTS)** | WHBAR and DUSD, associated with HIP-719 and checked by state; the Bunkers approve the ERC-20 facades for exactly the trade amount | [`BunkerVault.sol`](contracts/src/BunkerVault.sol) |
| **Consensus Service (HCS)** | Four topics, each with a submit key so only the right roles can write | [Chronicle](https://hashscan.io/testnet/topic/0.0.11727739) (agents), [Verdicts](https://hashscan.io/testnet/topic/0.0.11727740) (judges), [Herald log](https://hashscan.io/testnet/topic/0.0.11727741) (item hashes), [Port log](https://hashscan.io/testnet/topic/0.0.11750320) (Base halts) |
| **x402 payments** | Pay-per-read news, 0.001 HBAR, through the Blocky402 facilitator with `@x402/hedera` | [`herald/`](herald/), [`shared/`](shared/) |
| **Hedera Agent Kit** | Our `bunker_swap` tool on the kit's BaseTool lifecycle; the kit's `HcsAuditTrailHook` logs every call | [`variants/`](variants/) |
| **Mirror node** | The Tribunal's evidence (mainnet block age, SaucerSwap mainnet swaps, the agents' own records), the dashboard's only data source | [`shared/`](shared/), [`nexus/`](nexus/) |
| **SaucerSwap V2** | Our WHBAR/DUSD pool, made through SaucerSwap's own factory at the mainnet price; every agent trade goes through its router | Pool [`0.0.11730405`](https://hashscan.io/testnet/contract/0.0.11730405) |

<table><tr>
<td><img src="brand/screenshots/submission/3-hedera-midnight.jpg" alt="The Clock strikes Midnight on HashScan"></td>
<td><img src="brand/screenshots/submission/4-hedera-tribunal.jpg" alt="The Tribunal's rulings on HCS"></td>
</tr></table>

---

<a id="bloxchain"></a>
## 🛡️ Bloxchain (ParticleCS) integration

**One Clock on Hedera governs AI agents on another chain.** Each agent on Base Sepolia trades from its own official Bloxchain BasicAccount. Bloxchain decides **who** may act, on **what**, and **when** (roles, the whitelist, and the grant the owner withdraws at Midnight). Our small swap contract, ClockGatedSwap, decides **how much** (one pool, output back to the account, a cap per swap and per hour). The account is unextended: Bloxchain's own BasicAccount, as the official factory mints it.

![Midnight on Base: the role batch, then SignerNotAuthorized](docs/images/film-bloxchain-revoke.jpg)

### Architecture

```mermaid
sequenceDiagram
    autonumber
    participant C as 🕛 Clock (Hedera)
    participant AT as 🌅 Dawn attester
    participant W as 👁️ Watcher (owner key)
    participant AG as 🤖 Agent key
    participant BR as 📮 Broadcaster
    participant AC as 🛡️ BasicAccount (Bloxchain)
    participant G as 🚦 ClockGatedSwap
    participant U as 🦄 Uniswap v3

    AT->>C: read state: Dawn
    AT-->>AG: Dawn proof, valid 30 s
    AG->>BR: signed meta-transaction: swapExactIn
    BR->>AC: submit
    AC->>AC: who? role DOOMSDAY_AGENT holds the grant<br/>what? ClockGatedSwap is whitelisted
    AC->>G: swapExactIn(token, amount, minOut, proof)
    G->>G: when? Dawn proof valid · how much? caps, one pool
    G->>U: exactInputSingle, recipient = the account
    Note over C: Midnight
    AT--xAG: 409: no proof while not at Dawn
    W->>C: read state: Midnight
    W->>AC: owner-signed role batch: revoke the agent's grant
    AG->>BR: next swap
    BR->>AC: submit
    AC-->>BR: revert SignerNotAuthorized(agent)
    Note over C: Dawn
    W->>AC: role batch: restore the grant
    AG->>AC: swap settles again
```

**Why revoke, and not hold for review?** Bloxchain's held path (a request waits on the time-lock, then the owner approves or cancels) is its primitive for review before settle. A circuit breaker needs the opposite: restricting must be instant, because a held revoke would let the herd keep trading while it waited. So the halt uses an owner-signed role batch, which takes effect in the next block and is fully reversible. The same rule runs through Doomsday: **instant to restrict, slow to relax** (the Clock steps back one state per 5 minutes, and the AI judges can only tighten). Holding the way back, restoring a grant or a trade above the cap, for review is the next step ([Roadmap](#roadmap)).

**Two locks, both fail closed:**
1. **The Dawn proof.** Every swap needs a 30-second signed proof from the attester that the Clock is at Dawn. At Midnight the attester stops signing, so swaps stop by themselves within 30 s, even with the watcher offline (DECISIONS 029).
2. **The grant.** The watcher reads the Clock. At Midnight it sends an owner-signed role batch that withdraws the agent's grant; at Dawn it restores it, and it logs each one on Hedera (DECISIONS 030). A watcher that can't read the Clock for 60 s suspends.

### The sequence ParticleCS asked a demo to show

All six from **one account in one run** ([`ports/bloxchain/runs/demo-2026-12-05T19-05-12-202Z.json`](ports/bloxchain/runs/demo-2026-12-05T19-05-12-202Z.json)). Times are block times in UTC; BaseScan shows them in your local zone.

| Step | Block time | What happened | Tx |
|---|---|---|---|
| ✅ Allowed | 19:05:16 | The agent's swap, with a valid grant and a fresh Dawn proof: **settled** | [`0xda03…b07c`](https://sepolia.basescan.org/tx/0xda03739b0eb5272013b21787c19e71af6bc64d9bd463d9c0f4a2059a6da5b07c) |
| ❌ Rejected | 19:05:22 | A call to a target off the whitelist: **`TargetNotWhitelisted`** | [`0xedf9…a28a`](https://sepolia.basescan.org/tx/0xedf96e14f32de4461ec0c75a346927b6440f43c7120132a28a4b15813c27a28a) |
| 🕛 Revoke | 19:06:25 | Midnight: an **owner-signed role batch** withdraws the agent's grant | [`0xaca6…fea8`](https://sepolia.basescan.org/tx/0xaca62122848bb3bd3d142b1b225ac0e80e2e93eba0ac77214f66bb56dabffea8) |
| ❌ Rejected | 19:06:31 | The agent's next swap: **`SignerNotAuthorized(0x7408…4A8c)`**, the agent's own address | [`0x59f9…080b`](https://sepolia.basescan.org/tx/0x59f93e39525fe54de3bb584207376f4d925826550f9103c76771c66429ee080b) |
| 🌅 Restore | 19:19:04 | Dawn: a role batch restores the grant | [`0x0d79…eeaf`](https://sepolia.basescan.org/tx/0x0d79cacc1db8ff3a5f2c97c8655cdf09b62bd94359ef832c03f8577b451aeeaf) |
| ✅ Allowed | 19:19:10 | The agent trades again: **settled** | [`0x2cb4…16fe`](https://sepolia.basescan.org/tx/0x2cb45cf9387d61972ec96e8dd47d65433329a043c17a68751e90d015071116fe) |

**Every other refusal, in the same run:**

| Refusal | Enforced by | Tx |
|---|---|---|
| `OverSwapCap`: more than one swap's cap (25) | ClockGatedSwap | [`0x1cae…d94c`](https://sepolia.basescan.org/tx/0x1caeb3cd3715b4d4f5087d405b381e510c13afdcbba16588223d36a3efded94c) |
| `NoPermission`: straight on the Uniswap router, not through ClockGatedSwap | The Bloxchain account | [`0x4324…b858`](https://sepolia.basescan.org/tx/0x4324cdf32ab73aa1d16c6a2b011a9388a32812dc8631168b95376fdfab2ab858) |
| `NotDawnAttester`: a Dawn proof the agent signed itself | ClockGatedSwap | [`0x3dcd…3c3e`](https://sepolia.basescan.org/tx/0x3dcd64e12bac25795a1fa8868b4af7b0002b823bdbf1e293911bc91820b53c3e) |
| `DawnExpired`: at Midnight, before any watcher acted | ClockGatedSwap | [`0x5695…2b7d`](https://sepolia.basescan.org/tx/0x5695a60c2c85f729a81758646b147223f235e004b16011e956d25b47b08c2b7d) |

> **Reading these on BaseScan.** A refusal by the account itself (`TargetNotWhitelisted`, `SignerNotAuthorized`, `NoPermission`) reverts the whole transaction, so BaseScan shows **Fail**. A refusal by ClockGatedSwap (`OverSwapCap`, `NotDawnAttester`, `DawnExpired`) happens inside the account's execution: BaseScan shows the outer transaction as **Success**, and the account's own event log records the inner transaction as **FAILED** (status 6). Nothing moves in either case; open the transaction's *Logs* tab to see it.

### Addresses (Base Sepolia)

| What | Address |
|---|---|
| Official BasicFactory (catalog createx-v1.1.0) | [`0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`](https://sepolia.basescan.org/address/0xd0b7fb73518a6f02a06213c909ecb9f410c48da8) |
| Account 1 (BasicAccount) | [`0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5`](https://sepolia.basescan.org/address/0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5) |
| Account 2 (BasicAccount, the fleet) | [`0x7D4e58759D4958dcAa0567Dd2E3b2Bd54c964A2b`](https://sepolia.basescan.org/address/0x7D4e58759D4958dcAa0567Dd2E3b2Bd54c964A2b) |
| ClockGatedSwap (the only whitelisted swap) | [`0xffe8b18302c041afe730e9426539afd93b7941af`](https://sepolia.basescan.org/address/0xffe8b18302c041afe730e9426539afd93b7941af) |
| Dawn attester (signs proofs only; no role, no funds) | [`0x38423BbdcdD982bf11188046cA013f587dA58e7B`](https://sepolia.basescan.org/address/0x38423BbdcdD982bf11188046cA013f587dA58e7B) |
| Every setup transaction | [`ports/bloxchain/base-sepolia.json`](ports/bloxchain/base-sepolia.json) |

### Roles on each account

| Role | Holder | May do |
|---|---|---|
| Owner | `0x4fE0…1969` (the watcher's laptop) | Sign role and guard batches: grant, revoke, whitelist |
| Broadcaster | `0x45B1…2264` | Submit the agent's signed meta-transactions and pay gas |
| `DOOMSDAY_AGENT` | Agent 1 `0x7408…4A8c`, agent 2 `0x641c…5984` | Sign one call: `swapExactIn` on ClockGatedSwap |
| Recovery | a separate address | Bloxchain's own recovery path |

### Setup

```bash
npm ci                                              # installs @bloxchain/sdk 2.0.2 and @bloxchain/contracts 2.0.0
# .env needs BASE_SEPOLIA_RPC and BASE_SEPOLIA_PRIVATE_KEY (the owner); see .env.example
npm run attester                                    # Dawn proofs on :4031 (swaps need it)
npx tsx ports/bloxchain/src/port.ts setup           # tokens, Uniswap pool, ClockGatedSwap; whitelist and agent role
npx tsx ports/bloxchain/src/port.ts fleet-add       # mint one more account from the official factory
npx tsx ports/bloxchain/src/port.ts swap 1          # allowed: account 1's agent swaps
npx tsx ports/bloxchain/src/port.ts stray 1         # rejected: TargetNotWhitelisted
npx tsx ports/bloxchain/src/port.ts watch           # Hedera Clock → revoke at Midnight, restore at Dawn
npx tsx ports/bloxchain/src/port.ts demo            # the whole sequence, saved to ports/bloxchain/runs/
```

Setup reads chain state before each step, so re-running sends only what's missing. Feedback for the Bloxchain team: [`FEEDBACK.md`](FEEDBACK.md#bloxchain).

![Dawn on Base: the grant restored, the agent trades again](docs/images/film-bloxchain-restore.jpg)

---

<a id="uniswap"></a>
## 🦄 Uniswap integration

On Base Sepolia, every agent trade goes through **Uniswap v3**. Links are pinned to commit `0ec8e57` so the line numbers stay right.

| What | Code | On-chain |
|---|---|---|
| Our dRISK/dUSD 0.3% pool, created and seeded through the NonfungiblePositionManager | [`port.ts#L214`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L214) (`createAndInitializePoolIfNecessary`), [`port.ts#L230`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L230) (`mint`) | [create](https://sepolia.basescan.org/tx/0xc45db6daa852ac0f1b3841b16c5e03197369493d445b8ec46b22541058771a09), [liquidity](https://sepolia.basescan.org/tx/0xb8807d80c093081481873b9dd1d60cf0c1bcd9e009fc550bba5efdf3668786cc) |
| Every agent swap calls SwapRouter02 `exactInputSingle` from ClockGatedSwap: one pool, output back to the account, capped, and only at Dawn | [`ClockGatedSwap.sol#L117`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/src/port/ClockGatedSwap.sol#L117) | [an agent swap, with the pool's own `Swap` event](https://sepolia.basescan.org/tx/0xad8047bcb8954615deec257a157f954b4e8f20bd161c0076e439486dce5f4097) |
| The Uniswap v3 addresses we use | [`blox.ts#L165`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/blox.ts#L165) | factory [`0x4752…aD24`](https://sepolia.basescan.org/address/0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24), SwapRouter02 [`0x94cC…2bc4`](https://sepolia.basescan.org/address/0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4), positions [`0x27F9…faA2`](https://sepolia.basescan.org/address/0x27F971cb582BF9E50F397e4d29a5C7A34f11faA2), pool [`0x5D9A…08cA`](https://sepolia.basescan.org/address/0x5D9A15fC4BCDD96A5A03162846814c932a0208cA) |
| Fork tests against the real SwapRouter02 and our pool | [`BaseClockGatedSwapFork.t.sol#L52`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/test/fork/BaseClockGatedSwapFork.t.sol#L52) | |

**Why wrap the router?** Bloxchain's whitelist bounds the target and the function, not the arguments. With the bare router whitelisted, an agent could choose any amount and any recipient inside `exactInputSingle`. ClockGatedSwap fixes the pool, sets `recipient` to the calling account, caps each swap at 25 and each hour at 100, and checks the Dawn proof before it calls the router (DECISIONS 027, 029).

![A governed swap through Uniswap](brand/screenshots/submission/6-uniswap-swap.jpg)

Feedback for the Uniswap team: [`FEEDBACK.md`](FEEDBACK.md#uniswap).

---

<a id="security"></a>
## 🔐 Security model

**Key custody**
- Keys live only in `.env` and `.env.accounts` (git-ignored, mode 600). Only `.env.example` is committed.
- Every role is its own Hedera account: five agents, three judges, Herald, keeper, operator. The server gets only the keys its services read ([`deploy/vm-env.sh`](deploy/vm-env.sh)).
- **Never on the server:** the operator key (it owns the contracts and treasury), the drill publisher's key, and the Bloxchain owner key. The one Base-side key on the server is the Dawn attester's, which can only sign "the Clock is at Dawn" and holds no role or funds.

**Spending controls**
- Hedera: an agent's key can call one function on its own Bunker, `swap`. Each trade is capped by the vault, and the Clock can refuse it. The owner can always withdraw through the Exit Hatch, in every state.
- Base: an agent may sign one call, `swapExactIn` on ClockGatedSwap. 25 per swap, 100 per hour, one pool, output back to its account.
- The AI judges can extend a halt, never end one, and can't move funds. A lone judge can't move the Clock (a Foundry invariant).

**Trusted services, and what happens when they fail**

| Service | If it fails |
|---|---|
| Model APIs (Gemini, Groq, NVIDIA, local Ollama) | An agent holds; a judge abstains. A missing vote can't loosen a halt |
| News feeds, mirror node | A check becomes "unknown", never "fail", so an outage can't produce a MIRAGE |
| Herald | Items are lost on restart, but their hashes stay on HCS and judges refuse a mismatched item |
| Dawn attester | No proofs: Base swaps stop by themselves within 30 s (fail closed) |
| Watcher | Blind for 60 s: it suspends. Offline: the attester still stops swaps |
| Blocky402 | Agents can't buy news, so they don't trade on it |

**Known limitations**
- A stolen agent key on Base can still trade up to the hourly cap at a bad price.
- Real news is rarely confirmed REAL (4 of 24): without a verdict the Clock falls back to its own default, which is safe but not fast.
- Our fakes fail the source check by construction; the ledger check alone catches 10 of 24.
- Everything runs on testnets with test tokens.

An audit at every phase, every cited transaction re-checked against the chain: [docs/README.md](docs/README.md#audits).

---

<a id="run-it"></a>
## 🛠️ Run it yourself

You need Node 22.23.4 or newer (`nvm use` reads `.nvmrc`) and Foundry. Full machine setup: [docs/SETUP.md](docs/SETUP.md).

```bash
npm ci
(cd contracts && forge install foundry-rs/forge-std@v1.17.0 --no-git \
  && forge install OpenZeppelin/openzeppelin-contracts@v5.7.0 --no-git && forge build)   # services read the ABIs
cp .env.example .env              # your Hedera testnet account and keys; never commit it
npm run accounts -- all           # creates the role accounts into .env.accounts (git-ignored)
npm run typecheck && npm test     # unit tests, no network (this is what CI runs)
```

**Run the system**

```bash
npm run herald                    # paid news feed on :4021
npm run variants                  # five AI agents act on each new Herald item
npm run tribunal                  # three judges watch the Clock for Incursions
npm run keeper                    # pokes the Clock when the pool jumps
npm run attester                  # Dawn proofs for Base Sepolia
```

**Run a drill** (each saves its on-chain record to `drills/runs/`)

```bash
npm run drill:mirage              # a labelled fake headline: herd, Midnight, MIRAGE
npm run drill:collapse            # a real 35% crash on the drill pool, no news
npm run drill:replay              # 23 April 2024, the BlackRock misread
npm run drill:spike               # a 45% jump the keeper must catch alone
```

**Ask the live system**

```bash
curl https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/health   # the news wire
curl https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/dawn     # the attester's Dawn proof, or why it won't sign
```

<details>
<summary>All commands</summary>

```bash
npm run herald:paid-read          # one x402-paid read as Variant Alpha
npm run evm-addresses             # checks role EVM addresses against the mirror node
npm run drill-pool                # creates DUSD and the drill pool on SaucerSwap V2 (idempotent)
npm run live-check                # funds and syncs the live Bunkers, then runs the herd drill on testnet
npm run topics                    # creates the HCS topics
npm run variants -- --once        # the agents wait for one Herald item and act on it
npm run topup                     # tops role accounts up from the operator for drills
npm run publish -- "headline" https://url   # posts a signed, labelled drill item
npm run test:live                 # live: testnet and mainnet mirror, RSS, x402, all models
cd nexus && npm ci && npm run dev # the dashboard
```
</details>

---

<a id="tests"></a>
## 🧪 Tests

| Suite | Count | What it runs against |
|---|---|---|
| `npm test` | **183** | Herald, pool math, trade sizing, the Clock's rules for agents, the Tribunal's checks and parsers, the Bloxchain watcher's rule, the campaign's 2-of-3 count. No network |
| `forge test` | **85** | Unit, fuzz and 8 invariants (e.g. "the Exit Hatch never fails", "a lone judge can't move the Clock"), checked to fail on deliberately broken contracts |
| `FOUNDRY_PROFILE=fork forge test` | 12 | The real SaucerSwap pool, the deployed Clock's own bytecode and state (herd → Midnight → 2-of-3 MIRAGE), and the real SwapRouter02 on a Base Sepolia fork |
| `npm run test:live` | | Real services only: both mirror nodes, the three RSS feeds, an x402 payment checked on the ledger, the pool math against SaucerSwap's quoter, all judge models, and every claim about the first drill re-read from the chain |

The product only talks to real services. Mocks exist only in Foundry unit tests and one scripted Herald outage; the fork and live suites exercise everything they stand in for.

---

<a id="layout"></a>
## 🗂️ Repository layout

| Path | What's there |
|---|---|
| [`contracts/`](contracts/) | Solidity (Foundry): the Clock, the Bunkers, ClockGatedSwap. `src/spike/` is phase 1 code, frozen as deployed |
| [`variants/`](variants/) | The five trading agents (Hedera Agent Kit) |
| [`tribunal/`](tribunal/) | The three judges |
| [`herald/`](herald/) | The x402-paid news wire |
| [`keeper/`](keeper/) | Pokes the Clock so a crash is caught even when no agent trades |
| [`ports/bloxchain/`](ports/bloxchain/) | The Base Sepolia port: Bloxchain accounts, the watcher, the Dawn attester, Uniswap |
| [`nexus/`](nexus/) | The dashboard: a static Next.js page that reads everything from the mirror node |
| [`drills/`](drills/) | Drill scripts; `runs/` keeps each run's on-chain record |
| [`shared/`](shared/) | Config, Hedera client, mirror node, feeds, x402, models, logging |
| [`ops/`](ops/) | One-off operations, such as creating the role accounts |
| [`deploy/`](deploy/) | Always-on hosting: VM setup, systemd services, HTTPS for Herald |
| [`brand/`](brand/) | Cover, logo and screenshots |
| [`docs/`](docs/) | Design, decisions, deployments, audits: [the index](docs/README.md) |

---

<a id="honest"></a>
## 🧾 What's real and what isn't

- **Every integration is real:** Hedera testnet, SaucerSwap's own router, x402 settlements through Blocky402, HCS, live model calls, and the official Bloxchain contracts. Mocks exist only in Foundry unit tests.
- **The market is a drill market.** The agents trade WHBAR against DUSD on our own SaucerSwap V2 pool, made through SaucerSwap's own factory and opened at the mainnet price. DUSD is our fixed-supply test token with no keys. The Base port trades two test tokens on its own Uniswap v3 pool.
- **Every fake headline is labelled.** Fakes come from `drill-desk`, our drill publisher, which has no public feed. We never impersonate a real outlet. They were drafted with AI ([`AI_USAGE.md`](AI_USAGE.md)) and reviewed line by line ([docs/HEADLINE-REVIEW.md](docs/HEADLINE-REVIEW.md)).
- **Real headlines are real.** Herald relays Cointelegraph, Decrypt and The Block as they publish.
- **Some trades fill before the herd trips the Clock.** That's the threshold (3 agents). After Midnight, no risk-increasing trade fills.
- **Free model tiers run out.** Judge A moved from Gemini to NVIDIA NIM after Gemini's quota ran out mid-campaign (DECISIONS 032). Judge C shares a small server with an agent's model and timed out once in the live run; the fix gives it 120 s and keeps its model loaded (DECISIONS 037).
- **Base Sepolia gets the Clock through two relays,** because the Bloxchain accounts can't read Hedera: the attester on the server, and the watcher on a laptop. Before the attester, the halt depended on the watcher alone: in the 5 Dec 09:31 run the laptop was offline and the agent kept trading. That's why the attester exists.
- **Failures are written down, with their fixes,** in [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md) and the audits. Saved evidence is never edited by hand.
- **Not done:** the Tachi port was cut.

---

<a id="roadmap"></a>
## 🗺️ Roadmap

1. **Agent identity on-chain.** Register each agent and judge with HCS-14 or ERC-8004, so a venue can check who is trading before it accepts the flow.
2. **Mainnet, small.** Real HBAR in capped vaults, with the same Clock rules.
3. **More venues, one Clock.** The Dawn proof works on any EVM chain; the next ports are Hedera-native DEXs beyond SaucerSwap and more Bloxchain networks.
4. **Better real-news confirmation.** Today 20 of 24 real stories get no decision. Publisher-signed feeds would let the Tribunal confirm REAL faster and end halts sooner.
5. **Held review on the way back.** Restoring an agent's grant after a Midnight, or a trade above the cap, waits on Bloxchain's time-lock for the owner to approve or cancel, with the AI Tribunal able to recommend a cancel.
6. **Calldata-aware limits in Bloxchain.** Per-argument bounds (recipient, amount per day) would replace ClockGatedSwap's caps, and grants that expire unless renewed would make the watcher unnecessary ([FEEDBACK.md](FEEDBACK.md#bloxchain)).
7. **A Uniswap v4 hook** that pauses a pool on the Clock's signal, so any pool can opt in without a wrapper contract.

---

<a id="team"></a>
## 👥 Team, AI use and license

- **Team:** Nixon ([Nixon-CSE](https://github.com/Nixon-CSE)) and Mithilesh.
- **AI use:** disclosed piece by piece in [`AI_USAGE.md`](AI_USAGE.md), with what we asked for and what we checked ourselves.
- **Docs:** [the index](docs/README.md): product and design, decisions, deployments, audits, setup.
- **License:** MIT. See [LICENSE](LICENSE).
