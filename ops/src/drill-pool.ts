/**
 * PHASES 5.4: our own labelled pool on SaucerSwap V2 (Hedera testnet), built with SaucerSwap's own
 * factory and position manager. HBAR against DUSD, the drill dollar: a fixed-supply HTS token we
 * issue and nobody else holds, so no one outside the drills can trade against the pool or arbitrage
 * it. It opens at the real HBAR price, read from SaucerSwap's mainnet HBAR/USDC pool.
 *
 *   npm run drill-pool
 *   npm run drill-pool -- deepen     # once: a second full-range position, doubling the depth (DECISIONS 033)
 *
 * Every step is idempotent: re-running reuses the token, the pool and the positions it finds.
 * Writes contracts/deployments/drill-pool.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_ROOT, createLogger, hashscanTx, loadEnv, operatorEnv, testnetClient } from "@doomsday/shared";
import { AccountId, TokenAssociateTransaction, TokenCreateTransaction, TokenId, TokenSupplyType } from "@hiero-ledger/sdk";
import {
  type Address,
  type Hex,
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  getAddress,
  http,
  isAddressEqual,
  parseAbi,
  parseEventLogs,
  zeroAddress,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";

// SaucerSwap V2, Hedera testnet (docs.saucerswap.finance/developers/contracts).
const FACTORY = "0x00000000000000000000000000000000001243ee" as const; // 0.0.1197038
const POSITION_MANAGER = "0x000000000000000000000000000000000013f618" as const; // 0.0.1308184
const LP_NFT = "0.0.1310436";
const WHBAR = "0x0000000000000000000000000000000000003aD2" as const; // the WHBAR token, 0.0.15058
const FEE = 1500; // 0.15%, the tier SaucerSwap's own mainnet HBAR/USDC pool uses
const TICK_SPACING = 30;
// The price reference: SaucerSwap V2 HBAR/USDC (0.15%) on mainnet, 0.0.3964804. USDC is token0.
const MAINNET_RPC = "https://mainnet.hashio.io/api";
const MAINNET_POOL = "0xC5B707348dA504E9Be1bD4E21525459830e7B11d" as const;

const DUSD_SUPPLY = 1_000_000_000_000n; // 1,000,000 DUSD at 6 decimals, all of it minted now
const LIQUIDITY_HBAR = 150n; // HBAR side of the position; DUSD is matched at the opening price
const TINYBARS = 100_000_000n;
const WEIBARS_PER_TINYBAR = 10_000_000_000n; // the JSON-RPC relay takes value in 18 decimals
const Q96 = 2n ** 96n;
const MAX_TICK = 887_272;

const log = createLogger("drill-pool");
const env = loadEnv(operatorEnv);
const OUT = resolve(REPO_ROOT, "contracts/deployments/drill-pool.json");

const transport = http(process.env.HEDERA_JSON_RPC ?? "https://testnet.hashio.io/api");
const client = createPublicClient({ chain: hederaTestnet, transport });
const operator = privateKeyToAccount(`0x${env.HEDERA_PRIVATE_KEY_HEX}`);
const wallet = createWalletClient({ account: operator, chain: hederaTestnet, transport });
const hedera = testnetClient(env.HEDERA_ACCOUNT_ID, env.HEDERA_PRIVATE_KEY_HEX);

const factoryAbi = parseAbi([
  "function getPool(address,address,uint24) view returns (address)",
  "function poolCreateFee() view returns (uint256)",
  "function mintFee() view returns (uint256)",
]);
const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
]);
const managerAbi = parseAbi([
  "function createAndInitializePoolIfNecessary(address token0, address token1, uint24 fee, uint160 sqrtPriceX96) payable returns (address pool)",
  "struct MintParams { address token0; address token1; uint24 fee; int24 tickLower; int24 tickUpper; uint256 amount0Desired; uint256 amount1Desired; uint256 amount0Min; uint256 amount1Min; address recipient; uint256 deadline; }",
  "function mint(MintParams params) payable returns (uint256 tokenSN, uint128 liquidity, uint256 amount0, uint256 amount1)",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
  "function refundETH() payable",
  "event IncreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)",
]);
const erc20Abi = parseAbi([
  "function approve(address,uint256) returns (bool)",
  "function allowance(address,address) view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
]);

interface Record {
  network: "hedera-testnet";
  label: string;
  dusd: { tokenId: string; address: Address; decimals: 6; supply: string; createTx: string };
  pool?: { address: Address; contractId: string; fee: number; token0: Address; token1: Address; createTx: string };
  opening?: { usdPerHbar: number; sqrtPriceX96: string; mainnetReference: Address; readAt: string };
  position?: Position;
  /** The second position, as deep as the pool was when it was added (`deepen`). */
  deepened?: Position & { poolWhbarBefore: string };
}

