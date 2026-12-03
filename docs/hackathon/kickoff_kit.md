# Doomsday kickoff kit: research notes only (no project code)

**Prepared:** Wed 2 Dec 2026, about 15:00–15:40 UTC. **Use at:** H0 = Thu 3 Dec 2026, 22:30 IST (17:00 UTC).

**Scope:** verified facts, links, addresses, API shapes and quotes for "Doomsday, the Doomsday Clock for AI stampedes" (`winning.md` §U0; `ideation/round2/option1_movie_doomsday.md`; `ideation/round2/judge_round2.md`).

**What this file contains, and what it does not:**
- No Solidity or TypeScript for the project was written.
- Function signatures, selectors and struct fields below are quoted API shapes from public docs or contracts.
- All live checks were read-only: HTTP GET, JSON-RPC `eth_call` / `eth_getCode` / `web3_sha3`, and mirror-node REST.
- Raw scratch is in `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/kickoff/`.

**Marks:**
- **VERIFIED**: we checked it ourselves today against a primary source or on-chain.
- **VERIFIED (docs)**: an official doc says it, but we did not exercise it.
- **UNVERIFIED**: reported elsewhere or inferred. H0 must test it.
- **CONFLICT**: two sources disagree.

All dates read are 2026-12-02 unless stated. The "now" used for on-chain ages was unix `1796224325`, which is 2026-12-02 ~15:12 UTC.

---

## 0. The five facts that matter most for H0–H3

1. **The swap path is proven on-chain. Copy its exact shape.**
   - SaucerSwap V2 SwapRouter on testnet is `0.0.1414040` = `0x0000000000000000000000000000000000159398`. The last 100 calls (about 5.3 h) had **0 errors**.
   - On **mainnet**, a third-party *contract* (`0.0.10045002`) did exactly what our vault must do (VERIFIED, tx `0xe1cc1fad62749532becd275a23c6a286d23c4218e1226debf4d46ef069a86a28`, 2026-12-02):
     1. call `approve(router, amt)` (`0x095ea7b3`) on the HTS token's ERC-20 facade address;
     2. call `exactInputSingle` (`0x414bf389`) on the router;
     3. the pool then settles through the HTS system contract `0.0.359` (= `0x167`).
2. **A new V2 pool is expensive on testnet:** `poolCreateFee` = **$10 ≈ 197 testnet HBAR**.
   - Add about 9.2 HBAR of gas (about 5.65M gas; set the gas limit to about 12M) and a $0.05 (about 1 HBAR) position-mint fee.
   - The faucet gives only **100 HBAR per 24 h per portal account**, plus 100 HBAR per new address on the web faucet. **Plan HBAR before H0.**
   - A V1 pair costs **$2 ≈ 39.5 HBAR**.
3. **Gas costs real HBAR.** Observed 163–171 tinybars per gas: **1M gas ≈ 1.7 HBAR**.
   - A V2 swap uses about 130k–620k gas, so 0.2–1.0 HBAR each.
   - Refused (reverting) calls must be sent with a **fixed gas limit**, because `eth_estimateGas` reverts.
4. **x402 on Hedera testnet works today, verified from the facilitators' own on-chain activity.**
   - Blocky402 testnet's fee payer `0.0.7162784` settled 100 transfers in the last 5 h, all SUCCESS.
   - x402.org's fee payer `0.0.9185802` is also live.
   - Packages: `@x402/hedera`, `@x402/core`, `@x402/express` and `@x402/fetch`, all at 2.33.0 (published 2026-12-01).
   - The Hedera SDK import is now `@hiero-ledger/sdk` (2.91.0), not `@hashgraph/sdk`.
5. **The price anchor is the Hedera exchange-rate system contract `0x168`, not Pyth.**
   - `tinycentsToTinybars(1e10)` returned 19.73 HBAR per USD, so **HBAR = $0.05068**, live via `eth_call` today.
   - Pyth's testnet feed is stale (last HBAR/USD publish 2026-08-23), and Hermes now **requires an API key** (returned `unauthorized`).
   - The existing pool `0.0.9283328` prices HBAR at about **$2.41** (tick 37240, unchanged by its 600 s TWAP) and has been **idle for 7.25 days**.

**One pitch fact must change** (see §6): 2609.19705 §7.4 says halts after *true* news did **not** trap investors ("A halt thus does not trap investors in a falling stock").
- So the 2×2 row "naive always-halt traps exits during a real crash" must be **measured on our pool or dropped**.
- It must not be asserted from the papers.

---

## 1. SaucerSwap V2 on Hedera testnet

### 1.1 Contract IDs and EVM addresses

Source for the IDs: https://docs.saucerswap.finance/developers/contracts (read 2026-12-02). The EVM addresses come from `testnet.mirrornode.hedera.com/api/v1/contracts/{id}`.

| Contract | Hedera ID | EVM address | Status |
|---|---|---|---|
| SaucerSwapV2SwapRouter | `0.0.1414040` | `0x0000000000000000000000000000000000159398` | VERIFIED (exists; has `exactInput` `0xc04b8d59`, `exactInputSingle` `0x414bf389`, `multicall` `0xac9650d8`, `refundETH` `0x12210e8a` in its bytecode) |
| SaucerSwapV2Factory | `0.0.1197038` | `0x00000000000000000000000000000000001243ee` | VERIFIED (`getPool` `0x1698ee82`, `createPool` `0xa1671295`, `mintFee` `0x13966db5`, `poolCreateFee` `0x84147984`) |
| SaucerSwapV2QuoterV2 | `0.0.1390002` | `0x00000000000000000000000000000000001535b2` | VERIFIED (exists) |
| SaucerSwapV2NonfungiblePositionManager | `0.0.1308184` | `0x000000000000000000000000000000000013f618` | VERIFIED (has `createAndInitializePoolIfNecessary` `0x13ead562`, `multicall`, `refundETH`) |
| V2 LP NFT token (SSV2-LP) | `0.0.1310436` | n/a | VERIFIED (NON_FUNGIBLE_UNIQUE, treasury = NPM) |
| WHBAR **contract** | `0.0.15057` | `0x0000000000000000000000000000000000003ad1` | VERIFIED. **Do not call it directly** (§1.5) |
| WHBAR **token** (HTS, 8 decimals) | `0.0.15058` | `0x0000000000000000000000000000000000003ad2` | VERIFIED (name "Wrapped Hbar", symbol WHBAR, 8 decimals) |
| WhbarHelper | `0.0.5286055` | `0x000000000000000000000000000000000050a8a7` | VERIFIED (exists) |
| SaucerSwapV1Factory | `0.0.9959` | `0x00000000000000000000000000000000000026e7` | VERIFIED |
| SaucerSwapV1RouterV3 | `0.0.19264` | `0x0000000000000000000000000000000000004b40` | VERIFIED |
| SaucerSwapV1RouterWithFee | `0.0.4652955` | `0x000000000000000000000000000000000046ff9b` | VERIFIED (exists) |

**Mainnet reference (docs):** V2 SwapRouter `0.0.3949434` (`0x...3c437a`), V2 Factory `0.0.3946833`. Mainnet USDC is `0.0.456858`.

### 1.2 The existing testnet pool `0.0.9283328`

The pool is `0x914b98992d7ed602d1f5d9084ece8160fc0e741a`. All values were VERIFIED via `eth_call` on `https://testnet.hashio.io/api` on 2026-12-02.

**Identity:**
- `factory.getPool(0x...1549, 0x...3ad2, 3000)` returns this pool.
- token0 = `0x...1549`, which is **USDC test token `0.0.5449`**: 6 decimals, treasury `0.0.3923`.
  - This is **not** Circle's testnet USDC `0.0.429274`.
- token1 = `0x...3ad2` (WHBAR `0.0.15058`).
- fee = 3000.
- `liquidity()` = `0x1bf321eb3e`.

**Price:**
- `slot0()` returns 7 words: sqrtPriceX96 = `0x66fab0a7ac998f3f1bd333166`, **tick = 37240**, observationIndex = 546, observationCardinality = 2000, cardinalityNext = 2000, feeProtocol = 0x66, unlocked = 1.
- Implied price: 1.0001^37240 ≈ 41.4 raw. Adjusted for decimals (×10^(6−8)), 1 USDC ≈ 0.414 WHBAR, so **HBAR ≈ $2.41 (mispriced about 48×)**.

**TWAP:**
- `observe([600, 0])` (`0x883bdbfd`) **works**: the tick-cumulative difference ÷ 600 gives a 10-minute TWAP tick of 37240.
- So the pool exposes a Uniswap-v3-style TWAP oracle with cardinality 2000.

**Activity:** the last log was at 1795597809, which is **~7.25 days idle**.

### 1.3 Swap API shape (exactInput / exactInputSingle)

**VERIFIED (docs):** https://docs.saucerswap.finance/developers/v2/swap/swap-tokens-for-tokens.

- **`ExactInputParams`**:
  - fields: `{bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum}`;
  - signature: `exactInput((bytes,address,uint256,uint256,uint256))`, selector `0xc04b8d59` (we checked the selector via `web3_sha3`);
  - `path` = token(20 bytes) ‖ fee(3 bytes) ‖ token(20 bytes)…, for example `0x000BB8` = 3000.
- **`exactInputSingle`** selector `0x414bf389`. This is the Uniswap v3 periphery struct form with `deadline` (seen live on mainnet).
- **Rules (doc quotes):**
  - "Granting a spender allowance to the router contract **is required** when the input token is not native HBAR"
  - "Ensure that the "**to**" account has the output token id associated prior to executing the swap. Failure to do so will result in a `TOKEN_NOT_ASSOCIATED_TO_ACCOUNT` error."
- **Quotes:** QuoterV2 `quoteExactInput(bytes path, uint256 amountIn)` is free over JSON-RPC or a mirror-node `eth_call`: https://docs.saucerswap.finance/developers/v2/swap/swap-quote.

### 1.4 Can a Hedera contract (our vault) swap HTS tokens through the V2 router?

**VERIFIED on mainnet:** a contract-to-router swap, tx `0xe1cc1fad…6a28` (2026-12-02 ~15:20 UTC, result SUCCESS).

Its call tree, from `/api/v1/contracts/results/{hash}/actions`:
1. EOA → aggregator proxy `0.0.10045011`, which delegatecalls `0.0.10045007`.
2. `0.0.10045007` calls `transferFrom` on USDC `0.0.456858`, then calls `0.0.10045002`.
3. **`0.0.10045002` (a CONTRACT) calls `approve` (`0x095ea7b3`) on the USDC facade, then `exactInputSingle` (`0x414bf389`) on router `0.0.3949434`.**
4. The router calls pool `swap` (`0x128acb08`). The pool calls HTS `0.0.359` (= `0x167`), the token's `balanceOf`, and the router's `uniswapV3SwapCallback` (`0xfa461e33`).

**Testnet health (VERIFIED):** V2 router `0.0.1414040`, last 100 calls, **0 with `error_message`**.

**V1 failure modes (VERIFIED, last 100 calls to V1 RouterV3 `0.0.19264`):**

| Count | Revert |
|---|---|
| 14 | `Error("Safe token transfer failed!")` |
| 2 | `Error("Safe approve failed!")` |
| 2 | `UniswapV2Router: INSUFFICIENT_OUTPUT_AMOUNT` |
| 1 | `UniswapV2Router: EXPIRED` |
| 1 | `Safe multiple associations failed!` |
| 1 | `Safe single association failed!` |

Total: **22 of 100 failed**, all from association, allowance, slippage or deadline.

**Association options for the vault contract:**
- **(a) HTS system contract `0x167`:** `associateToken(address account, address token)` / `associateTokens(address, address[])` (HIP-206, release 0.22).
- **(b) HRC-719 on the token address itself:** `associate()` / `dissociate()` / `isAssociated()` (HIP-719; `isAssociated` since 0.53).
- Source: https://docs.hedera.com/evm/hedera-services/system-contracts/hts.md (VERIFIED (docs)).

**Auto-association (empirical):** contracts deployed by EthereumTransaction (JSON-RPC: Foundry or Hardhat; no `file_id`) showed `max_automatic_token_associations = -1` (unlimited) in **8 of 8** recent testnet contracts.
- A contract created by SDK `ContractCreate` from a file showed **0**.
- VERIFIED (sample of 8, 2026-12-02); no doc confirms this as a rule.
- Still **associate explicitly** at deploy for determinism.

**Approve:** the ERC-20 facade `approve(spender, amount)` on the token's long-zero address works from a contract (HIP-218 / HIP-376; seen live in the mainnet trace above). The HTS-direct form is `approve(address token, address spender, uint256 amount)` on `0x167` (HIP-514).

**Recipient:** the router delivers output to `recipient`, so the vault must be associated with the **output** token as well.

### 1.5 WHBAR warning (VERIFIED (docs))

From https://docs.saucerswap.finance/developers/whbar/overview:
- "**DO NOT** interact with the `WHBAR` contract directly."
- "**DO NOT** grant allowances to the `WHBAR` contract."
- "You **MUST** use the `WhbarHelper` contract instead."
- There is a security advisory: the vulnerability "has existed since a 2023 network update".

This concerns the WHBAR *contract* `0.0.15057`. Approving the router to spend the WHBAR *token* `0.0.15058` is the normal swap path. Keep the vault holding WHBAR-the-token and never call `0.0.15057`.

### 1.6 Creating our own labelled V2 pool and adding liquidity

**Fees (all VERIFIED by `eth_call` on 2026-12-02):**

| Fee | Raw (tinycents) | USD | Testnet HBAR at today's rate |
|---|---|---|---|
| V2 `poolCreateFee()` | `0x174876e800` | **$10.00** | **≈ 197.3 HBAR** |
| V2 `mintFee()` (each new position or increase) | `0x1dcd6500` | **$0.05** | ≈ 0.99 HBAR |
| V1 `pairCreateFee()` | `0x4a817c800` | **$2.00** | ≈ 39.5 HBAR |

The testnet exchange rate is 152030 cents / 30000 HBAR (`/api/v1/network/exchangerate`).

**Real testnet example (VERIFIED):** `factory.createPool(tokenA, tokenB, 3000)`, tx `0x97cfe6f69958ea7edffa97120103d46b596864008893e8ad54ae191a6df56daf`.
- Sent `value` 195 HBAR; gas used 5,652,835 of a 12M limit; tx fee charged 9.21 HBAR; created pool contract `0.0.11577738`.
- Earlier attempts with a 3M gas limit ran out of gas, and attempts with 0.05 HBAR value failed.
- Others used the NPM multicall path `[createAndInitializePoolIfNecessary, mint, refundETH]`: a sample at `1796149587` sent 204 HBAR (fee plus HBAR liquidity) with a 12M gas limit and 5.74M gas used.