interface Position {
  tokenSN: string;
  liquidity: string;
  whbar: string;
  dusd: string;
  tickLower: number;
  tickUpper: number;
  mintTx: string;
}

const save = (r: Record) => writeFileSync(OUT, `${JSON.stringify(r, null, 2)}\n`);

/** Fixed supply, no admin, supply, freeze, KYC, wipe, pause or fee keys: nobody can change it later. */
async function ensureDusd(): Promise<Record> {
  if (existsSync(OUT)) return JSON.parse(readFileSync(OUT, "utf8")) as Record;
  const response = await new TokenCreateTransaction()
    .setTokenName("Doomsday Drill Dollar")
    .setTokenSymbol("DUSD")
    .setDecimals(6)
    .setInitialSupply(DUSD_SUPPLY)
    .setSupplyType(TokenSupplyType.Finite)
    .setMaxSupply(DUSD_SUPPLY)
    .setTreasuryAccountId(AccountId.fromString(env.HEDERA_ACCOUNT_ID))
    .setTokenMemo("Doomsday drill dollar: testnet drills only, no value")
    .execute(hedera);
  const receipt = await response.getReceipt(hedera);
  const tokenId = receipt.tokenId!;
  const record: Record = {
    network: "hedera-testnet",
    label: "Doomsday drill pool: HBAR/DUSD on SaucerSwap V2, testnet drills only",
    dusd: {
      tokenId: tokenId.toString(),
      address: getAddress(`0x${tokenId.toEvmAddress().replace(/^0x/, "")}`),
      decimals: 6,
      supply: DUSD_SUPPLY.toString(),
      createTx: response.transactionId.toString(),
    },
  };
  save(record);
  log.info("DUSD created", { token: record.dusd.tokenId, tx: hashscanTx(record.dusd.createTx) });
  return record;
}

/** The pool's opening price, from mainnet: our pool holds the same pair, priced the same way. */
async function openingPrice(token0: Address): Promise<{ sqrtPriceX96: bigint; usdPerHbar: number }> {
  const mainnet = createPublicClient({ transport: http(MAINNET_RPC) });
  const [mainnetSqrt] = await mainnet.readContract({ address: MAINNET_POOL, abi: poolAbi, functionName: "slot0" });
  // Mainnet: token0 USDC, token1 WHBAR, so the price is WHBAR per USDC (raw units). Ours is the same
  // when DUSD sorts first, and the inverse when WHBAR does.
  const sqrtPriceX96 = isAddressEqual(token0, WHBAR) ? (Q96 * Q96) / mainnetSqrt : mainnetSqrt;
  const whbarPerUsdcRaw = Number(mainnetSqrt) ** 2 / 2 ** 192;
  return { sqrtPriceX96, usdPerHbar: 100 / whbarPerUsdcRaw }; // 1e8 raw WHBAR per HBAR / 1e6 raw per USD
}

async function tinycentsToWeibars(tinycents: bigint): Promise<bigint> {
  const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/network/exchangerate`);
  const { current_rate: r } = (await res.json()) as { current_rate: { cent_equivalent: number; hbar_equivalent: number } };
  return ((tinycents * BigInt(r.hbar_equivalent)) / BigInt(r.cent_equivalent)) * WEIBARS_PER_TINYBAR;
}

async function send(label: string, req: { to: Address; data: Hex; value?: bigint; gas: bigint }): Promise<{ hash: Hex; logs: never[] }> {
  const hash = await wallet.sendTransaction({ ...req, account: operator, chain: hederaTestnet });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${hashscanTx(hash)}`);
  log.info(label, { gasUsed: receipt.gasUsed, tx: hashscanTx(hash) });
  return { hash, logs: receipt.logs as never[] };
}

/**
 * Finds the least HBAR the pool creation accepts by simulating it, so nothing is overpaid into a
 * contract whose source isn't published. Starts from the factory's own fee at today's rate.
 */
async function creationValue(call: Hex): Promise<bigint> {
  const fee = await client.readContract({ address: FACTORY, abi: factoryAbi, functionName: "poolCreateFee" });
  const base = await tinycentsToWeibars(fee);
  for (const pct of [100n, 101n, 103n, 110n]) {
    const value = (base * pct) / 100n;
    try {
      await client.call({ account: operator.address, to: POSITION_MANAGER, data: call, value });
      return value;
    } catch {
      log.info("creation simulation refused", { hbar: Number(value / WEIBARS_PER_TINYBAR) / 1e8 });
    }
  }
  throw new Error("pool creation simulation failed at up to 110% of the factory fee");
}

async function ensurePool(record: Record): Promise<Record> {
  const dusd = record.dusd.address;
  const [token0, token1] = BigInt(dusd) < BigInt(WHBAR) ? [dusd, WHBAR] : [WHBAR, dusd];
  const existing = await client.readContract({ address: FACTORY, abi: factoryAbi, functionName: "getPool", args: [token0, token1, FEE] });
  if (existing !== zeroAddress && record.pool) return record;

  const { sqrtPriceX96, usdPerHbar } = await openingPrice(token0);
  log.info("opening price from mainnet", { usdPerHbar: usdPerHbar.toFixed(5) });

  let createTx = "";
  if (existing === zeroAddress) {
    const create = encodeFunctionData({
      abi: managerAbi,
      functionName: "createAndInitializePoolIfNecessary",
      args: [token0, token1, FEE, sqrtPriceX96],
    });
    const refund = encodeFunctionData({ abi: managerAbi, functionName: "refundETH" });
    const call = encodeFunctionData({ abi: managerAbi, functionName: "multicall", args: [[create, refund]] });
    const value = await creationValue(call);
    const gas = await client.estimateGas({ account: operator.address, to: POSITION_MANAGER, data: call, value });
    createTx = (await send("create and initialise the pool", { to: POSITION_MANAGER, data: call, value, gas: (gas * 12n) / 10n })).hash;
  }

  const pool = await client.readContract({ address: FACTORY, abi: factoryAbi, functionName: "getPool", args: [token0, token1, FEE] });
  const info = (await (await fetch(`${env.HEDERA_MIRROR}/api/v1/contracts/${pool}`)).json()) as { contract_id: string };
  record.pool = { address: pool, contractId: info.contract_id, fee: FEE, token0, token1, createTx: createTx || "existing" };
  record.opening = { usdPerHbar, sqrtPriceX96: sqrtPriceX96.toString(), mainnetReference: MAINNET_POOL, readAt: new Date().toISOString() };
  save(record);
  return record;
}