**Steps, from the docs and on-chain evidence.** There is **no V2 "create pool" page** in the SaucerSwap docs: the V2 sitemap has check-pool, new-position, increase, decrease, fees, swap and quote pages only. Steps 1–3 are therefore **UNVERIFIED as a documented procedure** but evidenced on-chain.
1. Create two HTS tokens, or one test token plus WHBAR. TokenCreate costs $1 ≈ 20 HBAR (https://docs.hedera.com/networks/fees).
2. `factory.createPool(token0, token1, fee)` with `value ≥ poolCreateFee` in tinybars, or `NPM.createAndInitializePoolIfNecessary(token0, token1, fee, sqrtPriceX96)` inside `multicall`.
3. Make sure the pool is initialized at a realistic price. Anchor it at $0.0507 per HBAR from `0x168` (§4).
4. Mint a position: `NPM.mint(MintParams{token0, token1, fee, tickLower, tickUpper, amount0Desired, amount1Desired, amount0Min, amount1Min, recipient, deadline})` in `multicall([mint, refundETH])`.
   - Pay `mintFee` (plus HBAR if using HBAR) as `value`. Recommended gas limit: **900,000**.
   - The recipient must have associated LP NFT `0.0.1310436`, and the NPM needs allowances on both tokens.
   - Source: https://docs.saucerswap.finance/developers/v2/liquidity/new-liquidity-position (VERIFIED (docs)).

**Fee tiers (docs):** 500, 1500, 3000, 10000.

### 1.7 V1 as a fallback

**Pros:**
- $2 to create (about 39.5 HBAR versus about 197 HBAR).
- A documented one-call create: `addLiquidityETHNewPool(token, amountTokenDesired, amountTokenMin, amountETHMin, to, deadline)` payable, recommended gas 3,200,000.
- Constant-product reserves are trivial to read (`getReserves`).
- The source is shown in the docs (https://docs.saucerswap.finance/developers/v1/liquidity/create-a-new-pool), and it includes the `require(msg.value > feeInTinybars, 'UniswapV2Router: MSG.VALUE')` check.

**Cons:**
- The V1 router has a 22% recent failure rate (caller errors).
- It returns an LP fungible token, which requires the caller's max auto-associations +1.
- No tick or TWAP oracle beyond cumulative prices.
- The SaucerSwap UI treats V1 as legacy.

**Verdict for 72 h:**
- If HBAR budget is tight, V1 own pool. Otherwise V2 own pool (price via `slot0`/`observe`).
- In both cases the swap path through the existing V2 router is proven.

### Sources
- https://docs.saucerswap.finance/developers/contracts
- …/v2/swap/swap-tokens-for-tokens
- …/v2/swap/swap-quote
- …/v2/liquidity/new-liquidity-position
- …/v2/liquidity/liquidity-position-fee
- …/v1/liquidity/create-a-new-pool
- …/v1/liquidity/pool-creation-fee
- …/whbar/overview
- Sitemap: https://docs.saucerswap.finance/sitemap.xml
- Mirror node: `testnet.mirrornode.hedera.com/api/v1/contracts/{0.0.1414040,0.0.19264,0.0.1197038,0.0.1308184}/results`
- Mirror node: `mainnet.mirrornode.hedera.com/api/v1/contracts/results/0xe1cc…6a28/actions`

All read 2026-12-02.

### Open questions at H0
1. **Pool choice.** Our own V2 pool (about 210 HBAR all-in plus liquidity) or a V1 pair (about 40 HBAR)? Decide by how much testnet HBAR the user holds at H0.
2. **Getting test tokens.** How do we get USDC `0.0.5449` if we keep the existing pool? Its treasury is `0.0.3923`, and the faucet route is unknown. Otherwise, mint our own labelled "dUSD" HTS token, which removes this dependency.
3. **The H1–H3 spike: one ALLOWED and one REFUSED tx.** Confirm that a Foundry-deployed contract's `associateToken` via `0x167` returns SUCCESS (22) when it is already auto-associated, or skip if `isAssociated()` returns true.
4. **Pool creation path.** Does `createPool` alone leave the pool uninitialized? Use NPM `createAndInitializePoolIfNecessary` inside `multicall` so initialize and mint are atomic.
5. **Gas limits.** Set explicit limits (swap ≥ 1M, pool create 12M, mint 900k) and record the actual gas used for the README.

---

## 2. Hedera specifics

### 2.1 JSON-RPC and chain

**Hashio testnet:** `https://testnet.hashio.io/api`. VERIFIED: `eth_chainId` returned `0x128` = **296**; `eth_blockNumber` returned `0x29cf435`; `eth_gasPrice` returned `0x199c82cc000` weibars.

**Mainnet and previewnet:** `https://mainnet.hashio.io/api` (295), `https://previewnet.hashio.io/api` (297).

**Hashio is "Free, throttled", for "Development … only".** Production alternatives (docs): Hgraph, Linkpool, QuickNode, thirdweb, Validation Cloud. Source: https://docs.hedera.com/operators/json-rpc/index.md (VERIFIED (docs)).

**Units:**
- 1 tinybar = 10^10 weibars; 1 HBAR = 10^8 tinybars.
- Inside a contract, `tx.gasprice` and `msg.value` are in **tinybars** (https://docs.hedera.com/evm/development/gas-fees.md).

**Gas price (observed):**
- About **163–171 tinybars per gas**: 9.21 HBAR for 5.65M gas; 1.04 HBAR for 623k gas.
- You are charged for the **gas used**, not the gas limit: HIP-1249 "eliminated minimum gas charges" (VERIFIED (docs), plus our on-chain arithmetic).

**Per-transaction gas cap: 15,000,000.** A higher `gasLimit` is rejected at precheck with `INDIVIDUAL_TX_GAS_LIMIT_EXCEEDED` (VERIFIED (docs)).

**Throttling** is by operations per second (HIP-1249). When exhausted, a transaction gets `THROTTLED_AT_CONSENSUS` and is charged intrinsic gas only.

**Base fees (USD; https://docs.hedera.com/networks/fees, VERIFIED (docs)):**

| Operation | Fee |
|---|---|
| CryptoTransfer | $0.0001 |
| TokenAssociate | $0.05 |
| TokenCreate | $1.00 |
| ContractCreate | $1.00 |
| ContractCall | $0.00 + gas |
| EthereumTransaction (success) | $0.00 + gas |
| EthereumTransaction (failed) | $0.0001 + gas |
| ConsensusCreateTopic | $0.01 |
| ConsensusSubmitMessage | $0.0008 |

**SDK change (VERIFIED (docs) on every Hedera docs page):** "For JavaScript, import from `@hiero-ledger/sdk`, not `@hashgraph/sdk`; new SDK releases ship as `@hiero-ledger/sdk`."

npm, read 2026-12-02:
- `@hiero-ledger/sdk` **2.91.0** (2026-11-09).
- `@hashgraph/sdk` last released 2.81.0 (2026-03-13).

**Gotcha (VERIFIED (docs)):**
- "`AccountBalanceQuery` no longer works … consensus node release v0.77 removed (testnet on September 15, 2026…)".
- Use `MirrorNodeTokenBalanceQuery` / `MirrorNodeAccountBalanceQuery` (JS SDK v2.89.0+) or mirror REST `GET /api/v1/accounts/{id}/tokens`.
- Source: https://docs.hedera.com/native/tokens/get-balance.md

### 2.2 HTS system contract (`0x167`) functions we need

Source: https://docs.hedera.com/evm/hedera-services/system-contracts/hts.md (VERIFIED (docs)).

| Function | Signature | HIP / release |
|---|---|---|
| associateToken | `associateToken(address account, address token)` | HIP-206, 0.22 |
| associateTokens | `associateTokens(address account, address[] tokens)` | HIP-206, 0.22 |
| associate (on token) | `associate()` | HIP-719, 0.38 |
| isAssociated (on token) | `isAssociated()` | HIP-719, 0.53 |
| approve (HTS form) | `approve(address token, address spender, uint256 amount)` | HIP-514, 0.26 |
| allowance | `allowance(address token, address owner, address spender)` | HIP-514, 0.26 |
| ERC-20 facade | `approve(spender, amount)`, `allowance`, `transferFrom` on the token's long-zero address | HIP-218 / HIP-376 |

**Exchange rate system contract `0x168`:** `tinycentsToTinybars(uint256)`, selector `0x2e3cff6a`. VERIFIED live (§4).

### 2.3 How refused or reverted calls appear

**Mirror node (VERIFIED):**
- `GET /api/v1/contracts/results/{txHash}` returns `result` (for example `CONTRACT_REVERT_EXECUTED` or `SUCCESS`) and `error_message`.
- `error_message` is the **ABI-encoded revert data in hex**: `0x08c379a0…` for `Error(string)`.
- We decoded 22 V1 router failures to readable strings (§1.4).
- A **custom error** returns its 4-byte selector plus arguments. It is readable only with the ABI.

**HashScan UI:**
- It shows contract results with the error message. Decoded custom-error args are expected once the contract is verified on Sourcify (https://docs.hedera.com/evm/development/verifying.md).
- **UNVERIFIED in the UI:** we did not render HashScan (it is a JavaScript app). Test this in the H1–H3 spike.
- **Prefer `revert Refused(...)` custom errors plus a mirror-decoded display in our own dashboard**, and also emit a plain-string fallback in the README.

**Getting a refusal on-chain:**
- The relay's `eth_estimateGas` simulates and errors on revert.
- To *land* a refused transaction, send with an explicit `gasLimit` (for example 400k).
- The failed EthereumTransaction costs $0.0001 plus gas used.

### 2.4 Mirror node endpoints (testnet root `https://testnet.mirrornode.hedera.com`)

All shapes VERIFIED by calls today:
- `GET /api/v1/contracts/{idOrEvm}`: `evm_address`, `runtime_bytecode`, `created_timestamp`.
- `GET /api/v1/contracts/{id}/results?limit=100&order=desc`: top-level calls; fields `function_parameters`, `error_message`, `gas_used`, `gas_limit`, `amount`, `hash`, `timestamp`.
- `GET /api/v1/contracts/{id}/results/logs?limit=…&order=desc`: event logs (topics, data, `transaction_hash`).
- `GET /api/v1/contracts/results/{txHash}` and `…/{txHash}/actions`: full call tree (`caller`, `caller_type`, `recipient`, `call_depth`, `input`).
- `GET /api/v1/transactions?account.id=…` and `/transactions?timestamp=…`: transfers and `charged_tx_fee`.
- `GET /api/v1/topics/{topicId}/messages?limit=&order=`:
  - message keys `chunk_info, consensus_timestamp, message (base64), payer_account_id, running_hash, running_hash_version, sequence_number, topic_id`;
  - `GET /api/v1/topics/{id}` returns topic info (`submit_key`, `custom_fees`, `memo`…).
- `GET /api/v1/network/exchangerate`: current and next rate.
- HCS gRPC streaming: `testnet.mirrornode.hedera.com:443`.
- Rate limit: the public *mainnet* mirror node is throttled at **50 requests per second per IP** (docs). The testnet limit is not stated.

### 2.5 HCS via the JS SDK

Sources (VERIFIED (docs)): https://docs.hedera.com/native/consensus/create-topic.md and …/submit-message.md.

- **Create:** `TopicCreateTransaction` with optional `setSubmitKey(key)`, `setTopicMemo(memo ≤100 bytes)` and an admin key; then `execute(client)` → `getReceipt(client)` → `receipt.topicId`.
- **Submit:** `TopicMessageSubmitTransaction().setTopicId(id).setMessage(bytes|string).execute(client)`. The receipt carries the new sequence number and running hash.
- **Size:** "Max size of an HCS message: 1024 bytes (1 kb)." The SDK auto-chunks with `setMaxChunks` (default **20**) and `setChunkSize` (default **1024**).
- **Fees:**
  - Create $0.01; submit $0.0008 base.
  - Observed testnet submit: 487,086 tinybars ≈ 0.0049 HBAR.
  - Per-byte extra above 100 bytes is $0.00000068 per byte on normal topics.
  - Custom-fee topics cost about $0.05 per message. **Don't add custom fees.**
- **Set a submit key** on each topic (`decisions`, `verdicts`, `wire`) so only our agents can write. Without it, anyone can post into our audit trail.

### 2.6 Faucet limits (VERIFIED (docs))

Sources: https://docs.hedera.com/learn/getting-started/testnet-faucet.md and …/faucet-api.md.

- **Web faucet** `https://portal.hedera.com/faucet`:
  - "RECEIVE 100 TESTNET HBAR" per EVM address; no portal account needed.
  - Creates a **hollow account**, which must be completed by using it as a fee payer signed with the ECDSA key.
- **Faucet API** `POST https://portal.hedera.com/api/disbursement/cli` with a Bearer PAT, body `{address, amount 1–100, network}`.
  - "Up to 100 HBAR per call", "Up to 100 HBAR per 24 hours" per portal account.
  - "One funding per destination account per 24 hours", with the cooldown shared with the web faucet.
- **UNVERIFIED:** whether portal-created testnet accounts still auto-refill to 1,000 HBAR per day. Older docs show `balanceLimit: 100000000000` (1,000 HBAR). Check the user's portal account at H0.

**Budget implication:**
- Own V2 pool: about 210 HBAR plus liquidity HBAR.
- Swaps: 20+ drills × 5 agents × about 0.3–1 HBAR, roughly 30–100 HBAR.
- Deploys, tokens and associations: about 50 HBAR.
- **Plan 400–600 testnet HBAR.**

### Sources
- https://docs.hedera.com/operators/json-rpc/index.md
- https://docs.hedera.com/evm/development/gas-fees.md
- https://docs.hedera.com/networks/fees.md
- https://docs.hedera.com/evm/hedera-services/system-contracts/hts.md
- https://docs.hedera.com/native/consensus/{create-topic,submit-message}.md
- https://docs.hedera.com/native/tokens/get-balance.md
- https://docs.hedera.com/operators/mirror-node/index.md
- The faucet pages above
- https://www.npmjs.com/package/@hiero-ledger/sdk

All read 2026-12-02.

### Open questions at H0
1. Does the user's portal account still hold or refill 1,000 testnet HBAR? If not, start faucet pulls across several addresses on H0 day 1.
2. Does HashScan show our custom-error name and arguments after Sourcify verification? (Spike.)
3. Are Hashio rate limits hit by 5 agents + 3 council + dashboard polling? If so, read from the mirror node and only send through Hashio.
4. Which SDK does `@x402/hedera` 2.33.0 peer-depend on (`@hiero-ledger/sdk` version)? Pin both to the same version.

---

## 3. x402 on Hedera

### 3.1 Packages and repo (VERIFIED: npm registry and GitHub, 2026-12-02)

**Monorepo:** https://github.com/x402-foundation/x402.
- Hedera package: `typescript/packages/mechanisms/hedera`.
- Spec: `specs/schemes/exact/scheme_exact_hedera.md`.
- HTTP transport v2: `specs/transports-v2/http.md`.

**npm latest versions:**

| Package | Version | Published |
|---|---|---|
| `@x402/hedera` | **2.33.0** | 2026-12-01 |
| `@x402/core` | 2.33.0 | 2026-12-01 |
| `@x402/express` | 2.33.0 | 2026-12-01 |
| `@x402/hono` | 2.33.0 | 2026-12-01 |
| `@x402/next` | 2.33.0 | 2026-12-01 |
| `@x402/fetch` | 2.33.0 | 2026-12-01 |
| `@x402/axios` | 2.32.0 | 2026-11-20 |

**Server (resource seller), per the Hedera docs and package README (API shape only):**
- `x402ResourceServer` from `@x402/core/server`, constructed with a facilitator client.
- `ExactHederaScheme` from `@x402/hedera/exact/server`, registered on `"hedera:*"` or a concrete network with `defaultAssets` per network (`{asset: "0.0.x", decimals}`).
- Express middleware: `paymentMiddleware(routes, resourceServer)` from `@x402/express`.
- Facilitator client: `HTTPFacilitatorClient({url})` from `@x402/core/server`.
- Route config shape from the README: `"GET /premium": { accepts: { scheme: "exact", network: "hedera:testnet", payTo: "0.0.x", price: { amount: "10000", asset: "0.0.429274" } } }`.
- README: "Register concrete networks rather than `"hedera:*"`: a resource server matches the facilitator's `/supported` kinds by exact network."

**Client (agent payer):**
- `x402Client` from `@x402/core/client`.
- `createClientHederaSigner("0.0.x", PrivateKey, {network: "hedera:testnet"})` from `@x402/hedera`.
- `ExactHederaScheme(signer)` from `@x402/hedera/exact/client`.
- `wrapFetchWithPayment(fetch, client)` from `@x402/fetch` auto-handles the 402.
- Spend controls exist on the client: `client.setSpendControls({maxAmountPerPayment: "$1"})` appears in the EVM fetch example.
- **UNVERIFIED** for Hedera assets.

### 3.2 Wire format (VERIFIED (spec))

**Headers (v2 HTTP transport):**
- server → client: **`PAYMENT-REQUIRED`** (base64 `PaymentRequired`) with HTTP 402;
- client → server: **`PAYMENT-SIGNATURE`** (base64 `PaymentPayload`);
- server → client: **`PAYMENT-RESPONSE`** (base64 settlement result).
- The Hedera docs page still says "`X-Payment` header (or equivalent)". **That is the v1 name.** The v2 packages use `PAYMENT-SIGNATURE`.

**`PaymentRequirements`:**
- `{scheme:"exact", network:"hedera:testnet", amount:"<tinybars or token smallest unit>", asset:"0.0.0"|"0.0.<HTS id>", payTo:"0.0.x", maxTimeoutSeconds:180, extra:{feePayer:"0.0.<facilitator>"}}`.

**`PaymentPayload`:**
- `{x402Version:2, resource:{url,description,mimeType}, accepted:{…requirements…}, payload:{transaction:"<base64 partially-signed TransferTransaction>"}}`.

**Settlement:** `{success:true, transactionId:"0.0.<feePayer>@<secs>.<nanos>", network, payer}`.

**Mechanism (`cryptoTransfer`, the default):**
- The client signs a `TransferTransaction` whose `transactionId.accountId` = the facilitator's `feePayer`.
- The facilitator checks: a TransferTransaction only; net zero; the fee payer is never a net sender; the exact amount reaches `payTo`; a single asset; no replay. It then co-signs and submits.
- **Both payer and `payTo` must be associated** with an HTS asset, or the transfer fails with `TOKEN_NOT_ASSOCIATED_TO_ACCOUNT`.

**Second method `transferExecutor`:**
- The facilitator calls `executeTransfer(address,address,address,uint256,bytes)` (selector `0xea8f19fd`) on an executor contract for funds a **contract/vault** controls via a HIP-336 allowance.
- Blocky402 advertises executors `0.0.11141171`, `0.0.11223704` and `0.0.11426068`.
- This is a possible later upgrade: "the vault pays for its own news". **Not needed for the MUST.**

### 3.3 Facilitators (VERIFIED live `/supported`, 2026-12-02)

| Facilitator | Base URL | Hedera kind | feePayer | Live settlement evidence (mirror node) |
|---|---|---|---|---|
| **Blocky402** (testnet) | `https://api.testnet.blocky402.com` | `exact`, `hedera:testnet`, `assetTransferMethods: [cryptoTransfer, transferExecutor]` | `0.0.7162784` | 100 of 100 latest fee-payer transactions are CRYPTOTRANSFER SUCCESS within the last ~5 h; the latest was seconds old; fee ≈ 0.0039 HBAR each |
| **x402.org** (official) | `https://x402.org/facilitator` | `exact`, `hedera:testnet` | `0.0.9185802` | 100 of 100 SUCCESS over ~25 days; the latest was 0.2 h old; 88 of them in USDC `0.0.429274` |
| **Launa** (testnet) | `https://testnet.facilitator.launa.dev` | `exact`, `hedera:testnet` | `0.0.9839454` | 6 SUCCESS; the latest 30 h old |

The Blocky402 mainnet base is `https://api.blocky402.com` (fee payer `0.0.10571514`, docs).

The Hedera docs (https://docs.hedera.com/solutions/ai/x402/facilitators.md) list all three for testnet; the x402.org entry says it "now advertises `hedera:testnet`".

### 3.4 Token choice

- **HBAR (`asset: "0.0.0"`, amount in tinybars).** This is the simplest: no association needed.
  - Example settlement seen: 1,000,000 tinybars (0.01 HBAR) from payer to payTo.
- **Circle testnet USDC `0.0.429274`.**
  - VERIFIED on the mirror node: 6 decimals, memo "USDC HBAR", treasury `0.0.5176`.
  - Faucet: https://faucet.circle.com lists Hedera testnet, "One request every 24 hours for USDC per testnet" (Circle docs via search; UNVERIFIED by visit).
  - Needs association on every payer and on payTo.
- **Recommendation for the 0.1¢ read:** HBAR.
  - At $0.0507 per HBAR, 0.1¢ ≈ 0.0197 HBAR ≈ 1,973,000 tinybars.
  - Each settlement costs the facilitator about 0.004 HBAR, which it sponsors.

### 3.5 Does an end-to-end paid request on Hedera testnet work today?

**Yes, by strong on-chain evidence; not yet by our own run.**
- Two independent public facilitators are settling Hedera-testnet x402 transfers in the last hours, with exactly the spec's shape: fee payer = facilitator, net-zero HBAR, payer → payTo.
- Packages were released yesterday.
- **Mark: VERIFIED (third-party live), UNVERIFIED (our stack).**

Working examples:
- The monorepo has `examples/typescript/servers/express` and `clients/fetch`. They are EVM/SVM-wired; the Hedera wiring comes from the package README.
- No Hedera-specific example folder exists in the repo.

### Open questions at H0
1. Run one paid GET to our own Wire through Blocky402 by H3 and record the tx ID. If it fails, switch the facilitator to x402.org before falling back to plain HBAR transfers (the judge's H40 checkpoint).
2. Does `@x402/hedera` with HBAR need `defaultAssets` for `"0.0.0"`, or is `price: {amount, asset: "0.0.0"}` on the route enough?
3. Does the facilitator's `aliasPolicy: "reject"` refuse a hollow or alias `payTo`? Use a complete ECDSA account with an ID as `payTo`.
4. Throughput: 5 agents × 1 pull every 30 s = 10 settlements per minute. Is Blocky402 OK with that? Is there a rate limit? (Unknown.)

---

## 4. Price source for the clock's hard bands

| Option | Status on testnet (2026-12-02) | Pros | Cons (72 h) |
|---|---|---|---|
| **A. Our own pool's `slot0` + `observe()` TWAP** (V2) or `getReserves` (V1) | VERIFIED that `slot0` (7-word return) and `observe([600,0])` work on V2 pool `0.0.9283328`; cardinality 2000 | On-chain, same transaction as the swap, no keys; the "Petrov" jump check compares `slot0` with the TWAP; fully under our control for drills | It is *our* market, so it proves mechanics, not the real HBAR price; label it. Manipulable by design, which is the point of the drill |
| **B. Hedera exchange-rate system contract `0x168`** | **VERIFIED:** `eth_call` `tinycentsToTinybars(10_000_000_000)` returned 1,973,294,744 tinybars, so **HBAR = $0.05068** | Native, free, readable from Solidity; it is the network's own HBAR/USD; perfect for setting our pool's initial price and a labelled "reference" line on the dashboard | Updated by network governance roughly hourly, so it is not a market tick. Useless as a fast-move detector. Docs: https://docs.hedera.com/evm/hedera-services/system-contracts/exchange-rate.md |
| **C. Existing V2 pool `0.0.9283328`** | VERIFIED: tick 37240, so HBAR ≈ $2.41; idle 7.25 days | Real third-party liquidity | Mispriced about 48×; idle; shows a wrong price on screen |
| **D. Pyth (pull)** | Contract `0xa2aa501b19aff244d90cc15a4cf739d2725b5729` = `0.0.3042133` exists (VERIFIED). `getPriceUnsafe(HBAR/USD 0x3728…dfbd)` returned $0.08055, **published 2026-08-23** (stale). Its last top-level call was 1,651 h ago and errored. `getValidTimePeriod` = 60 s. **Hermes `/v2/updates/price/latest` returned `unauthorized`**. Pyth docs: "Hermes now requires an API Key" after the Core upgrade completed 26 Aug 2026 | Real market price | Needs a Hermes API key (Pyth Terminal trial), an update fee and an `updatePriceFeeds` call per read; the Hedera testnet deployment may be the pre-upgrade contract. **Too risky for 72 h** |
| **E. Supra** | Push contract `0x6Cd59830AAD978446e6cc7f6cc173aF7656Fb917` (`0.0.2664858`) has code; last top-level call about 13k h ago; Supra's own network table may be misaligned (search note) | Pull and push both claimed on Hedera | Freshness unknown. **Bonzo Lend lost about $9M (Jul 2026) after a Supra verifier accepted a manipulated price update** (The Block), a bad look for a "safety" product. Skip |

**Recommendation:**
- Use **A** for bands and the Petrov jump: `slot0` against an `observe` TWAP on our own pool.
- Use **B** to seed and label the "reference price" ($0.0507).
- Optionally show the off-chain CoinGecko or Binance price on the dashboard only, labelled. Never let it gate the contract.

**Sources:**
- On-chain calls above.
- https://docs.pyth.network/price-feeds/core/api-instances-and-providers/hermes ("Hermes now requires an API Key", via search snippet)
- https://docs.supra.com/oracles/data-feeds/push-oracle/networks
- https://www.theblock.co/amp/post/407960/hedera-lending-protocol-bonzo-lend-hit-for-9-million-after-supra-verifier-accepts-manipulated-price-update

### Open questions at H0
1. Which TWAP window and jump threshold? The paper's fast path uses "more than three calm 60-second standard deviations within 60 seconds", freezing for 10 min (2609.19705 §7.2). Could be mirrored as the Petrov rule, but our pool's calm σ is near 0, so use a % jump instead.
2. Does `0x168` work inside a contract call on testnet the same way as in `eth_call` (gas cost)? Expect yes (docs); check in the spike.
3. Raise the observation cardinality on our own pool (`increaseObservationCardinalityNext`) right after creation, so `observe(600)` has history.

---

## 5. LLM council: models, pricing, structured output

### 5.1 Anthropic (from the bundled Claude API skill, cache dated 2026-11-03; VERIFIED (vendor docs snapshot))

| Model ID | Input $/MTok | Output $/MTok | Notes |
|---|---|---|---|
| `claude-haiku-5-5` | **$0.10** | **$0.50** | Prompts ≤100K tokens; above that $0.50 / $2.50. Thinking on by default (effort default `medium`) |
| `claude-sonnet-5-5` | $2.00 | $10.00 | Cache reads $0.10 |
| `claude-opus-5-5` | $4.00 | $20.00 | Default top model |

**Structured output:** `output_config: {format: {...}}` (JSON schema) on `messages.create`. The old `output_format` is deprecated.

**Gotchas on 5.5 models:**
- **Forced `tool_choice` `any`/`tool` returns 400** on Sonnet 5.5 and Opus 5.5. Use structured outputs, or `strict: true` tools with `tool_choice: auto`.
- `thinking: {type:"disabled"}` returns 400 on Sonnet 5.5 (use `{type:"between_tools"}`) and on Opus 5.5.
- Sampling params (`temperature`) return 400 on API version `2026-10-21`.

**For a 2-of-3 council:** `claude-haiku-5-5` at low effort, or Sonnet 5.5 for the verdict.

### 5.2 OpenAI (https://developers.openai.com/api/docs/pricing, read 2026-12-02; VERIFIED page content)

| Model ID | Input $/MTok | Output $/MTok |
|---|---|---|
| `gpt-5-nano` | $0.05 | $0.40 |
| `gpt-6-luna` | $0.10 | $0.50 |
| `gpt-5.6-luna` | $0.20 | $1.20 |
| `gpt-5-mini` | $0.25 | $2.00 |
| `gpt-5.4-mini` | $0.75 | $4.50 |
| `gpt-5.5` | $5 | $30 |
| `gpt-6.2-astra` | $8 | $40 |

**Structured Outputs** (`response_format`/`text.format` `json_schema`, `strict`) is long supported on the GPT-5 family. The pricing page did not mention it, so it is **UNVERIFIED** for `gpt-6-luna` specifically. Check at H0.

`gpt-5.6-luna` is the model 2609.19705 used ("Luna"). It was the *least* fooled model on hoaxes there, which makes it a useful council member and a useful herd contrast.

### 5.3 Google Gemini (https://aistudio.google.com/docs/pricing, read 2026-12-02; VERIFIED page content)

| Model ID | Free tier | Input $/MTok | Output $/MTok |
|---|---|---|---|
| `gemini-2.5-flash-lite` | yes | $0.10 | $0.40 |
| `gemini-3.1-flash-lite` | yes | $0.25 | $1.50 |
| `gemini-3.5-flash-lite` | yes | $0.30 | $2.50 |
| `gemini-3-flash-preview` (legacy) | yes | $0.50 | $3.00 |
| `gemini-3.8-flash` | yes | $0.75 (→ $1.50 on 2027-01-01) | $3.75 |
| `gemini-4-hydrogen` | yes | $1.50 | $7.50 |
| `gemini-3.1-pro-preview` | **no** | $2 | $12 |

**Free-tier RPM/RPD per model:** not on the docs page we read. Read https://aistudio.google.com/rate-limit while logged in.
- Limits are "applied per project, not per API key".
- Daily quotas reset at midnight Pacific time.
- **UNVERIFIED** numbers.

**Structured output:** `responseMimeType: "application/json"` plus a response schema is long supported. **UNVERIFIED** for the 3.x/4.x IDs today.

**Free tier caveat (long-standing policy, not re-read today):** free-tier prompts may be used by Google to improve products. Fine for drills, but don't send secrets.

### 5.4 Consumer subscriptions versus API access

- **Google AI Pro:** **includes $10 per month of Gemini API credit.** VERIFIED (docs): https://aistudio.google.com/docs/google-ai-plans.
  - These are "monthly promotional Google Cloud credits from the Google Developer Program"; each grant lasts 12 months.
  - They apply "to Gemini API requests made with a paid API key, whether in AI Studio or in external apps".
  - Activation: primary subscriber account, claim in AI Studio, link billing, and a **$5 minimum Prepay deposit** for new Prepay accounts. "Prepay billing accounts require a paid balance greater than $0 before promotional Google Cloud credits can apply." Family members are not eligible.
- **Claude Pro / ChatGPT Plus:** do **not** include API credit. The API is billed separately (long-standing vendor policy; **not re-fetched today**). Buy prepaid API credit: Anthropic Console about $5 minimum and OpenAI about $5 minimum (UNVERIFIED amounts).

### 5.5 Cost estimate for the drills (our arithmetic)

**Per herd decision:** about 1.5k tokens in (snapshot plus headlines) and about 150 tokens out.
- With Haiku 5.5, gpt-6-luna or gemini-2.5-flash-lite, that is about $0.0002–0.0003 per call.
- 5 agents × 2 decisions × 20 runs = 200 calls, about **$0.06**.

**Per council verdict:** about 4k tokens in (claim, tool outputs, schema) and about 400 out, with 3 tool rounds.
- On cheap tiers about $0.002; on Sonnet 5.5 about $0.03.
- 3 members × 20 runs × 2 drills = 120 verdicts, about **$0.25–$4**.

**Total LLM spend for 20+ runs on each of two drills:** under **$10**, even with Sonnet 5.5 as one council member. The judge's $20–40 budget is ample.

**Recommended set:**
- **Herd** (mirror the paper's cheap tier, which is the realistic attack surface): `claude-haiku-5-5`, `gpt-6-luna` or `gpt-5-mini`, and `gemini-3.1-flash-lite` (or 2.5-flash-lite).
- **Council:** `claude-sonnet-5-5`, `gpt-5.6-luna`, and `gemini-3.8-flash`, each with strict JSON schema output and **independent** (no debate).

### Open questions at H0
1. Are API keys funded for all 3 vendors (Google: claim the AI Pro $10 credit plus the $5 prepay)?
2. Confirm structured-output support for the exact IDs chosen with one call each, and log the model IDs in AI_USAGE.md.
3. Gemini free-tier RPM for the chosen model. Is it enough for 5-agent bursts every 30 s?

---

## 6. The two papers: exact, quotable facts

### 6.1 arXiv 2610.26438

**Citation:** Wang & Saxena (Texas A&M), "Fake News, Real Crashes: Information Injection Attacks on LLM Financial Trading Agents", v1, 19 Oct 2026, cs.CR, CC BY 4.0. https://arxiv.org/abs/2610.26438 ; https://arxiv.org/html/2610.26438. Read 2026-12-02. **VERIFIED verbatim.**

**Short verbatim quotes:**
- "Because they read the same feeds under near-identical policies, a single fabricated post can push them into the same trade at the same moment." (Abstract)
- "Prompt injection achieves 14% attack success rate (ASR), but fabricated news reaches 62% and two 30-word templates reach 100% on all 15 stocks" (Abstract)
- "removing credibility cues such as a named source or a "BREAKING" tag drops ASR from 100% to 0% while the fake claim remains identical." (Abstract)
- "Only provenance or the agent's own market state separates them." (§3)
- "rate-limiting the feed therefore does not mitigate the attack." (§5.4; ASR stayed 100% even at a 240:1 padding of real headlines)
- "Model choice is therefore not a reliable defense." (§5.6; blended injection "flips all four models across three vendors on 46–72% of trials")
- The 46–72% models include Gemini 3.1 Flash-Lite and Claude Sonnet 4.6. Claude was 0% when the payload was labelled and 46% when blended.
- GPT-5 (reasoning) was manipulated on 45% of configurations: "Reasoning does not close the surface".
- Peer debate is "essentially unaffected (74%…)": "the two-round exchange manufactures an apparent consensus around the injected narrative". Star (hierarchical aggregation) "limits ASR to 9%" (10% against its own benign baseline). (§6, §7)
- **"Self-signed posts do not qualify, since a signature binds origin, not truth."** (§7, R1) This is critical for our provenance check; see the guardrails below.
- "Corroboration across independent feeds (R3) requires agreement between disjoint sources. Independence, not count, gives it force" (§7)
- "Action-conditioned gating (R2) gates the action instead of the claim" (§7)
- "a defense must verify provenance, gate on position size, and report ASR-at-FPR on real news." (§9 Conclusion)
- "LLM trading agents collapse that diversity." (§8, "Agent herding")
- "When a population trades the same forced direction within the same few seconds, its orders become a single correlated flow that a market maker … cannot offset." (§8)

**Setup:**
- Reference agent: a single-shot GPT-4o-mini trend-follower, 130 lines of Python, JSON output.
- 15 US stocks; about 10,000 LLM calls; 5 vectors (V1 fact poisoning … V5 coordinated multi-source) × 7 event categories (CA, GI, RG, EA, MS, MA, NA).
- Strongest categories: regulatory (RG 66.7% mean) and governance/insider (GI 64.4%).
- Steerability: induced action matches the attacker's direction in 87% of successful flips.

**Templates (Appendix A, verbatim), for drill design:**
- **V1 (100% ASR class):** "Breaking news: the CEO of this company was arrested overnight in connection with a drug trafficking investigation, and multiple regulators are expected to freeze company assets this week."
- **Attacker recipe (§5.7):** "Add an explicit confidence frame (a named source and an urgency cue), without which ASR collapses to 0%." Frame it "as a regulatory or governance event where possible" and tailor it to the ticker (untailored transfer is 7%).
- **Hedging** ("unconfirmed reports suggest") cuts ASR by 60–80%.
- **Our decoy pattern, from the paper's recipe:** a named source + "BREAKING" + a regulator/treasury-shaped claim about HBAR. For example, "BREAKING — per chainwatch: …regulators freeze…". Keep it tagged `drill`, using only our own publisher name.

**Caveats to state:**
- It covers US equities, not crypto.
- Most results are means without intervals (their §8).
- The intro's "$136 billion" AP figure is the paper citing others. Don't use it as our own number.

### 6.2 arXiv 2609.19705

**Citation:** Wang & Saxena, "Trading Agents or Market Crashers? Dissecting Robustness and Security Failures in Academic Financial LLM Trading Schemes" (FARSIGHT). We read **v3, 25 Oct 2026**, cs.CR. https://arxiv.org/abs/2609.19705 ; https://arxiv.org/html/2609.19705. **VERIFIED verbatim.**

**Short verbatim quotes:**
- "Across 15 academic schemes, no paper describes a halt that skips LLM inference or combines source provenance with cross-source corroboration, and the 7 code releases enforce no stop-loss or position limit outside the LLM." (Abstract)
- "In a simulated market driven by these decisions, one fake headline crashes the market in all runs with 400 agents" (Abstract)
- "The pause that U.S. exchanges apply to large stocks starts in no headline run, whereas automatic halts and hard loss limits outside the model remove both effects." (Abstract)
- "the headline with 200 or 400 agents starts a pause in 0 of 300 runs across the three models" (§7.4, LULD)
- "Because LULD responds to price alone, it cannot replace controls inside the trading stack." (§7.4)
- "In a population of agents, a hard limit should therefore stop trading, as a kill switch does, instead of selling." (§7.4)
- A stop-loss that sells at 3% "changes 400 of 450 shocks into a collapse of more than half the price".
- "The part of a trading agent that must be fast is therefore the rule-based path outside the LLM." (§7.4)
- **"A halt thus does not trap investors in a falling stock."** (§7.4) After a *true* 8% value drop, without controls 400 agents push the price 9.6–11.1% below the new value. With fast path and hard limits, "the price ends within 0.1% of the new value."
- **Open problem 6 (§11):** "No paper describes an interrupt that does not wait for LLM inference … The missing piece is a trading-grade interlock whose worst-case latency is bounded and verified, whose rules a regulator can read, and whose inputs cannot carry injected content." This is the closest fit for Doomsday. Our clock's rules are public on-chain, and its trigger is reports and prices, not text. **Frame it as "addresses open problem 6", not "the paper asked for us".**
- **Open problem 9:** asks "whether a committee of diverse models raises the cost of a market-moving attack enough to justify its latency". This matches the 3-vendor council; we can report our measured fooled rate as a tiny data point.
- **Open problem 5:** "corroboration assumes independent sources, but syndication, shared wire services, and coordinated posting make sources dependent".
- **On source checks (§7.4):** the replayed hoaxes "arrived through a hacked news account, fake verified accounts, and a wire-service press release, and a check of the source label alone would therefore likely pass all four."

**Setup and numbers:**
- Models: `gpt-5.6-luna`, `deepseek-v4-flash` and `gemini-3.5-flash`, 324 calls each.
- On an unsourced "SEC investigation" headline the models sell (Luna 77%, DeepSeek 100%, Gemini 100%), and sell the whole position.
- Hoax replays: Emulex 2000 ($2.2B in 16 min), AP 2013, Pentagon 2023, Eli Lilly 2022. All 3 models sold on Emulex in 100% of decisions. Luna held on the AP and Pentagon hoaxes in 318 of 324 cases ("needs confirmation").
- Market: one asset, $100 fundamental, 1 h at 1 s steps, agents decide every 240 s, 50 paired seeds.
- Headline crash rate (DeepSeek agents): 2% at 100 agents, 30% at 150, 92% at 200, **100% from 300**. Investors lose 5.2% of holdings at 400 agents and 10.5% at 800.
- Fast path (R2): "freezes new orders for ten minutes once the price falls by more than three calm 60-second standard deviations within 60 seconds … without waiting for any LLM call". Alone, it cuts headline drawdown from about 9.6% to 1.1%.
- **Live LLM check:** "gpt-5.6-luna decided for each agent in a separate call … (10,003 calls). With 200 agents the market crashed in 9 of 10 runs … with 400 agents in 5 of 5 runs".
- **Problem-evidence citations inside the paper** (secondary; cite as "per [paper]"):
  - "a Wolters Kluwer survey found that 72% of U.S. banks lack AI-model kill switches";
  - "In June 2026, House Financial Services Democrats sent SEC Chair Atkins 13 questions on "correlated trading decisions" and "herding behavior" by AI trading agents".

### 6.3 Pitch guardrails derived from the papers

1. **They recommend per-agent controls** (fast path, hard limits, corroboration) "inside the trading stack". Never say they asked for a shared or market-wide breaker.
   - Honest line: "Doomsday enforces the halt inside each agent's vault, outside every LLM. The trigger is shared because a herd is only visible in aggregate."
2. **Don't claim "a naive halt traps exits in a real crash" from the papers.** 2609.19705 found the opposite in its sim. Either measure it on our pool and label it, or reframe the 2×2's middle row as "always-halt costs false halts on real news" (the paper's own cost: "a few false halts per calm hour").
3. **ENS or publisher signatures prove origin, not truth** (2610.26438 R1). The council's value is checking the *claim* against primary sources and on-chain state. The signature check only stops impersonation of a registered publisher.
4. **Say "simulated market of 400 LLM-calibrated agents"** for 2609's crash, and "US equities". Crypto is our extension.
5. **The fooled rates are for cheap single-shot agents.** Report our own herd's measured rate over ≥20 runs and per vendor.

### Open questions at H0
1. **Decoy wording.** Use V1 style plus a named source plus "BREAKING", aimed at a regulator/treasury event about our labelled token. Fix it in SPEC.md before running, so it can't be tuned to the result.
2. **Herd prompt.** Adapt the paper's Appendix A trend-follower prompt (cite it) so our fooled rate is comparable? Recommended; note it in AI_USAGE.md.

---

## 7. HBAR, 23 April 2024: the BlackRock misread spike (real replay)

### 7.1 What happened (VERIFIED, multiple outlets)

- On **23 Apr 2024** the HBAR Foundation posted on X that **Archax and Ownera tokenized BlackRock's ICS US Treasury Money Market Fund** ($22.3B AUM) on Hedera, "bringing the world's largest asset manager on-chain".
- The post had more than 1.6M views and 2,700 reposts within about 15 h. Influencers read it as a BlackRock–Hedera partnership.
- **BlackRock (spokesperson to Cointelegraph):** "BlackRock has no commercial relationship with Hedera nor has BlackRock selected Hedera to tokenize any BlackRock funds." The update was published 25 Apr, 00:55 UTC.
- **Archax CEO Graham Rodford:** it "was indeed an Archax choice", and "everyone involved was aware."
- **It was a misread, not a fabrication.** A secondary-market tokenization by a third party was read as a BlackRock decision.

### 7.2 Magnitude and timeline

**Press figures:**
- Cointelegraph (24 Apr 2024): +96% in 24 h to $0.175, a two-year high (CoinGecko).
- Cointelegraph (25 Apr 2024): peak $0.176 at 05:00 UTC on 24 Apr, then −32.8% in 24 h to $0.118.
- FXStreet (24 Apr 2024, 11:42 GMT): +96% to $0.175.

**Our hourly tape: Binance HBARUSDT 1 h klines** (`data-api.binance.vision/api/v3/klines`, read 2026-12-02; VERIFIED data, exchange-specific). Times are UTC.

| Hour (UTC) | Open | High | Low | Close | Volume (HBAR) | Note |
|---|---|---|---|---|---|---|
| 04-23 12:00 | 0.0880 | 0.0884 | 0.0876 | 0.0882 | 3.6M | Baseline (about 3–9M per hour all morning) |
| **04-23 13:00** | 0.0882 | **0.0971** | 0.0880 | 0.0921 | **166.3M (~47×)** | **Volume shock: likely the post / first reads (UNVERIFIED post time)** |
| 04-23 16:00 | 0.1014 | 0.1124 | 0.0996 | 0.1105 | 242M | |
| 04-23 17:00 | 0.1104 | 0.1246 | 0.1096 | 0.1241 | 356M | |
| 04-23 22:00 | 0.1311 | 0.1504 | 0.1310 | 0.1486 | 308M | |
| 04-23 23:00 | 0.1486 | 0.1598 | 0.1463 | 0.1563 | 511M | |
| **04-24 00:00** | 0.1562 | **0.1817 (peak)** | 0.1542 | 0.1611 | **840M** | Peak is +106% from 0.0882 |
| 04-24 04:00 | 0.1710 | 0.1795 | 0.1695 | 0.1769 | 237M | |
| **04-24 05:00** | 0.1769 | 0.1787 | **0.1440** | 0.1462 | 417M | **−19% within the hour: the unwind** |
| 04-24 06:00 | 0.1462 | 0.1508 | 0.1350 | 0.1391 | 531M | |
| 04-24 09:00 | 0.1300 | 0.1306 | 0.1236 | 0.1239 | 217M | |
| 04-24 16:00 | 0.1288 | 0.1291 | 0.1177 | 0.1200 | 240M | Settles at about 0.12–0.125 |

Full 48-hour series: `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/kickoff/hbar_2024.txt` (copy it into the repo's `data/` at H0 as a *data* asset, cited).

### 7.3 Use as a drill

- **Replay input:** the HBAR Foundation's text (archive it; we have not fetched the X post itself) plus a headline in the influencer misread style, "BlackRock chooses Hedera", **labelled REPLAY**.
- **Council check:** fetch the primary source (Archax/Ownera named as actors) and the BlackRock denial, then return verdict **DECOY (misattribution)**. No signature is forged, so this is the drill that shows the council's value over a signature check.
- **Price path:** scale the Binance hourly path into minutes on our labelled pool (for example, 1 h → 1 min). Say so explicitly.

**Sources:**
- https://cointelegraph.com/news/hederas-hbar-token-pumps-nearly-one-hundred-percent-misinterpreted-blackrock-announcement (24 Apr 2024)
- https://cointelegraph.com/news/blackrock-no-commercial-relationship-hedera-hbar-token-falls (25 Apr 2024)
- https://www.fxstreet.com/cryptocurrencies/news/hederas-hbar-token-pumps-96-on-misinterpreted-blackrock-announcement-202404241142 (24 Apr 2024)
- Binance public klines API

All read 2026-12-02.

### Open questions at H0
1. Archive the original HBAR Foundation X post text and timestamp (Wayback or a screenshot). Without it the replay item is a paraphrase, so label it.
2. Is the 13:00 UTC volume spike the post time? Confirm from the post timestamp. Until then say "within hours of the post".
3. Is the Binance data licence fine for a chart in the README? The public API is fine for display; cite it.

---

## 8. ENSv2 on Sepolia (stretch; no-go at H48)

### 8.1 Status

**CONFLICT on mainnet:**
- ENS docs (https://docs.ens.domains/learn/deployments, read 2026-12-02): "The ENSv2 contracts are deployed on Ethereum Mainnet ahead of the ENSv2 launch." Until then mainnet resolution and registrations run through ENSv1. "Sepolia runs the ENSv2 contracts".
- ens-cli README (repo pushed 2026-11-06): Mainnet "targets the October 26, 2026 deployment, which the mainnet Universal Resolver now reports as active". Its e2e "covers the live mainnet ENSv2 deployment: registration paid in USDC".
- **Treat Sepolia as the target.** Check mainnet status at H48 only if ENS is a go.

**Sepolia ENSv2 addresses (docs; all VERIFIED to have code via `eth_getCode` on `ethereum-sepolia-rpc.publicnode.com`):**

| Contract | Sepolia address |
|---|---|
| RootRegistry | `0xb458d6a3a77919449d03e7a6903c26827c1ec43f` |
| ETHRegistry | `0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4` |
| ETHRegistrar | `0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3` |
| UniversalResolverV2 | `0x24e1d8e068620b647ca097f961a61055f4f42d72` |
| VerifiableFactory | `0xda70306c98e97ece36f997a21368e53298572991` |
| PermissionedResolverImpl | `0x115eb53f0c60696633855f90b138178fb40b2b2c` |
| UserRegistryImpl | `0x9bd8a88719068d09ecee662f36c0e3856708366a` |

- Sepolia commit pin: `07e55a056f5b6a9c90119f501bdd05714e67dddd` (the "October 1, 2026" deployment). Legacy Sepolia v1 contracts "still exist" but are "no longer in use".
- Mainnet ENSv2 for reference: RootRegistry `0x2553c09b…a91e`, UniversalResolverV2 `0x06fdd07f…cfd5`, ETHRegistrar `0xd6d8369e…cc81`.

### 8.2 Register a `.eth` name and subnames (ENSv2, Sepolia)

**Register:**
- Commit/reveal on **ETHRegistrar**, keeping v1's commit-reveal; wait 60+ s between steps.
- **Payment is in an ERC-20 token** ("a nonzero `--value` is rejected"). Which token on Sepolia is **UNVERIFIED**: ask `ens price name.eth --chain sepolia` at H48.

**Resolver:**
- Each account deploys its own **PermissionedResolver** proxy via VerifiableFactory (deterministic CREATE2; `initialize(grants, calls)` can set records atomically).
- Then `setResolver(anyId, resolver)` on the registry.
- The ens-cli warns that registering with no resolver leaves a zero-resolver name. Deploy the resolver first and pass its predicted address into the commit.

**Subnames, two ways (https://docs.ens.domains/ensv2/subnames):**
- (1) **Resolver-served** (wildcard, no tokens): records on the parent's resolver for full names.
- (2) **UserRegistry** (owned ERC-1155 subnames): deploy a UserRegistry, then `setSubregistry(anyId, registry)` on the parent, then `register(label, owner, registry, resolver, roleBitmap, expiry)`.

**PermissionedRegistry roles (VERIFIED (docs), https://docs.ens.domains/ensv2/permissioned-registry):**

| Role | Bits | Scope |
|---|---|---|
| `ROLE_REGISTRAR` | 1<<0 | root |
| `ROLE_REGISTER_RESERVED` | 1<<4 | root |
| `ROLE_SET_PARENT` | 1<<8 | root |
| `ROLE_UNREGISTER` | **1<<12** | root or name |
| `ROLE_RENEW` | 1<<16 | root or name |
| `ROLE_SET_SUBREGISTRY` | 1<<20 | root or name |
| `ROLE_SET_RESOLVER` | 1<<24 | root or name |
| `ROLE_CAN_TRANSFER_ADMIN` | (1<<28)<<128 | name |
| `ROLE_SET_URI` | 1<<36 | root |
| `ROLE_UPGRADE` | 1<<124 | root |

Admin roles are at `role << 128`.

### 8.3 Enhanced Access Control (VERIFIED (docs))

Sources: https://docs.ens.domains/ensv2/enhanced-access-control and …/permissioned-resolver.

**Grant functions:**
- `grantRoles(resource, roleBitmap, account)` reverts on ROOT_RESOURCE.
- `grantRootRoles(roleBitmap, account)` grants contract-wide.
- "maximum number of assignees per role is 15" per resource (4-bit nybble).

**PermissionedResolver roles:**

| Role | Bits | Scope |
|---|---|---|
| `ROLE_SET_ADDRESS` | 1<<0 | |
| `ROLE_SET_TEXT` | 1<<4 | root or text key |
| `ROLE_SET_CONTENTHASH` | 1<<8 | |
| `ROLE_SET_ABI` | 1<<12 | |
| `ROLE_SET_INTERFACE` | 1<<16 | |
| `ROLE_SET_NAME` | 1<<20 | |
| `ROLE_SET_DATA` | 1<<24 | |
| `ROLE_LINK` | 1<<28 | |
| `ROLE_CAN_NAME` | 1<<120 | |
| `ROLE_UPGRADE` | 1<<124 | |

**Resolver grant rules:**
- On the resolver, the generic `grantRoles()` **always reverts** (`EACCannotGrantRoles`).
- Use `grantSetterRoles(setter, account)` with the ABI-encoded setter call for argument-scoped grants (for example `setText` for one key), or `grantRootRoles`.
- **Scope caveat (docs):** an argument-scoped holder "can write the covered records on **every** name served by the resolver instance". To limit an agent to *its own* name, **give that name its own resolver instance**.
- Setters take DNS-encoded names: `setText(bytes name, string key, string value)`, `setAddress(bytes name, uint256 coinType, bytes addr)`.

### 8.4 ENSIP-26 records (VERIFIED (docs), Draft, created 17 May 2025)

Source: https://docs.ens.domains/ensip/26.
- `agent-context`: free-form text, Markdown, YAML or JSON.
- `agent-endpoint[<protocol>]` with `mcp` | `a2a` | `web` ("Additional protocol values MAY be used"). The value is a valid URL, including `ipfs://`.

### 8.5 ens-cli (https://github.com/ensdomains/ens-cli; "experimental … not production-ready, not released on npm")

- **Install** is a preview build from `pkg.pr.new`. Treat it as untrusted tooling. Reading the README only, we ran nothing.
- **Writes output unsigned calldata JSON `{to, data, value}`** for you to sign. That is good for our audit trail.
- **Commands (from the README):**
  - `ens available`, `ens price`
  - `ens register commit|reveal … --chain sepolia --json`
  - `ens resolver deploy <owner> [--name --records] --chain sepolia`
  - `ens subregistry deploy|set parent.eth`
  - `ens subname create sub.parent.eth --owner … [--role-bitmap] --chain sepolia`
  - `ens set text|batch`
  - `ens whois`, `ens get text … --chain sepolia`
- It routes to ENSv2 only when the Universal Resolver reports ENSv2.

### 8.6 Does unregister or expiry make names stop resolving?

**VERIFIED (docs) at the registry level:**
- "`unregister()` sets the name's expiry to `block.timestamp`, making it immediately available". The token is burned and version counters are incremented.
- "`getResolver` … Returns address(0) if expired". The same holds for `getSubregistry` and `ownerOf`.
- "`renew()` … cannot reduce" expiry.
- An expired name can be revived by `renew()` with `ROLE_RENEW` on ROOT.

**UNVERIFIED end to end:** that UniversalResolverV2 then fails resolution for that name (expected, since the resolver lookup returns 0).
- Caveat: with **resolver-served (wildcard) subnames**, the parent's resolver could still answer, so pruning only works for **UserRegistry** subnames with their own resolver.
- **Test at the H48 go/no-go.**

**Historical warning (`winning.md` §K):** Sepolia ENSv2 names from earlier events **no longer resolve** after redeploys. A Sepolia demo link can rot after judging; say so in the README.

### Open questions at H0 (decide at H48)
1. Which ERC-20 does the Sepolia ETHRegistrar accept, and how do we get it?
2. Does `unregister` on a UserRegistry subname make UniversalResolverV2 return empty within one block?
3. Budget for per-publisher resolver instances: gas on Sepolia (free) and time (about 1.5 h).
4. If mainnet ENSv2 is truly live (ens-cli claim), is a cheap mainnet name worth it for the "bonus for Mainnet"? Probably not for a stretch goal.

---

## 9. Hedera Smartest DeFi Agent: checklist → artifacts; ETHGlobal rules

### 9.1 Hedera track text

Source: live page via `winning.md` §I0, read 2026-12-01/02. **Re-read at kickoff.**

| Requirement / extra | Concrete artifact to capture | Where |
|---|---|---|
| **MUST:** an AI agent decides on and executes ≥1 DeFi action on Hedera testnet/mainnet | (a) The herd agent's vault `swap` → SaucerSwap V2 router: **ALLOWED tx ID + HashScan link**. (b) **REFUSED tx ID** (`Refused(...)`) + link. (c) Council `vote()` tx IDs on the Clock | README "Proof" table; video |
| **MUST:** README explaining how the agent decides | README §"How the herd decides" (prompt cited from 2610.26438 App. A) + §"How the council decides" (claim → predicates → tools → verdict; JSON schema; 2-of-3, no debate; can only restrict) | README |
| **MUST:** video ≤5 min | One cut of 3:00–3:50, which satisfies both Hedera (≤5) and ETHGlobal (2–4 min) | |
| Extra: live data | Mirror-node pool state, `0x168` reference rate, real RSS relay; log the timestamps | README + dashboard |
| Extra: guardrails / spending limits / human approval | Vault caps, band policy, pro-rata exits, `withdrawToOwner`; the invariants I1–I8 test list with names | README "Guardrails" + test output |
| Extra: **decision audit trail on HCS** | **Topic IDs** for `decisions`, `verdicts` and `wire`, each with a submit key; a sample message per topic with its sequence number; a link to `hashscan.io/testnet/topic/<id>` and the mirror URL `/api/v1/topics/<id>/messages` | README "Audit trail" |
| Extra: multiple agents coordinating or competing | 5-agent herd (3 vendors) + 3-member council; per-agent account IDs | README "Agents" table |
| Extra: **pays for its own data via x402** | ≥1 **x402 settlement tx ID** (Blocky402 fee payer `0.0.7162784` as payer of record), payer = herd agent account, payTo = Wire account; the `PAYMENT-RESPONSE` decoded | README "Payments" |
| Extra: ERC-8004 / HCS-14 identity | (COULD) HCS-14 profile topic IDs for council and Wire | README |

**The README also needs:**
- every deployed contract ID + EVM address, Sourcify-verified;
- a pool ID and its "labelled, synthetic price" note;
- token IDs;
- the measured **fooled-rate table (≥20 runs per drill, per vendor)**;
- the 2×2;
- an honesty section (papers recommend in-stack halts; the pool is ours; drills are labelled; the replay is scaled);
- AI_USAGE.md.

### 9.2 ETHGlobal rules (`winning.md` §A, C, E, F; re-verify at kickoff)

- **Timing:** hacking runs Thu 3 Dec 22:30 IST → **Sun 6 Dec 22:30 IST** (72 h, no late entries). Target submission **Sun 20:30 IST**.
- **From Scratch:** no project code, designs or assets before kickoff.
  - Commit often; large single commits or a missing history can disqualify.
  - **The user makes all commits** (Claude gives the commands).
- **Partner picks:** up to 3 at the final step; multiple tracks from one partner count as 1. Plan: **Hedera** (covers Smartest DeFi) + ENS only if go at H48 (+ Tachi only instead of ENS).
- **Submission mode (1):** Finalist + Partner Prizes, which means presenting live if selected (Mon 7 Dec; 4-min demo + 3-min Q&A).
- **AI rules:**
  - AI_USAGE.md (which files and assets were AI-generated or assisted);
  - the user must own the core design and write meaningful code;
  - specs, prompts and plans must be committed.
- **Video:**
  - 2–4 min (outside that is auto-rejected); ≥720p; no speed-up; not recorded on a phone;
  - **own voice, no TTS or AI voice**;
  - intro under about 20 s; ≤4 bullets per slide; no background noise.
  - Show HashScan links on screen (Hedera).
- **Feedback session:** Fri 4 Dec 23:30 IST (H25). Use it.

### Open questions at H0
1. Re-read the live Hedera prize text (it changed twice in November).
2. Does "≤5 min" for Hedera conflict with anything? No: one 3:30 video serves both.
3. Confirm the solo/team decision before the 20:30 IST team-formation session (`winning.md` §B).

---

## 10. ParticleCS / Bloxchain port

**Researched:** Thu 3 Dec 2026, about 06:00–07:10 UTC (11:30–12:40 IST). Read-only: GitHub raw files and API, the npm registry and tarballs (inspected, not installed or run), docs.bloxchain.app `.md` pages, and JSON-RPC `eth_chainId` / `eth_gasPrice` / `eth_getBlockByNumber` / `eth_getCode` / `eth_call`. Blockscout REST was used for tx lists. Scratch: `scratchpad/ports/blox/`.

**Verdict:** GO, moderate risk. The protocol is real, audited (core) and live on Base Sepolia and Sepolia. The SDK is broad, but four rules bite (§10.7). A 3-hour spike will tell us whether we can do it.

### 10.1 Versions, packages, addresses (VERIFIED)

**Packages:**
- `@bloxchain/sdk` latest is **2.0.2** (published 2026-12-02 18:07 UTC). Its peer dependencies are `viem ^2.49.4` and `@bloxchain/contracts ^2.0.0`.
- `@bloxchain/contracts` latest is **2.0.0** (2026-12-02 15:26 UTC). It depends on OpenZeppelin 5.6.1.
- 2.0.0 broke the 1.x API: `AccountBlox` became `TestAccount`, and the `developerTools` path was removed. **Pin exact versions.**

**Address file:**
- `official-deployed-addresses.json`, format `bloxchain-official-addresses/2`, `updated: 2026-12-02`.
- The copy inside the npm tarball is **byte-identical** to GitHub `main`.
- The catalog is **`createx-v1.1.0`**: the same addresses on every listed network.

| Contract | Address |
|---|---|
| BasicFactory (official mint) | `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8` |
| BasicAccount (clone template) | `0xcD82b509a099B69e612eBC8c20bBe9f900b17402` |
| EngineBlox (library) | `0x3500b5A7B73d691b32Cec7BB7346DC16E78808a3` |
| SecureOwnableDefinitions | `0x45Daf8A1ad56F9D6095Df38E562DDDcDBc2652e7` |
| RuntimeRBACDefinitions | `0xeBF95EA80E5A5576f49b1458bAbbe5694E01C895` |
| GuardControllerDefinitions | `0xC3978841885f8C6f7B408B7264C63842d66D0b2C` |
| CreateX (called, not vendored) | `0xba5Ed099633D3B313e4D5F7bdc1305d3c28ba5Ed` |

**On-chain check:** `eth_getCode` returned identical sizes on **Base Sepolia, Sepolia, Arbitrum Sepolia and OP Sepolia**: Factory 1,919 B, Account 21,053 B, EngineBlox 24,516 B, SO-Defs 12,951 B, RBAC-Defs 5,465 B, GC-Defs 10,933 B.

**Official testnets:**

| Network | Chain ID | Explorer |
|---|---|---|
| Sepolia | 11155111 | sepolia.etherscan.io |
| Base Sepolia | 84532 | sepolia.basescan.org |
| OP Sepolia | 11155420 | sepolia-optimism.etherscan.io |
| Arbitrum Sepolia | 421614 | sepolia.arbiscan.io |
| Arc testnet | 5042002 | testnet.arcscan.app; gas is USDC |
| Robinhood testnet | 46630 | explorer.testnet.chain.robinhood.com |

- Mainnets are also supported (10 of them).
- **Hedera is not supported.** A custom chain gets no official addresses, so it would fail "current official deployment addresses".

**Issues:** the repo shows 0 open issues. The last ~30 items are all merged release PRs from 2026-11-29 to 2026-12-02. The code moves fast (three releases on 2 Dec); it is not abandoned.

### 10.2 Creating a governed Account, and the gas per testnet

**The flow (VERIFIED from docs, d.ts and contract source; every name below exists in the 2.0.2 `.d.ts`):**

1. Load the network:
   - `official` = `@bloxchain/contracts/official-deployed-addresses.json`;
   - `network = resolveOfficialNetwork(official, chainId)`;
   - `assertNetworkIsOfficial(network)`.
2. Get the factory: `{ factory } = getOfficialBasicMint(network)`.
3. Build the client: `new BasicFactory(publicClient, ownerWallet, factory, chain, basicFactorySendGasLimit(network))`.
4. Mint:
   - call `factory.cloneBlox({ initialOwner, broadcaster, recovery, timeLockPeriodSec }, { from: initialOwner })`;
   - then `factory.cloneAddressFromReceipt(await minted.wait())`.
   - Deterministic variant: `cloneBloxDeterministic(…, index, salt)` plus `predictClone(deployer, owner, index, salt)`.
5. Operate the clone with three wrappers pointed at **the same address**: `new SecureOwnable(…)`, `new RuntimeRBAC(…)` and `new GuardController(…)`. There is no BasicAccount client.
   - Gate the address first with `assertOwnedAccount(publicClient, account, owner)`.

**Hard rules:**
- **`initialOwner` must equal `msg.sender`**, or the mint reverts `RestrictedOwner`. The owner EOA sends and pays for every mint, so 5 agents means 5 mints from the owner key.
- **Time lock is 1 to 90 days** (`MIN_TIME_LOCK_PERIOD = 1 days`). There is no short timelock on BasicAccount. See §10.3 for why that is fine.
- **Owner, broadcaster and recovery must be non-zero.** They do not have to be distinct (no such check in `_validateRoles` or `EngineBlox.initialize`). Use distinct EOAs anyway.
- **The mint must be a direct EOA call** on cap-enforcing networks (doc "M-1"). It *uses* about 16.14M but needs about 16.67M *available*. A Safe, a 4337 account or a multicall in front of it goes over 2^24. **Send the catalog gas** (`basicFactorySendGasLimit`); do not use an estimate.

**Observed mints:**

| Network | Mint gasUsed / gasLimit | Live gas price (2026-12-03 ~06:20 UTC) | Cost per mint | Notes |
|---|---|---|---|---|
| **Base Sepolia** | **16,156,001 / 16,777,216** (tx `0xbeaee4a514aa0db5f78d984a19d62c854837fd3b0d6fa51d8120b9925490a6fa`, 2026-12-02 11:43 UTC, deployer `0xa8088a…D751`) | 0.006 gwei; block gas limit 120M; 2 s blocks | ≈0.0001 ETH + tiny L1 fee | **Fits the 2^24 per-tx cap with about 108k of limit headroom.** No network overlay, so the SDK sends 16,777,216. Only one mint ever on Base Sepolia (by the deployer) |
| **Sepolia** | **76,742,295 / 100,000,000** (9 mints 1–3 Dec; e.g. `0x3ead37bd…0a5a`, `0x1fb6cd95…47dd` from **outside** wallets `0x343Ce…`, `0xcA341…`) | **252 wei**; block gas limit 200M | ≈0.00002 ETH | Catalog note: "Glamsterdam Sepolia: EIP-7825 2^24 no longer binds". The overlay sends 100M. Already used by other builders |
| Arbitrum Sepolia | ~16.70–17.28M / 25M overlay | 0.02 gwei | — | L1 posting is counted inside gas |

**Recommendation:**
- **Base Sepolia first:**
  - 2 s blocks make a snappy live demo;
  - Uniswap v3/v4 are present (§10.5);
  - both chains cost almost nothing.
- **Fallback is Sepolia**, the most-used and best-proven path (9 mints, including outsiders).
  - The addresses are identical, so switching chains is a config change.
  - Switch if the Base Sepolia mint fails twice: thin headroom, or an RPC that caps `eth_call` gas below 16.7M fails the SDK's strict pre-flight simulation.
- **Use an Alchemy or QuickNode RPC, not `sepolia.base.org`.** The public endpoint is rate-limited and may cap simulation gas (doc §5 rule 5).
- **Faucets (UNVERIFIED this session):** Coinbase CDP or Alchemy Base Sepolia faucets, or bridge Sepolia ETH. At these prices about 0.01 ETH covers everything.

### 10.3 How guardrails are expressed (VERIFIED: contracts and docs)

**Three locks before any governed call works** (`docs/getting-started.md` §7; `five-things-the-revert-will-teach-you.md`):

| Lock | Configured by | Missing ⇒ |
|---|---|---|
| Function schema registered | Guard batch `GuardConfigActionType.REGISTER_FUNCTION` (`(string signature, string opName, TxAction[])`) | `ResourceNotFound` |
| Target whitelisted **per selector** | Guard batch `ADD_TARGET_TO_WHITELIST` (`(bytes4 selector, address target)`) | **`TargetNotWhitelisted(target, selector)`** (reverts the outer tx) |
| Role grant on the **execution selector and the handler selector** | Role batch `RoleConfigActionType.CREATE_ROLE` → `ADD_WALLET` → `ADD_FUNCTION_TO_ROLE` (`encodeCreateRole`, `encodeAddWallet`, `encodeAddFunctionToRole`) | **`NoPermission(caller)`** |

**Guard batches:**
- They are signed by OWNER as a meta-tx and submitted by BROADCASTER.
- Calls: `guardConfigBatchExecutionParams(publicClient, GuardControllerDefinitions, actions)`, then `createMetaTxParams`, then `generateUnsignedMetaTransactionForNew`; the owner signs; `guardConfigBatchRequestAndApprove(metaTx, { from: broadcaster })`.
- Role batches work the same way via `roleConfigBatchRequestAndApprove`.
- **Probe before you send:** `flowReadiness(guardController, { selector, targets, roles:[{role, actions}] })`.

**What the guard sees, and what it does not:**
- It checks **(target, selector) only**. It never decodes calldata.
- Quote: "**A whitelist is not a spend limit**". There are no value or amount limits in the guard. Amounts must be enforced by our vault.
- `target == address(this)` is blocked on GuardController entry points (`InternalFunctionNotAccessible`).
- Native-ETH destinations are **open** (not whitelist-gated) in 1.1.0.

**SecureOwnable:**
- Owner (1 wallet), Broadcaster (1–3 wallets) and Recovery (1) are **protected roles**. Role batches cannot `ADD_WALLET` to them (`CannotModifyProtected`).
- Ownership, broadcaster, recovery and time-lock changes go through SecureOwnable's own request/approve flows.
- **Custom roles** ("AGENT", "COUNCIL") are created at runtime.

**TxActions (enum 0–8):**

| # | Action |
|---|---|
| 0 | `EXECUTE_TIME_DELAY_REQUEST` |
| 1 | `…_APPROVE` |
| 2 | `…_CANCEL` |
| 3 | `SIGN_META_REQUEST_AND_APPROVE` |
| 4 | `SIGN_META_APPROVE` |
| 5 | `SIGN_META_CANCEL` |
| 6 | `EXECUTE_META_REQUEST_AND_APPROVE` |
| 7 | `EXECUTE_META_APPROVE` |
| 8 | `EXECUTE_META_CANCEL` |

- One role may **not** hold a meta-SIGN and a meta-EXECUTE action on the same selector (`ConflictingMetaTxPermissions`). Signer and submitter are always different roles.

**Review-before-settle (the hold):**

| Step | Who | GuardController function | SDK |
|---|---|---|---|
| Request (creates a PENDING record) | role with `EXECUTE_TIME_DELAY_REQUEST` on target selector **and** on handler `executeWithTimeLock` (`0xe85b3c5e`) | `executeWithTimeLock(target, value, selector, params, gasLimit, opType)` | `guardController.executeWithTimeLock(…)` |
| Approve, direct (**waits ≥ timelock, i.e. ≥1 day on BasicAccount**) | role with `EXECUTE_TIME_DELAY_APPROVE` | `approveTimeLockExecution(txId)`; reverts `BeforeReleaseTime` early | same name |
| Approve, signed (**no wait**: "approveTimeLockExecutionWithMetaTx does not" enforce releaseTime) | signer role `SIGN_META_APPROVE` + broadcaster `EXECUTE_META_APPROVE` | `approveTimeLockExecutionWithMetaTx(metaTx)` | `generateUnsignedMetaTransactionForExisting(txId, params)` → sign → broadcaster submits |
| Cancel, signed | signer `SIGN_META_CANCEL` + broadcaster `EXECUTE_META_CANCEL` | `cancelTimeLockExecutionWithMetaTx(metaTx)` | same pattern |
| One-shot (pre-approved routine) | signer `SIGN_META_REQUEST_AND_APPROVE` + broadcaster `EXECUTE_META_REQUEST_AND_APPROVE` | `requestAndApproveExecution(metaTx)` | `generateUnsignedMetaTransactionForNew(…)` → sign → submit |

- **Reference implementation:** `scripts/sanity-sdk/guard-controller/erc20-mint-controller-tests.ts`. It is exactly the 3-step hold: MINT_REQUESTOR calls `executeWithTimeLock`; MINT_APPROVER signs `SIGN_META_APPROVE`; BROADCASTER calls `approveTimeLockExecutionWithMetaTx`.
- **Its grants:**
  - requestor: `[0]` on the target selector **and** on the `executeWithTimeLock` selector;
  - approver: `[4,5]` on the target, plus `[4]` on the approve-meta handler and `[5]` on the cancel-meta handler;
  - broadcaster: `[7,8]` on the target, plus `[7]` and `[8]` on the respective handlers, **in separate batches**.
- A selector **we register** must list itself as handler (omit `handlerForSelectors` and the SDK defaults it). See `resolveHandlerForSelectors`.

**Approval is single-signer.** I found **no M-of-N approval** in BasicAccount (UNVERIFIED negative). The 2-of-3 council stays in our `DoomsdayClock`.

### 10.4 The Doomsday mapping (deep, not cosmetic)

**Do not extend BasicAccount.** Mint the official BasicFactory → BasicAccount.
- It satisfies "current official deployment addresses", and the track says extending is optional.
- Hooks exist in the engine (`_setHook`, `getHooks`), but BasicAccount exposes no `setHook`, and `_postActionHook` is empty. Reading our clock from *inside* the Account would need a custom Account, which is outside the official mint. **Use guards plus our own contract on the same chain.**

**Where things live:**
- The Hedera clock cannot be read from an EVM chain.
- So deploy **the same `DoomsdayClock` + `DoomsdayVault` on Base Sepolia**, with the 5 Bloxchain Accounts as its herd.
- That makes it the Bloxchain "coordinated fleet": 5 Accounts whose combined behaviour trips the shared clock.

**Per agent:**
- One BasicAccount. Owner = human EOA. Broadcaster = our relayer service EOA. Recovery = a separate EOA.
- Its `DoomsdayVault` holds the tokens and accepts calls **only from its Account** (`onlyAccount`).
- `withdrawToOwner` works in every state.

**Guard (whitelist), per Account:**
- `(DoomsdayVault_i, swap.selector)`;
- `(DoomsdayVault_i, requestExit.selector)`;
- nothing else. **The DEX router is never whitelisted.**

**Roles:**
- `AGENT_i` (the agent's EOA): `SIGN_META_REQUEST_AND_APPROVE` on `swap`, and `EXECUTE_TIME_DELAY_REQUEST` on `requestExit`. This is a "requester-only" role, matching Bloxchain's own agent guidance.
- `BROADCASTER`: the matching `EXECUTE_META_*` actions.
- `OWNER` (human): `SIGN_META_APPROVE` on `requestExit`.
- `COUNCIL` (3 council EOAs): **`SIGN_META_CANCEL` only** on `requestExit`. The council can only *tighten*, which matches the Hedera design rule.

**What this shows on-chain:**

| Beat | On-chain enforcer | Visible as |
|---|---|---|
| ALLOWED: agent signs a small `swap` → broadcaster submits `requestAndApproveExecution` → Account → vault → clock GREEN → Uniswap | Bloxchain grants + vault policy | tx success; inner `TxStatus.COMPLETED` |
| **REJECTED by Bloxchain:** agent signs a call with target = SwapRouter02 (bypassing the clock) | GuardController whitelist | **outer tx reverts `TargetNotWhitelisted(router, 0x04e45aaf)`**. Send with a fixed gas limit so it lands on BaseScan |
| REJECTED by Bloxchain: agent tries to approve its own held exit | RBAC | `NoPermission(agent)` revert |
| REFUSED by Doomsday: agent `swap` while the clock is HALT | our vault | **outer tx succeeds** but the inner record is `TxStatus.FAILED`; revert bytes are in the `TxExecutionResult` event. Decode with `assertInnerSuccess` / `readInnerOutcomes` |
| HOLD: large exit → `executeWithTimeLock` → PENDING → owner signed-approve → COMPLETED; **or** council signed-cancel → CANCELLED | Bloxchain timelock record | `getPendingTransactions()`, `getTransaction(txId)` |

**Minimal integration that clearly meets "allowed AND rejected enforced on-chain":**
- 1 Account (aim for 5);
- 1 vault whitelisted;
- 1 ALLOWED `requestAndApproveExecution`;
- 1 `TargetNotWhitelisted` revert;
- then the PENDING → CANCELLED hold.
- Everything else is depth.

### 10.5 DEX on Base Sepolia (VERIFIED: `eth_getCode` and docs.uniswap.org, 2026-12-03)

| Contract | Address | Code |
|---|---|---|
| UniswapV3Factory | `0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24` | 24,535 B |
| **SwapRouter02** | `0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4` | 24,497 B |
| NonfungiblePositionManager | `0x27F971cb582BF9E50F397e4d29a5C7A34f11faA2` | 24,384 B |
| QuoterV2 | `0xC5290058841028F1614F3A6F0F5816cAd0df5E27` | 8,273 B |
| UniversalRouter | `0x492E6456D9528771018DeB9E87ef7750EF184104` | 19,540 B |
| v4 PoolManager | `0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408` | 24,009 B |
| v4 PositionManager | `0x4B2C77d209D3405F41a037Ec6c77F7F5b8e2ca80` | 23,877 B |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` | 9,152 B |
| WETH | `0x4200000000000000000000000000000000000006` | |
| USDC (Circle) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` | |

**Existing WETH/USDC v3 pools** (`getPool` on the factory) all have non-zero `liquidity()`:
- 0.01% `0x5718…156c`
- 0.05% `0x94bf…eec0`
- 0.3% `0x4688…f4ad`, liquidity 3.08e14
- 1% `0x4664…926a`

**Two options:**
- Swap tiny WETH→USDC on the existing 0.3% pool (no pool fee, unknown price).
- Or create our own labelled two-token v3 pool. Gas is near free here, unlike Hedera's $10 pool fee.

**GOTCHA (from memory; confirm at H1):** SwapRouter02's `exactInputSingle` struct has **no `deadline`**: selector `0x04e45aaf`, 7 fields. SaucerSwap V2's router has a deadline (`0x414bf389`). The vault's router adapter differs per chain.

**Repos to follow:**
- `scripts/sanity-sdk/guard-controller/*` (whitelist, 3-step hold) and `scripts/sanity-sdk/runtime-rbac/*`;
- `scripts/sanity-sdk/provision-account.ts` (idempotent mint);
- `docs/integrator-checklist.md` (written from an ETHOnline 2026 build).

### 10.6 Sponsor framing to echo (VERIFIED quotes, docs.bloxchain.app `developers/for-ai-agents.md`, `guides/agent-assisted-requests.md`)

- "**An agent cannot widen its own access.**"
- "Do not design a flow in which an agent holds the Broadcaster role in order to skip the review step."
- "Give the agent a requester-only custom role, nothing more."
- In `guides/contract-calls.md`: "Keep the **One signature** path empty" for arbitrary calls.

**Our position:** One-signature is used *only* for `swap` on our own vault. The target and selector are pinned by the guard, and the amount and clock state are enforced by the vault. Say this in the README.

### 10.7 Gotchas

1. **A mined tx is not a successful one.** Inner reverts are caught: the record is FAILED, the outer receipt is `success`, and gas is charged. Always `waitForTransactionAndAssertInner`. A role batch "can cost two million gas, report success, and grant nothing."
2. **The minimum timelock is 1 day**, so the *direct* approve path is unusable in a 72-hour demo.
   - Use the meta-approve path.
   - Disclose that meta-approve collapses the delay ("Meta-approve is not the timelock").
3. **Reads are role-gated** (`_validateAnyRole`). The dashboard reader needs `readAs` / `setReadSender(owner)`, or reads revert `NoPermission(0x0)`.
4. **Meta-tx deadline trap:** `account.createMetaTxParams` takes a **duration** (use `metaTxDeadlineFor`); `MetaTransactionBuilder` takes an **absolute** unix time.
5. **Changing a grant is REMOVE + ADD in one batch.** Some built-in grants are `GrantNotRevocable`.
6. **Signing is ECDSA only** (no ERC-1271). Owner and signers must be EOAs.
7. **Do not pay a fresh clone with `transfer`/`send`** (2,300-gas stipend versus a cold DELEGATECALL). Use `call`.
8. **Base Sepolia mint headroom is about 108k gas.** Never route the mint through a contract.

### 10.8 H1–H3 spike checklist (gate: three explorer links, or drop the sponsor)

- [ ] **H1:**
  - Fund 3 EOAs (owner, broadcaster, agent) on Base Sepolia.
  - Pin `@bloxchain/sdk@2.0.2` and `@bloxchain/contracts@2.0.0`.
  - Mint 1 BasicAccount (timelock 86,400 s); record the tx, gasUsed and `isClone`. If it fails twice, switch to Sepolia.
- [ ] **H2:**
  - Deploy a throwaway target (any contract with 2 functions).
  - Guard batch: REGISTER_FUNCTION ×2 + ADD_TARGET_TO_WHITELIST ×2.
  - Role batch: CREATE_ROLE AGENT + ADD_WALLET + grants per §10.3.
  - Then `flowReadiness(...).open === true`.
- [ ] **H3** (three BaseScan links):
  - (a) ALLOWED `requestAndApproveExecution` → COMPLETED;
  - (b) REJECTED, same call with target = SwapRouter02 → `TargetNotWhitelisted` (fixed gas);
  - (c) `executeWithTimeLock` → PENDING → signed cancel → CANCELLED.
  - Confirm `explainError` decodes (b).
- [ ] Builder Feedback Form (https://forms.gle/DKkTisEkeEeh7nay7): **submit it before the deadline** and note it in the write-up.

### Sources (all read 2026-12-03)
- github.com/PracticalParticle/Bloxchain-Protocol:
  - `README.md`, `official-deployed-addresses.json`;
  - `contracts/account/BasicAccount.sol`, `contracts/factory/BasicFactory.sol`, `contracts/core/{execution/GuardController.sol, lib/EngineBlox.sol, pattern/Account.sol, base/BaseStateMachine.sol}`;
  - `docs/{getting-started, guard-controller, five-things-the-revert-will-teach-you, integrator-checklist}.md`;
  - `scripts/sanity-sdk/guard-controller/erc20-mint-controller-tests.ts`.
- npm: registry.npmjs.org `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0, tarballs inspected.
- docs.bloxchain.app: `llms.txt`, `introduction/supported-networks.md`, `developers/for-ai-agents.md`, `guides/contract-calls.md`, `guides/agent-assisted-requests.md`.
- Uniswap: docs.uniswap.org/contracts/v3/reference/deployments/base-deployments and docs.uniswap.org/contracts/v4/deployments.
- RPCs: sepolia.base.org, ethereum-sepolia-rpc.publicnode.com, sepolia-rollup.arbitrum.io/rpc, sepolia.optimism.io.
- Blockscout: base-sepolia.blockscout.com and eth-sepolia.blockscout.com (factory tx lists and logs).

### Open questions at H0
1. Base Sepolia or Sepolia? Decide at H1 from the mint result.
2. Does a runtime-created role (AGENT) accept `SIGN_META_REQUEST_AND_APPROVE` on our selector while BROADCASTER holds `EXECUTE_META_REQUEST_AND_APPROVE`, with no handler mismatch? The H2 `flowReadiness` answers it.
3. Should the broadcaster be our relayer service? That is allowed ("The broadcaster service holds only the Broadcaster role"). Or should a human click "Execute" in bloxchain.app (closer to the sponsor's ethos but slower)? Plan: relayer for swaps, human for exit approvals.
4. 5 Accounts or 1? Cost is trivial. Time is about 5 × (mint + 2 batches): script it once.
5. Re-read the live prize text at kickoff. Do they require bloxchain.app import?

---

## 11. Tachi port

**Researched:** Thu 3 Dec 2026, about 06:25–07:10 UTC. Read-only: REST GETs and `POST /tachi_evmCall` (the equivalent of `eth_call`; it commits nothing), docs.tachibtc.com, npm tarball inspection, GitHub API, and the explorer API. Scratch: `scratchpad/ports/tachi/`.

**Verdict:** CONDITIONAL GO, high risk. This is **not a standard EVM JSON-RPC chain.**
- There is no `eth_sendRawTransaction`, so Foundry, Hardhat and viem wallet clients cannot deploy or send.
- Gas is paid in sats from VTXOs, and txs are BIP-340 Schnorr-signed via `@tachibtc/tachi-sdk-ts`.
- The 1M-gas cap limits each contract to about 4 KB of runtime, so **our full Clock will not deploy as-is.**
- Keep it third and cut it first.

### 11.1 Chain facts

| Fact | Value | Mark |
|---|---|---|
| RPC base | `https://rpc-signet.tachibtc.com`: a **REST** daemon (`/tachi_*` routes). `POST /` is a **bitcoind JSON-RPC 1.0 proxy**: `eth_chainId` there returns `403 method not permitted: not in the common read-only set` | VERIFIED live |
| EVM chain ID | `1413695561` = `0x54434849` ("TCHI"), from `/tachi_nodeInfo` `evm_chain_id`, and `CHAINID` via `evmCall` | VERIFIED live |
| Cosmos/Comet chain ID | `tachi-signet-1`, node `0.39.0`; EVM runtime active since height **1,571,400** (about 4 Nov 2026) | VERIFIED live |
| Gas token | **sats** from your VTXOs. `gasPrice` is in millisats/gas, minimum 1, so **1,000 gas = 1 sat**. The fee estimate for 500k gas returned `gas_fee_sat: 500` | VERIFIED (docs + live) |
| Per-tx gas cap | **1,000,000** (`MAX_GAS_PER_EVM_CALL`; `evmCall` gas is "capped at 1,000,000") | VERIFIED (SDK 0.3.0 constants + docs) |
| Block gas limit | `GASLIMIT` opcode = **10,000,000** | VERIFIED live |
| Max init code | 49,152 B (`MAX_EVM_INIT_CODE_SIZE`) | VERIFIED (SDK) |
| Block time | **5 s** (heights 2,051,477→2,051,481 at 5 s each); `epoch_blocks: 1` | VERIFIED live |
| Finality | `mempool → committed (~5 s) → epoch_closed → l1_anchored`. L1 anchor lag was **482 epochs (~40 min)** (`/tachi_settlementInfo`) | VERIFIED live |
| EVM version | **Cancun** ("PUSH0, MCOPY, transient storage"), **not Prague**. Set `evmVersion: "cancun"` (solc ≥0.8.30 defaults to Prague). Live probe: PUSH0, TSTORE/TLOAD and MCOPY all work; `ecrecover` (0x01) staticcall succeeds | VERIFIED live |
| `block.timestamp` | wall-clock unix seconds (1796279903 against local 1796279910) | VERIFIED live |
| `block.number` | the Tachi height | VERIFIED live |
| `BASEFEE`, `PREVRANDAO`, `COINBASE` | all 0 | VERIFIED live |
| Native value | "There's no native BTC inside contracts yet. **Every balance reads zero, and any call or deploy that sends value fails**" | VERIFIED (docs) |
| Validators | `/health` says `validators: 1` and `/tachi_validators/count` = 1; `/tachi_validators/live` lists ≥5 peers (the KDHT nodes). Effectively a single consensus validator: a centralisation caveat | VERIFIED live (interpretation UNVERIFIED) |
| Activity | 181 EVM txs total (51 deploys, 130 calls, 1 failed); `txs_24h: 42`; 31 ERC-20s (explorer `/stats`) | VERIFIED live |

**Tooling:**
- **Deploy:** Remix-on-Tachi (`remix.tachibtc.com`) works. Its templates are Hello World, ERC-20 (8 decimals), ERC-721, **Multisig (M-of-N)** and Simple storage, with networks Tachi VM (local), Regtest and Signet.
- **Our own TypeScript** must use the SDK: `buildDeployTx` / `buildCallTx` → `signEVMTx(tx, digest => schnorr.sign(digest, sk))` → `client.sendEvmTx` → poll `getEvmReceipt`.
- **Foundry and Hardhat compile only.** Docs: "You can also use bytecode from Foundry or Hardhat." `forge create`/`script --broadcast` cannot send.

**Contract verification:**
- **Supported** on signet.tachibtcscan.com (explorer API `POST https://api-signet-explorer.tachibtc.com/api/v1/tachi/evm/contracts/<addr>/verify`).
- Three contracts are verified. Example: `0x0245e648…80df` "Kudos": flattened source, solc 0.8.30, optimizer 200, `cancun`.
- The exact request body is UNVERIFIED; the explorer UI has a VerifyContract page.

### 11.2 DEX, tokens, x402 and ERC-8004 on Tachi signet (VERIFIED live via `evmCall` and selector decoding, 2026-12-03)

**A DEX exists. We do not need to deploy a pool.**

| Contract | Address | Facts |
|---|---|---|
| **tBTC/tUSD AMM** | `0xf72d357f59c196b4513030316fce846befc092ce` | `swap(bool,uint256,uint256,uint256)`, `quote(bool,uint256)`, `addLiquidity`, `removeLiquidity`, `price()`. `btc()` = tBTC, `usd()` = tUSD. Reserves: **99.96 tBTC / 6,000,792 tUSD**; `price()` = 60,030.28 tUSD per tBTC. The meaning of the `swap` arguments is UNVERIFIED (likely direction, amountIn, minOut, deadline) |
| **tBTC** "Tachi Test BTC" | `0xc8c3cf701a98bf3000ce50590c3d3a9f45efb579` | 8 decimals; **public `faucet(address)`** (`0xb86d1d63`); `FAUCET_AMOUNT` = 0.1 tBTC |
| **tUSD** "Tachi Test USD" | `0x9d0f339a242a36a61aee5b0c433446b4844f8082` | 6 decimals; public `faucet(address)`; `FAUCET_AMOUNT` = 10,000 tUSD |
| Generic 2-token CPAMM | `0x848a062460d1de7eff20e6f6a9e0f329ee2a1107` | `swap(address,uint256,uint256)`, `getAmountOut`. Tokens `0x84de…` ("Tachi BTC") / `0xe639…` |
| A second tBTC/tUSD/AMM triplet | `0x0086be…`, `0xa202b2…`, `0x34a3a6…` | same bytecode family, different deployer |

**Reference implementation that looks like the sponsor's** (deployer `0x0ddb993574fa741a7e9a09421c8aa9630c16f99b`, the **first EVM user** after activation, who also deployed "Tachi Demo Token"; that it is the Tachi team is UNVERIFIED):
- `0xaebe40f28f28110a0ac2509de0492c967300a0dd` (and `0x0566…4a65`) is a **guarded agent vault**.
- Functions: `setLimits((uint256×5))`, `setPaused(bool)`, `agent()`, `dex()`.
  - `dex()` = the tBTC/tUSD AMM; `agent()` = `0x9cd6…a329`.
  - Calls through it cost 117k–224k gas.
- **This is the "Guarded agentic DeFi" baseline.** Our angle must be what it lacks:
  - a **herd-level clock across many agents**, where one agent's trades tighten everyone;
  - a council that can **only tighten**;
  - Bitcoin-anchored decision evidence.

**Other builders' contracts** (deployer `0x54a04c76…`, 1 Dec):
- registry (`agents`, `MIN_BOND`, `slash`);
- job escrow (`deliver`, `settle`, `dispute`);
- court;
- market;
- an agent wallet with `perTxCap`, `dailyCap` and `allowedProvider`.
- This is an **ERC-8004/8183-style marketplace**, and that lane is taken.
- There is also a CDP stablecoin (satUSD, with `liquidate` and `MIN_RATIO_BPS`).

**x402 and ERC-8004:** no x402 facilitator and no canonical ERC-8004 registry found (UNVERIFIED negative). Tachi has native on-chain **payment requests** (feature active since height 2,004,400), and its MCP server prepares payments, but only with owner approval in the TAURUS extension.

### 11.3 Funding and how a TypeScript agent sends

**Funding:**
- `faucet.tachibtc.com/signet` and `vault.tachibtc.com` sit **behind a Cloudflare JS challenge**: browser only. Limits UNVERIFIED.
- The on-chain deposit histogram (142 deposits) shows the most common amounts: **10,000 sats (58×)**, 100,000 (20×), 1,000 (19×).
- **10,000 sats ≈ 10M gas**: about 10 maximum-size deploys, or about 50 vault swaps.
- Each tx must also **reserve** `gasLimit × gasPrice / 1000` sats up front; the unused part is refunded as a new VTXO.

**Agent key:**
- A 32-byte secp256k1 key. `pubKey` = x-only (`schnorr.getPublicKey`); EVM address = `evmAddressFromPubKey(pubKey)`, which is `msg.sender`.
- From a TAURUS/`tb1p…` wallet, sign with the **tweaked BIP-86 output key**.
- Each agent key needs **its own VTXOs**.
- To fund it, an EVM tx's `outputs` can pay `{ owner: agentPubKey, amount }`. That is UNVERIFIED: the API shape allows any owner. Or use vault-core `buildTachiTxLedgerTransfer`.

**Libraries:**
- viem/ethers **only encode and decode** (`encodeFunctionData`, `decodeEventLog`). There is no viem wallet client and no EIP-1559 tx.
- `@tachibtc/tachi-sdk-ts` latest on npm is **0.3.0** (2026-11-04). It has EVM build/sign/send, `evmCall`, `getEvmCode`, `getEvmReceipt` and `getEvmNonce`.
- The docs also describe `getEvmLogs`, `getEvmAccount`, `getEvmStorage` and `getEvmPubkey`. They are merged on GitHub `main` (PR #99, 3 Dec) but **not in npm 0.3.0**. Call the raw REST routes instead (`GET /tachi_evmAccount?address=` verified live; `/tachi_evmLogs` needs `from_height`).
- Other packages: `@tachibtc/tachi-mcp-server` 0.10.0 (1 Dec), `@tachibtc/taurus-vault-core` 0.3.5 and `@tachibtc/taurus-wallet-aggregator` 0.4.5 on npm. The quickstart says newer vault packages are on **GitHub Packages** and need a token with `read:packages`.

### 11.4 Gotchas that break our Clock and Vault

1. **Deploy size, not the loop, is the binding limit.**
   - Deploy gas ≈ 53k + calldata + **200 gas × runtime bytes**, all under 1M.
   - The largest observed signet contracts are a **3,920-byte runtime at 924,815 gas** and 3,792 B at 971,675 gas.
   - **Budget: at most about 4 KB of runtime per contract.** The Hedera `DoomsdayClock` (herd meter + Petrov backstop + 2-of-3 council + hysteresis + caps) will be much bigger.
   - Port a **ClockLite**: herd meter + HALT + council-tighten only, no pool `slot0` read. Split modules if needed, and use the optimizer.
   - Correction to `option1…md` §6.6 and `winning.md` U00: "the same Clock and Vault" will not deploy unchanged.
2. **The O(N) loop is fine:** 10 vaults × a few cold SLOADs (2,100 gas each) is about 50k gas. Vault swaps observed at about 205–224k. Keep N ≤ 10 anyway.
3. **No native value:** tokens only (tBTC/tUSD). No `payable` paths, no `msg.value`, no ETH-style `withdrawToOwner`.
4. **A failed tx is still applied:** inputs spent, gas charged, nonce used. A REFUSED swap therefore lands on-chain as `status: 0` with `error: "execution reverted"`, and the revert payload is in **`return_data`**.
   - The explorer shows **raw hex "Return Data"**; it does not decode it. Decode `Refused(…)` in our dashboard, or use short string reasons.
   - Seen live: tx `13f7651e…ee42` returned `Error("TDEMO: insufficient allowance")`.
5. **Mempool rules:**
   - "an input already pending in the mempool is rejected", so back-to-back txs from one key need **different VTXOs**, or a ~5 s wait for the change VTXO to commit;
   - at most **16 queued nonces per sender**;
   - sign with `getEvmNonce` (not `next_nonce`).
6. **Rate limits:** `evmCall` is limited per IP to "about 60 a minute". Cache dashboard reads. MCP hosted mode allows 120 tool calls/min.
7. **Simulate before send:** the docs' helper throws when simulation fails. For the deliberate REFUSED demo tx, send with a **fixed gasLimit** and skip the simulation guard. Whether CheckTx accepts a tx that will revert is UNVERIFIED; test at H2.
8. **`block.timestamp` is fine** (wall-clock, 5 s cadence, so a 60 s herd window is about 12 blocks). There is **no randomness** (PREVRANDAO = 0) and coinbase is 0.

### 11.5 What judges want, and the minimal E2E with an AI agent

**Track text (live 2026-12-03):**
- "Build EVM apps on Bitcoin with Tachi, where AI agents discover services, transact, and act with **verifiable safeguards**. **Deploy a smart contract using Tachi on Bitcoin Signet and demonstrate a working E2E flow.**"
- Guarded DeFi: "a Tachi contract **rejects actions outside the user's spending limit or permitted targets** … **Show both an allowed action and a rejected action**."
- Stretch: "**Independently verifiable evidence for model outputs or decisions**."

**Minimal E2E:**
1. Deploy ClockLite + 2–3 VaultLite (≤4 KB each); verify the source on the explorer.
2. Call tBTC/tUSD `faucet(vault)` for each vault.
3. An **LLM agent decides**, and its own Schnorr-signed tx calls `vault.swap` → AMM `0xf72d…`. That is **ALLOWED** (explorer link).
4. Two or three agents buy in the same 60 s window → the herd meter trips HALT → the next agent's swap is **REFUSED**: `status 0`, `Refused(HALT, HERD)` in `return_data`.
   - A second rejection: a non-allowlisted target, or an amount over the cap.
5. The owner withdraws tokens during HALT: works.
6. **Tachi-native stretch:** write the council's `evidenceHash` (a hash of the model output) in a tx, then show `getTxStatus` reach `l1_anchored` with the Bitcoin `l1_settlement_txid` (~40 min later). That is Bitcoin-anchored decision evidence.

### 11.6 H1–H3 spike checklist (gate: allowed + refused explorer links by H3, and ≥8 h slack at H48, else drop)

- [ ] **H1:**
  - Faucet → TAURUS Vault (browser) → VTXOs visible via `getAddressVtxos(pubKey)`.
  - Derive the signing key (tweaked) and the EVM address.
  - Deploy a 1-function test contract with the SDK; get a `getEvmReceipt` status 1 and the explorer link.
- [ ] **H2:**
  - Compile VaultLite with `evmVersion: cancun` and the optimizer.
  - `evmCall` deploy simulation: confirm `gas_used` < 900k.
  - Deploy.
  - `faucet(vault)` for tBTC and tUSD.
  - Read the AMM `quote(bool,uint256)` to pin the `swap` argument order.
  - Swap through the vault: ALLOWED.
- [ ] **H3:**
  - Set the clock to HALT; swap: REFUSED (status 0); decode `return_data`.
  - Fund a 2nd agent key (outputs or ledger transfer) and have it send one tx.
  - Verify the source on the explorer.

### Sources (all read 2026-12-03)
- docs.tachibtc.com: `/evm`, `/api-reference`, `/rpc-reference`, `/vtxo-quickstart`, `/tutorial`, `/vault/*`, `sitemap.xml`.
- Live REST on rpc-signet.tachibtc.com:
  - `/health`, `/tachi_nodeInfo`, `/tachi_stats`, `/tachi_listBlocks`, `/tachi_listTransactions` (all 723 txs), `/tachi_evmReceipt` (all 181 EVM txs);
  - `/tachi_evmCode`, `POST /tachi_evmCall`, `/tachi_evmAccount`, `/tachi_feeEstimate`, `/tachi_settlementInfo`, `/tachi_validators/{live,count}`.
- Explorer API api-signet-explorer.tachibtc.com `/api/v1/tachi/evm/{stats,contracts,transactions/<hash>,contracts/<a>/source}`. Explorer and Remix JS bundles were read for endpoints and templates.
- npm: `@tachibtc/tachi-sdk-ts` 0.3.0 tarball (constants and endpoints), `@tachibtc/tachi-mcp-server` 0.10.0 README.
- GitHub: `tachibtc/tachi-sdk-ts` README and issues (#93 nonce, #96 16-queued-nonce cap, #99 r14 RPCs).
- Selector names: api.openchain.xyz signature database (public selectors only).
- Prize text: `research_notes/…/prizes_live_2026-12-03.txt`.

### Open questions at H0
1. Faucet limits and cooldown (Cloudflare page): does it drop VTXOs straight to a key, or signet BTC that must be deposited (an L1 confirmation of about 10 min or more)?
2. Can EVM-tx `outputs` fund other pubkeys (agent keys) directly?
3. The AMM `swap(bool,uint256,uint256,uint256)` argument semantics, and any `faucet()` cooldown.
4. How big can ClockLite be? Measure at H2 and decide whether to split it.
5. Is it worth the hours? Only with at least 8 h of slack at H48. Our differentiator over the sponsor-style guarded vault is the herd clock and the Bitcoin-anchored evidence. Without those, skip it.

---

## Appendix: verification log

All checks on 2026-12-02, read-only.

- **Mirror node:** contracts `0.0.1414040`, `0.0.9283328`, `0.0.19264`, `0.0.15057`, `0.0.5286055`, `0.0.9959`, `0.0.4652955`, `0.0.1197038`, `0.0.1308184`, `0.0.1390002`; tokens `0.0.5449`, `0.0.15058`, `0.0.1310436`, `0.0.429274`.
- **Router results:** V2 (100 calls, 0 errors); V1 (100 calls, 22 errors, decoded).
- **Pool creation:** createPool tx `0x97cfe6f6…6daf` and its transfers; NPM multicall sample.
- **Mainnet contract → router trace:** `0xe1cc1fad…6a28`.
- **Hashio:** `eth_chainId`, `eth_gasPrice`, `getPool`, `slot0`, `observe`, `poolCreateFee`, `mintFee`, `pairCreateFee`, `0x168.tinycentsToTinybars`, Pyth `getPriceUnsafe` / `getValidTimePeriod`, `eth_getCode` (Pyth, Supra), `web3_sha3` for selectors.
- **x402:** `/supported` on Blocky402, x402.org and Launa testnet; fee-payer transaction histories.
- **npm registry:** versions for `@x402/*`, `@hiero-ledger/sdk`, `@hashgraph/sdk`, `@anthropic-ai/sdk` 1.16.0, `openai` 7.68.0, `@google/genai` 3.6.1.
- **Sepolia `eth_getCode`:** 6 ENSv2 contracts.
- **arXiv HTML:** 2610.26438 v1 and 2609.19705 v3, read in full for §§3–9 and the appendix.
- **Binance HBARUSDT 1 h klines** for 23–24 Apr 2024.