async function ensureLpNftAssociation(): Promise<void> {
  const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/accounts/${env.HEDERA_ACCOUNT_ID}/tokens?token.id=${LP_NFT}`);
  const { tokens } = (await res.json()) as { tokens: unknown[] };
  if (tokens.length > 0) return;
  const tx = await new TokenAssociateTransaction()
    .setAccountId(AccountId.fromString(env.HEDERA_ACCOUNT_ID))
    .setTokenIds([TokenId.fromString(LP_NFT)])
    .execute(hedera);
  await tx.getReceipt(hedera);
  log.info("operator associated with the LP NFT", { tx: hashscanTx(tx.transactionId.toString()) });
}

/** One full-range position: the pool can't run out of liquidity at any price, which a collapse needs. */
async function ensurePosition(record: Record): Promise<Record> {
  if (record.position) return record;
  await ensureLpNftAssociation();
  record.position = await mintFullRange(record, LIQUIDITY_HBAR * TINYBARS, "mint the full-range position");
  save(record);
  return record;
}

/**
 * A second full-range position holding as much HBAR as the pool does now, so the pool is twice as
 * deep. With $14 in it, the first agent's $0.80 sell moved the price 11.5% in the 5 Dec 22:49 UTC
 * Mirage, past the agents' 10% price trigger. Twice, not more: each step deeper makes the Collapse
 * drill dump more HBAR for the same fall (drills/src/collapse.ts).
 */
async function deepen(record: Record): Promise<Record> {
  if (record.deepened) return record;
  const pool = record.pool!;
  const poolWhbar = await client.readContract({ address: WHBAR, abi: erc20Abi, functionName: "balanceOf", args: [pool.address] });
  const position = await mintFullRange(record, poolWhbar, "mint a second full-range position, doubling the depth");
  record.deepened = { ...position, poolWhbarBefore: poolWhbar.toString() };
  save(record);
  return record;
}

async function mintFullRange(record: Record, whbar: bigint, what: string): Promise<Position> {
  const pool = record.pool!;
  const [sqrtPriceX96] = await client.readContract({ address: pool.address, abi: poolAbi, functionName: "slot0" });
  // Full range holds the two sides at the spot ratio: DUSD = WHBAR * price (raw units).
  const priceNum = sqrtPriceX96 * sqrtPriceX96;
  const whbarFirst = isAddressEqual(pool.token0, WHBAR);
  const dusd = whbarFirst ? (whbar * priceNum) / (Q96 * Q96) : (whbar * Q96 * Q96) / priceNum;
  const [amount0, amount1] = whbarFirst ? [whbar, dusd] : [dusd, whbar];
  const tick = Math.floor(MAX_TICK / TICK_SPACING) * TICK_SPACING;

  const allowance = await client.readContract({ address: record.dusd.address, abi: erc20Abi, functionName: "allowance", args: [operator.address, POSITION_MANAGER] });
  if (allowance < dusd) {
    await send("approve DUSD to the position manager", {
      to: record.dusd.address,
      data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [POSITION_MANAGER, dusd] }),
      gas: 1_000_000n,
    });
  }

  const mint = encodeFunctionData({
    abi: managerAbi,
    functionName: "mint",
    args: [
      {
        token0: pool.token0,
        token1: pool.token1,
        fee: FEE,
        tickLower: -tick,
        tickUpper: tick,
        amount0Desired: amount0,
        amount1Desired: amount1,
        amount0Min: (amount0 * 97n) / 100n,
        amount1Min: (amount1 * 97n) / 100n,
        recipient: operator.address,
        deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
      },
    ],
  });
  const refund = encodeFunctionData({ abi: managerAbi, functionName: "refundETH" });
  const mintFee = await client.readContract({ address: FACTORY, abi: factoryAbi, functionName: "mintFee" });
  // The HBAR side plus the position fee, with 2% on the fee for rate drift; refundETH returns the rest.
  const value = whbar * WEIBARS_PER_TINYBAR + ((await tinycentsToWeibars(mintFee)) * 102n) / 100n;
  const { hash, logs } = await send(what, {
    to: POSITION_MANAGER,
    data: encodeFunctionData({ abi: managerAbi, functionName: "multicall", args: [[mint, refund]] }),
    value,
    gas: 1_500_000n,
  });
  const added = parseEventLogs({ abi: managerAbi, logs, eventName: "IncreaseLiquidity" })[0];
  if (!added) throw new Error(`no IncreaseLiquidity in ${hash}`);
  return {
    tokenSN: added.args.tokenId.toString(),
    liquidity: added.args.liquidity.toString(),
    whbar: (whbarFirst ? added.args.amount0 : added.args.amount1).toString(),
    dusd: (whbarFirst ? added.args.amount1 : added.args.amount0).toString(),
    tickLower: -tick,
    tickUpper: tick,
    mintTx: hash,
  };
}

async function main(): Promise<void> {
  let record = await ensureDusd();
  record = await ensurePool(record);
  record = await ensurePosition(record);
  if (process.argv[2] === "deepen") record = await deepen(record);
  const liquidity = await client.readContract({ address: record.pool!.address, abi: poolAbi, functionName: "liquidity" });
  log.info("drill pool ready", {
    pool: record.pool!.contractId,
    dusd: record.dusd.tokenId,
    usdPerHbar: record.opening?.usdPerHbar.toFixed(5),
    liquidity,
    file: OUT,
  });
}

main()
  .catch((err: unknown) => {
    log.error("drill pool failed", { error: err instanceof Error ? err.message : String(err) });
    process.exitCode = 1;
  })
  .finally(() => hedera.close());
