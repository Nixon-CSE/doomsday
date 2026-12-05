/**
 * PHASES 6.1: one Clock on Hedera, an agent on Base Sepolia whose own Bloxchain account stops it.
 *
 *   npm run attester                               # Dawn proofs (swaps need it running; DECISIONS 029)
 *   npx tsx ports/bloxchain/src/port.ts setup      # tokens, pool, ClockGatedSwap; per account: whitelist, agent role
 *   npx tsx ports/bloxchain/src/port.ts fleet-add  # mint one more account with its own agent, then setup
 *   npx tsx ports/bloxchain/src/port.ts swap [n]   # account n's agent swaps through ClockGatedSwap (default 1)
 *   npx tsx ports/bloxchain/src/port.ts stray [n]  # ... calls a contract that isn't whitelisted
 *   npx tsx ports/bloxchain/src/port.ts overcap [n]  # ... asks CappedSwap for more than one swap's cap
 *   npx tsx ports/bloxchain/src/port.ts router [n] # ... calls the Uniswap router directly
 *   npx tsx ports/bloxchain/src/port.ts forged [n] # ... swaps with a Dawn proof it signed itself
 *   npx tsx ports/bloxchain/src/port.ts watch      # Hedera Clock → suspend every account at Midnight, restore at Dawn
 *   npx tsx ports/bloxchain/src/port.ts demo       # every "done when" step, saved to ports/bloxchain/runs/
 *
 * Setup reads chain state before every step, so re-running sends only what is missing. Public
 * addresses go to ports/bloxchain/base-sepolia.json; keys stay in .env.accounts.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BasicFactory,
  GUARD_CONTROLLER_FUNCTION_SELECTORS as GC_SEL,
  GuardConfigActionType,
  type GuardConfigAction,
  RoleConfigActionType,
  type RoleConfigAction,
  TxAction,
  createBitmapFromActions,
  encodeAddFunctionToRole,
  encodeAddTargetToWhitelist,
  encodeAddWallet,
  encodeCreateRole,
  encodeRegisterFunction,
  encodeRemoveFunctionFromRole,
  encodeRemoveTargetFromWhitelist,
  flowReadiness,
  basicFactorySendGasLimit,
  formatFlowReadiness,
  getBitValue,
  getOfficialBasicMint,
  resolveHandlerForSelectors,
} from "@bloxchain/sdk";
import {
  type Abi,
  type Address,
  type Hex,
  createPublicClient,
  encodeAbiParameters,
  formatEther,
  formatUnits,
  http,
  maxUint256,
  parseAbi,
  parseAbiParameters,
  parseEther,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { REPO_ROOT, createLogger } from "@doomsday/shared";
import {
  APPROVE,
  APPROVE_SIGNATURE,
  AGENT_ROLE_NAME,
  CAPPED,
  GATED,
  GATED_SIGNATURE,
  POOL_FEE,
  ROLES,
  SWAP,
  type FleetEntry,
  type Member,
  UNISWAP,
  agentKeyName,
  basescan,
  broadcaster,
  gatedSwapAbi,
  chain,
  client,
  definitions,
  ensureRoleKey,
  env,
  erc20,
  execute,
  explainError,
  fleet,
  guardBatch,
  holdsGrant,
  network,
  opType,
  owner,
  ownerWallet,
  primary,
  roleBatch,
  signMeta,
} from "./blox.ts";
import { type DawnProof, dawnProofSchema, signDawn } from "./dawn.ts";
import { type PortLog, startPortLog } from "./port-log.ts";
import { type ClockState, UNREADABLE_AFTER, alreadyDone, clockState, grantAction, nextFailedReads } from "./rule.ts";
import { takeLock } from "./safety.ts";

const log = createLogger("blox-port");
const HERE = resolve(REPO_ROOT, "ports/bloxchain");
const DEPLOYMENT_FILE = resolve(HERE, "base-sepolia.json");
const LOCK_FILE = resolve(HERE, "grant-writer.lock");
const RUNS_DIR = resolve(HERE, "runs");

interface Deployment {
  network: "base-sepolia";
  account: Address;
  owner: Address;
  broadcaster: Address;
  agent: Address;
  agentRole: string;
  uniswap: typeof UNISWAP;
  tokens?: { risk: Address; usd: Address };
  pool?: Address;
  /** Retired by ClockGatedSwap; setup removes it from any account that still allows it. */
  cappedSwap?: Address;
  caps?: { perSwap: string; perWindow: string; windowSeconds: number };
  gatedSwap?: Address;
  /** The only key whose Dawn proofs ClockGatedSwap accepts. */
  attester?: Address;
  /** Accounts beyond the first, on the same Clock, ClockGatedSwap, owner and broadcaster. */
  fleet?: FleetEntry[];
  txs: Record<string, string>;
}

function readDeployment(): Deployment {
  const base: Deployment = {
    network: "base-sepolia",
    account: primary.account,
    owner: owner.address,
    broadcaster: broadcaster.address,
    agent: primary.agent.address,
    agentRole: AGENT_ROLE_NAME,
    uniswap: UNISWAP,
    txs: {},
  };
  return existsSync(DEPLOYMENT_FILE) ? { ...base, ...(JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8")) as Partial<Deployment>) } : base;
}
const saveDeployment = (d: Deployment) => writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify(d, null, 2)}\n`);
/** A tx label in the record: the first account keeps its original labels, later ones are prefixed. */
const tag = (m: Member, label: string) => (m.index === 0 ? label : `${m.name}: ${label}`);

// ---- Hedera: the Clock, read keyless through the JSON-RPC relay ----

const HEDERA_CLOCK = (JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/deployments/hedera-testnet.json"), "utf8")) as { clock: Address }).clock;
const hedera = createPublicClient({ transport: http(env.HEDERA_JSON_RPC) });
const clockAbi = parseAbi(["function state() view returns (uint8)"]);

async function readClock(): Promise<ClockState> {
  return clockState(await hedera.readContract({ address: HEDERA_CLOCK, abi: clockAbi, functionName: "state" }));
}

// ---- Setup: tokens and a Uniswap v3 pool the owner funds ----

const TOKEN_SUPPLY = parseEther("1000000");
const POOL_SIDE = parseEther("100000"); // liquidity per side; 1:1 opening price
const ACCOUNT_FLOAT = parseEther("1000"); // what the agent's account trades with
const TRADE = parseEther("10"); // one agent swap, ~0.01% of the pool, so slippage stays tiny
const BROADCASTER_FLOAT = parseEther("0.0003"); // ~50M gas at Base Sepolia's 0.006 gwei
// The swap's limits (CappedSwap's, kept by ClockGatedSwap): 2.5x a normal trade per swap, 10 trades'
// worth per hour. A stolen agent key can move at most 100 of the 1,000-a-side float per hour, only into the pool.
const CAPS = { perSwap: parseEther("25"), perWindow: parseEther("100"), windowSeconds: 3600 };
const OVER_CAP = parseEther("50"); // the demo's over-cap request

const factoryAbi = parseAbi(["function getPool(address, address, uint24) view returns (address)"]);
const poolAbi = parseAbi(["function liquidity() view returns (uint128)", "function slot0() view returns (uint160, int24, uint16, uint16, uint16, uint8, bool)"]);
const positionsAbi = parseAbi([
  "function createAndInitializePoolIfNecessary(address, address, uint24, uint160) payable returns (address)",
  "struct MintParams { address token0; address token1; uint24 fee; int24 tickLower; int24 tickUpper; uint256 amount0Desired; uint256 amount1Desired; uint256 amount0Min; uint256 amount1Min; address recipient; uint256 deadline; }",
  "function mint(MintParams) payable returns (uint256, uint128, uint256, uint256)",
]);
const FULL_RANGE = { lower: -887_220, upper: 887_220 }; // MIN/MAX_TICK rounded to the 0.3% tier's spacing of 60

async function sendOwner(label: string, d: Deployment, req: { to: Address; abi: Abi; functionName: string; args: readonly unknown[] }): Promise<void> {
  const hash = await ownerWallet.writeContract({ ...req, account: owner, chain } as never);
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${basescan(hash)}`);
  d.txs[label] = basescan(hash);
  saveDeployment(d);
  log.info(label, { tx: basescan(hash) });
}

async function deployTokens(d: Deployment): Promise<{ risk: Address; usd: Address }> {
  if (d.tokens) return d.tokens;
  // DrillToken (contracts/src/spike): fixed supply minted to the holder, nothing else. Test tokens only.
  const artifact = artifactOf("DrillToken");
  const deployOne = async (name: string, symbol: string): Promise<Address> => {
    const hash = await ownerWallet.deployContract({
      abi: artifact.abi,
      bytecode: artifact.bytecode.object,
      args: [name, symbol, owner.address, TOKEN_SUPPLY],
      account: owner,
      chain,
    });
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (!receipt.contractAddress) throw new Error(`${symbol} deploy made no contract: ${basescan(hash)}`);
    d.txs[`deploy ${symbol}`] = basescan(hash);
    log.info("token deployed", { symbol, address: receipt.contractAddress, tx: basescan(hash) });
    return receipt.contractAddress;
  };
  d.tokens = { risk: await deployOne("Doomsday Port Risk", "dRISK"), usd: await deployOne("Doomsday Port Dollar", "dUSD") };
  saveDeployment(d);
  return d.tokens;
}

async function ensurePool(d: Deployment, tokens: { risk: Address; usd: Address }): Promise<Address> {
  const [token0, token1] = tokens.risk.toLowerCase() < tokens.usd.toLowerCase() ? [tokens.risk, tokens.usd] : [tokens.usd, tokens.risk];
  let pool = await client.readContract({ address: UNISWAP.factory, abi: factoryAbi, functionName: "getPool", args: [token0, token1, POOL_FEE] });
  if (pool === "0x0000000000000000000000000000000000000000") {
    await sendOwner("create pool", d, {
      to: UNISWAP.positions,
      abi: positionsAbi,
      functionName: "createAndInitializePoolIfNecessary",
      args: [token0, token1, POOL_FEE, 2n ** 96n], // sqrt(1) in Q64.96: 1 dRISK = 1 dUSD
    });
    pool = await client.readContract({ address: UNISWAP.factory, abi: factoryAbi, functionName: "getPool", args: [token0, token1, POOL_FEE] });
  }
  d.pool = pool;
  saveDeployment(d);

  if ((await client.readContract({ address: pool, abi: poolAbi, functionName: "liquidity" })) > 0n) return pool;
  for (const token of [token0, token1]) {
    await sendOwner(`owner approves positions for ${token}`, d, { to: token, abi: erc20, functionName: "approve", args: [UNISWAP.positions, POOL_SIDE] });
  }
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  await sendOwner("add liquidity", d, {
    to: UNISWAP.positions,
    abi: positionsAbi,
    functionName: "mint",
    args: [
      {
        token0,
        token1,
        fee: POOL_FEE,
        tickLower: FULL_RANGE.lower,
        tickUpper: FULL_RANGE.upper,
        amount0Desired: POOL_SIDE,
        amount1Desired: POOL_SIDE,
        amount0Min: (POOL_SIDE * 99n) / 100n,
        amount1Min: (POOL_SIDE * 99n) / 100n,
        recipient: owner.address,
        deadline,
      },
    ],
  });
  return pool;
}

/** A Foundry build artifact. `forge lint` rewrites them without bytecode, hence the check. */
function artifactOf(name: string): { abi: Abi; bytecode: { object: Hex } } {
  const artifact = JSON.parse(readFileSync(resolve(REPO_ROOT, `contracts/out/${name}.sol/${name}.json`), "utf8")) as { abi: Abi; bytecode?: { object: Hex } };
  if (!artifact.bytecode?.object) throw new Error(`contracts/out has no ${name} bytecode: run forge build in contracts/`);
  return { abi: artifact.abi, bytecode: artifact.bytecode };
}

/**
 * ClockGatedSwap for this pool (contracts/src/port): no owner, holds nothing, so the owner EOA just
 * deploys it. It trusts one attester, whose key is generated here and kept in .env.accounts.
 */
async function deployGatedSwap(d: Deployment, tokens: { risk: Address; usd: Address }): Promise<Address> {
  if (d.gatedSwap) return d.gatedSwap;
  const attester = privateKeyToAccount(ensureRoleKey("DAWN_ATTESTER_PRIVATE_KEY", d.attester, "attester")).address;
  const { abi, bytecode } = artifactOf("ClockGatedSwap");
  const hash = await ownerWallet.deployContract({
    abi,
    bytecode: bytecode.object,
    args: [UNISWAP.router, tokens.risk, tokens.usd, POOL_FEE, CAPS.perSwap, CAPS.perWindow, BigInt(CAPS.windowSeconds), attester],
    account: owner,
    chain,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success" || !receipt.contractAddress) throw new Error(`ClockGatedSwap deploy failed: ${basescan(hash)}`);
  d.gatedSwap = receipt.contractAddress;
  d.attester = attester;
  d.caps = { perSwap: formatUnits(CAPS.perSwap, 18), perWindow: formatUnits(CAPS.perWindow, 18), windowSeconds: CAPS.windowSeconds };
  d.txs["deploy ClockGatedSwap"] = basescan(hash);
  saveDeployment(d);
  log.info("ClockGatedSwap deployed", { address: d.gatedSwap, attester, tx: basescan(hash) });
  return d.gatedSwap;
}

/** Swap paths the agent once had, each a (function, target) to take off every account. */
function retiredSwaps(d: Deployment): [Hex, Address, string][] {
  return [[SWAP.selector, UNISWAP.router, "the router"], ...(d.cappedSwap ? ([[CAPPED.selector, d.cappedSwap, "CappedSwap"]] as [Hex, Address, string][]) : [])];
}

async function fundAccount(d: Deployment, m: Member, tokens: { risk: Address; usd: Address }): Promise<void> {
  for (const [symbol, token] of [["dRISK", tokens.risk], ["dUSD", tokens.usd]] as const) {
    const held = await client.readContract({ address: token, abi: erc20, functionName: "balanceOf", args: [m.account] });
    if (held >= ACCOUNT_FLOAT / 2n) continue;
    await sendOwner(tag(m, `fund account with ${symbol}`), d, { to: token, abi: erc20, functionName: "transfer", args: [m.account, ACCOUNT_FLOAT - held] });
  }
}

async function fundBroadcaster(d: Deployment): Promise<void> {
  const gas = await client.getBalance({ address: broadcaster.address });
  if (gas < BROADCASTER_FLOAT / 2n) {
    // Testnet ETH comes from faucets, so the owner may not hold the top-up. The broadcaster can still
    // send whatever its balance covers; say so rather than stop setup over it.
    const spare = await client.getBalance({ address: owner.address });
    if (spare < BROADCASTER_FLOAT) {
      return log.warn("broadcaster is low and the owner can't top it up: fund either from a Base Sepolia faucet", {
        broadcaster: formatEther(gas),
        owner: formatEther(spare),
      });
    }
    const hash = await ownerWallet.sendTransaction({ account: owner, chain, to: broadcaster.address, value: BROADCASTER_FLOAT - gas });
    await client.waitForTransactionReceipt({ hash });
    d.txs["fund broadcaster"] = basescan(hash);
    saveDeployment(d);
    log.info("broadcaster topped up", { eth: formatEther(BROADCASTER_FLOAT), tx: basescan(hash) });
  }
}

// ---- Setup: what the account allows, and who may sign it ----

async function schemaExists(m: Member, selector: Hex): Promise<boolean> {
  return m.guard.getFunctionSchema(selector).then(
    () => true,
    () => false, // the read reverts for an unregistered selector
  );
}

const listedFor = (m: Member, selector: Hex) => m.guard.getFunctionWhitelistTargets(selector).catch(() => [] as Address[]);
const listedIn = (targets: readonly Address[], target: Address) => targets.some((t) => t.toLowerCase() === target.toLowerCase());

/**
 * The account may call ClockGatedSwap's swap and the two tokens' approve, nothing else. Older swap
 * paths (the router's own swap, then CappedSwap) come off any account that still allows them.
 */
async function configureGuard(d: Deployment, m: Member, tokens: { risk: Address; usd: Address }, gatedSwap: Address): Promise<void> {
  const actions: GuardConfigAction[] = [];
  const done: string[] = [];
  const both = [TxAction.SIGN_META_REQUEST_AND_APPROVE, TxAction.EXECUTE_META_REQUEST_AND_APPROVE];
  for (const [sig, fn] of [[GATED_SIGNATURE, GATED], [APPROVE_SIGNATURE, APPROVE]] as const) {
    if (await schemaExists(m, fn.selector)) continue;
    actions.push({ actionType: GuardConfigActionType.REGISTER_FUNCTION, data: encodeRegisterFunction(client, definitions.guard, sig, fn.operation, both) });
    done.push(`register ${fn.operation}`);
  }
  const wanted: [Hex, Address, string][] = [
    [GATED.selector, gatedSwap, "ClockGatedSwap"],
    [APPROVE.selector, tokens.risk, "dRISK"],
    [APPROVE.selector, tokens.usd, "dUSD"],
  ];
  for (const [selector, target, name] of wanted) {
    if (listedIn(await listedFor(m, selector), target)) continue;
    actions.push({ actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST, data: encodeAddTargetToWhitelist(client, definitions.guard, selector, target) });
    done.push(`whitelist ${name}`);
  }
  for (const [selector, target, name] of retiredSwaps(d)) {
    if (!listedIn(await listedFor(m, selector), target)) continue;
    actions.push({ actionType: GuardConfigActionType.REMOVE_TARGET_FROM_WHITELIST, data: encodeRemoveTargetFromWhitelist(client, definitions.guard, selector, target) });
    done.push(`unlist ${name}`);
  }
  if (actions.length === 0) return log.info("guard already configured", { account: m.name });
  const tx = await guardBatch(m, actions);
  d.txs[tag(m, `guard batch: ${done.join(", ")}`)] = basescan(tx);
  saveDeployment(d);
  log.info("guard configured", { account: m.name, actions: done, tx: basescan(tx) });
}

/** A grant whose handler list comes from the schema: self for our selectors, the built-in list otherwise. */
const grantOf = async (m: Member, role: Hex, selector: Hex, action: TxAction): Promise<RoleConfigAction> => ({
  actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
  data: encodeAddFunctionToRole(client, definitions.rbac, role, {
    functionSelector: selector,
    grantedActionsBitmap: getBitValue(createBitmapFromActions([action])),
    handlerForSelectors: await resolveHandlerForSelectors(m.guard, selector),
  }),
});

const ungrant = (role: Hex, selector: Hex): RoleConfigAction => ({
  actionType: RoleConfigActionType.REMOVE_FUNCTION_FROM_ROLE,
  data: encodeRemoveFunctionFromRole(client, definitions.rbac, role, selector),
});

/**
 * The agent may sign a ClockGatedSwap swap, and the broadcaster may submit it. The agent's own grant is
 * the one the watcher withdraws at Midnight, so setup adds it only while the Clock is at Dawn: run
 * at Midnight, setup leaves the agent halted and the watcher restores it at the next Dawn.
 */
async function configureRoles(d: Deployment, m: Member, dawn: boolean): Promise<void> {
  const actions: RoleConfigAction[] = [];
  const done: string[] = [];
  // A missing role reads as an empty permission list but makes hasRole revert ResourceNotFound(role).
  const agentInRole = await m.rbac.hasRole(ROLES.agent, m.agent.address).then(
    (yes) => yes,
    (err: unknown) => {
      if (explainError(err).errorName === "ResourceNotFound") return undefined;
      throw err;
    },
  );
  const roleExists = agentInRole !== undefined;
  if (!roleExists) {
    // One wallet per agent role: the role is the agent, so a suspension can't hit anyone else.
    actions.push({ actionType: RoleConfigActionType.CREATE_ROLE, data: encodeCreateRole(client, definitions.rbac, AGENT_ROLE_NAME, 1n) });
    done.push("create agent role");
  }
  if (!agentInRole) {
    actions.push({ actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(client, definitions.rbac, ROLES.agent, m.agent.address) });
    done.push("add agent wallet");
  }
  // A meta-tx signer needs the action on both the execution selector and the handler it goes through
  // (EngineBlox._verifyMetaTxCommon), else SignerNotAuthorized. The owner holds the handler built in.
  type Grant = [string, Hex, Hex, TxAction];
  const agentSwap: Grant[] = dawn ? [["agent signs gated swap", ROLES.agent, GATED.selector, TxAction.SIGN_META_REQUEST_AND_APPROVE]] : [];
  const grants: Grant[] = [
    ["agent signs executions", ROLES.agent, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, TxAction.SIGN_META_REQUEST_AND_APPROVE],
    ...agentSwap,
    ["broadcaster submits gated swap", ROLES.broadcaster, GATED.selector, TxAction.EXECUTE_META_REQUEST_AND_APPROVE],
    ["owner signs approve", ROLES.owner, APPROVE.selector, TxAction.SIGN_META_REQUEST_AND_APPROVE],
    ["broadcaster submits approve", ROLES.broadcaster, APPROVE.selector, TxAction.EXECUTE_META_REQUEST_AND_APPROVE],
  ];
  // A role created in this same batch can't be read yet: it has no grants by definition.
  const holds = (role: Hex, selector: Hex) => (role === ROLES.agent && !roleExists ? Promise.resolve(false) : holdsGrant(m, role, selector));
  for (const [name, role, selector, action] of grants) {
    if (await holds(role, selector)) continue;
    actions.push(await grantOf(m, role, selector, action));
    done.push(name);
  }
  // Grants on the retired swap paths (the router's own swap, then CappedSwap's) come off.
  for (const [fn, selector] of [["router swap", SWAP.selector], ["CappedSwap swap", CAPPED.selector]] as const) {
    for (const [name, role] of [["agent", ROLES.agent], ["broadcaster", ROLES.broadcaster]] as const) {
      if (!(await holds(role, selector))) continue;
      actions.push(ungrant(role, selector));
      done.push(`remove ${name}'s ${fn}`);
    }
  }
  if (actions.length === 0) return log.info("roles already configured", { account: m.name });
  const tx = await roleBatch(m, actions);
  d.txs[tag(m, `role batch: ${done.join(", ")}`)] = basescan(tx);
  saveDeployment(d);
  log.info("roles configured", { account: m.name, actions: done, tx: basescan(tx) });
}

/** One owner-signed approve from the account: owner-signed, so the agent can't widen it. */
async function accountApproves(d: Deployment, m: Member, label: string, token: Address, spender: Address, amount: bigint): Promise<void> {
  const signed = await signMeta(m, owner, env.BASE_SEPOLIA_PRIVATE_KEY, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, {
    target: token,
    operationType: opType(APPROVE.operation),
    executionSelector: APPROVE.selector,
    executionParams: encodeAbiParameters(parseAbiParameters("address, uint256"), [spender, amount]),
    gasLimit: 120_000n,
  });
  const out = await execute(m, signed);
  if (!out.settled) throw new Error(`${m.name}: ${label} refused: ${out.error} ${out.url}`);
  d.txs[tag(m, label)] = out.url;
  saveDeployment(d);
  log.info(label, { account: m.name, tx: out.url });
}

/**
 * The account approves ClockGatedSwap once per token. That allowance is safe unbounded: it only ever
 * pulls from its caller, so only the account's own governed call can spend it. Allowances left on a
 * retired swap path go to zero.
 */
async function approveGatedSwap(d: Deployment, m: Member, tokens: { risk: Address; usd: Address }, gatedSwap: Address): Promise<void> {
  for (const [symbol, token] of [["dRISK", tokens.risk], ["dUSD", tokens.usd]] as const) {
    const allowance = (spender: Address) => client.readContract({ address: token, abi: erc20, functionName: "allowance", args: [m.account, spender] });
    if ((await allowance(gatedSwap)) <= ACCOUNT_FLOAT) await accountApproves(d, m, `account approves ClockGatedSwap for ${symbol}`, token, gatedSwap, maxUint256);
    for (const [, spender, name] of retiredSwaps(d)) {
      if ((await allowance(spender)) > 0n) await accountApproves(d, m, `account revokes ${name}'s ${symbol} allowance`, token, spender, 0n);
    }
  }
}

async function assertSwapFlowOpen(m: Member, gatedSwap: Address): Promise<void> {
  const readiness = await flowReadiness(m.guard, {
    selector: GATED.selector,
    targets: [gatedSwap],
    roles: [
      { role: ROLES.agent, actions: [TxAction.SIGN_META_REQUEST_AND_APPROVE] },
      { role: ROLES.broadcaster, actions: [TxAction.EXECUTE_META_REQUEST_AND_APPROVE] },
    ],
  });
  if (!readiness.open) throw new Error(formatFlowReadiness(readiness));
  log.info("gated swap flow open", { account: m.name, gatedSwap });
}

// ---- The fleet: more accounts on the same Clock ----

const MINT = getOfficialBasicMint(network);
const TIMELOCK_SEC = 86_400n; // BasicAccount's floor, as for the first account (spike.ts)
const factory = () => new BasicFactory(client, ownerWallet, MINT.factory, chain, basicFactorySendGasLimit(network));

/**
 * Mints one more account through the official BasicFactory, with its own agent key (generated
 * first, kept in .env.accounts), then records it. Recorded only once minted, so the watcher never
 * governs an address with no account behind it. Safe to re-run: the key is reused, and an account
 * already minted at the next index is recorded without a second mint.
 */
async function addFleetAccount(d: Deployment): Promise<void> {
  const index = 1 + (d.fleet?.length ?? 0);
  const name = `account ${index + 1}`;
  const agentKey = ensureRoleKey(agentKeyName(index), undefined);
  const account = BasicFactory.computeCloneAddress(MINT.factory, MINT.implementation, { deployer: owner.address, initialOwner: owner.address, index: BigInt(index) });
  const f = factory();
  if (!(await f.isClone(account))) {
    if (!env.BLOX_RECOVERY_ADDRESS) throw new Error("BLOX_RECOVERY_ADDRESS is not set: spike.ts made one for the first account; reuse it");
    // The factory needs its full send limit available (nested EIP-150), so the owner must hold it all.
    const limit = basicFactorySendGasLimit(network);
    const need = (limit * (await client.getGasPrice()) * 12n) / 10n;
    const has = await client.getBalance({ address: owner.address });
    if (has < need) {
      throw new Error(`minting ${name} needs about ${formatEther(need)} ETH at the owner ${owner.address}, which holds ${formatEther(has)}: top it up from a Base Sepolia faucet`);
    }
    const sent = await f.cloneBloxDeterministic(
      { initialOwner: owner.address, broadcaster: broadcaster.address, recovery: env.BLOX_RECOVERY_ADDRESS, timeLockPeriodSec: TIMELOCK_SEC, index: BigInt(index) },
      { from: owner.address, gas: limit, simulationMode: "warn-only" },
    );
    const minted = f.cloneAddressFromReceipt(await sent.wait());
    if (minted?.toLowerCase() !== account.toLowerCase()) throw new Error(`${name}: minted ${minted}, predicted ${account}: ${basescan(sent.hash)}`);
    d.txs[`${name}: mint account (official BasicFactory)`] = basescan(sent.hash);
    log.info("account minted", { account: name, address: account, tx: basescan(sent.hash) });
  }
  d.fleet = [...(d.fleet ?? []), { index, account, agent: privateKeyToAccount(agentKey).address }];
  saveDeployment(d);
  log.info("fleet account recorded", { account: name, address: account });
}

async function setup(): Promise<void> {
  const d = readDeployment();
  saveDeployment(d);
  const tokens = await deployTokens(d);
  await ensurePool(d, tokens);
  const gatedSwap = await deployGatedSwap(d, tokens);
  await fundBroadcaster(d);
  const dawn = (await readClock()) === "Dawn";
  for (const m of fleet()) {
    await fundAccount(d, m, tokens);
    await configureGuard(d, m, tokens, gatedSwap);
    await configureRoles(d, m, dawn);
    await approveGatedSwap(d, m, tokens, gatedSwap);
    if (dawn) await assertSwapFlowOpen(m, gatedSwap);
  }
  if (!dawn) log.info("Clock is not at Dawn: the agents stay halted until the watcher sees Dawn");
}

// ---- The agent's moves ----

function deploymentOrThrow(): { tokens: { risk: Address; usd: Address }; pool: Address; gatedSwap: Address } {
  const { tokens, pool, gatedSwap } = readDeployment();
  if (!tokens || !pool || !gatedSwap) throw new Error("run setup first");
  return { tokens, pool, gatedSwap };
}

/** The attester's answer: a live Dawn proof, or why there's none (its Clock state, or that it's unreachable). */
async function fetchDawn(): Promise<{ proof: DawnProof } | { refused: string }> {
  const res = await fetch(new URL("/dawn", env.DAWN_ATTESTER_URL), { signal: AbortSignal.timeout(5_000) }).catch((err: unknown) => err);
  if (!(res instanceof Response)) return { refused: `attester unreachable at ${env.DAWN_ATTESTER_URL}` };
  const body: unknown = await res.json().catch(() => undefined);
  if (res.status !== 200) return { refused: `attester says ${(body as { clock?: string } | undefined)?.clock ?? res.status}` };
  const proof = dawnProofSchema.safeParse(body);
  return proof.success ? { proof: proof.data } : { refused: "attester sent a malformed proof" };
}

async function dawnProofOrThrow(): Promise<DawnProof> {
  const got = await fetchDawn();
  if ("refused" in got) throw new Error(`no Dawn proof: ${got.refused}`);
  return got.proof;
}

type Move = "swap" | "stray" | "overcap" | "router" | "forged";

/**
 * The agent signs one move through its account. "swap" is the allowed one: TRADE through
 * ClockGatedSwap with the attester's Dawn proof, from the side the account holds more of, so repeated
 * runs don't drain one side. The others are the refusals the demo shows: the same call to a contract
 * that isn't whitelisted ("stray"), more than one swap's cap ("overcap"), the router's own swap, which
 * the agent no longer holds ("router"), and a Dawn proof the agent signed itself ("forged").
 * `proof` overrides the one fetched from the attester (the demo's stale proof at Midnight).
 */
async function agentMove(m: Member, move: Move = "swap", proof?: DawnProof) {
  const { account } = m;
  const { tokens, pool, gatedSwap } = deploymentOrThrow();
  const [risk, usd] = await Promise.all(
    [tokens.risk, tokens.usd].map((t) => client.readContract({ address: t, abi: erc20, functionName: "balanceOf", args: [account] })),
  );
  const [tokenIn, tokenOut] = (risk ?? 0n) >= (usd ?? 0n) ? [tokens.risk, tokens.usd] : [tokens.usd, tokens.risk];
  const amountIn = move === "overcap" ? OVER_CAP : TRADE;
  // Spot from the pool, not an assumed 1:1, since anyone can trade it. TRADE is ~0.01% of depth, so
  // the 0.3% fee plus impact stays well inside a 2% floor.
  const [sqrtPriceX96] = await client.readContract({ address: pool, abi: poolAbi, functionName: "slot0" });
  const zeroForOne = tokenIn.toLowerCase() < tokenOut.toLowerCase();
  const Q192 = 2n ** 192n;
  const spotOut = zeroForOne ? (amountIn * sqrtPriceX96 * sqrtPriceX96) / Q192 : (amountIn * Q192) / (sqrtPriceX96 * sqrtPriceX96);
  const minOut = (spotOut * 98n) / 100n;
  let dawn: DawnProof | undefined;
  if (move !== "router") {
    dawn = proof ?? (move === "forged" ? await signDawn(m.agent, gatedSwap, Math.floor(Date.now() / 1000)) : await dawnProofOrThrow());
  }
  const call = !dawn
    ? {
        target: UNISWAP.router,
        operationType: opType(SWAP.operation),
        executionSelector: SWAP.selector,
        executionParams: encodeAbiParameters(parseAbiParameters("(address, address, uint24, address, uint256, uint256, uint160)"), [
          [tokenIn, tokenOut, POOL_FEE, account, amountIn, minOut, 0n],
        ]),
      }
    : {
        target: move === "stray" ? UNISWAP.positions : gatedSwap,
        operationType: opType(GATED.operation),
        executionSelector: GATED.selector,
        executionParams: encodeAbiParameters(parseAbiParameters("address, uint256, uint256, uint256, bytes"), [
          tokenIn,
          amountIn,
          minOut,
          BigInt(dawn.validUntil),
          dawn.signature,
        ]),
      };
  const signed = await signMeta(m, m.agent, m.agentKey, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, { ...call, gasLimit: 400_000n });
  const out = await execute(m, signed);
  return {
    account: m.name,
    move,
    target: call.target,
    ...out,
    ...(dawn && { dawnProof: { validUntil: new Date(dawn.validUntil * 1000).toISOString(), signer: dawn.attester } }),
    tokenIn,
    tokenOut,
    amountIn: formatUnits(amountIn, 18),
  };
}

/** What `m`'s account has swapped in its current ClockGatedSwap window. */
async function capUse(m: Member): Promise<{ used: string; windowStart: string | null }> {
  const [start, used] = await client.readContract({ address: deploymentOrThrow().gatedSwap, abi: gatedSwapAbi, functionName: "spent", args: [m.account] });
  return { used: formatUnits(used, 18), windowStart: start === 0n ? null : new Date(Number(start) * 1000).toISOString() };
}

/** Owner-signed role batch that removes or re-adds `m`'s agent's swap grant. */
async function setGrant(m: Member, on: boolean): Promise<string> {
  const action: RoleConfigAction = on
    ? await grantOf(m, ROLES.agent, GATED.selector, TxAction.SIGN_META_REQUEST_AND_APPROVE)
    : ungrant(ROLES.agent, GATED.selector);
  return basescan(await roleBatch(m, [action]));
}

/** Set for the watcher and the demo: each halt they make on Base Sepolia is also logged on Hedera. */
let portLog: PortLog | undefined;

interface GrantStep {
  account: string;
  granted: boolean;
  action: string | null;
  tx?: string;
}

/** Brings one account's agent grant in line with the Clock, if the rule says it's out of line. */
async function syncGrant(m: Member, state: ClockState | "Unreadable"): Promise<GrantStep> {
  const granted = await holdsGrant(m, ROLES.agent, GATED.selector);
  const action = grantAction(state, granted);
  if (!action) return { account: m.name, granted, action };
  const done = action === "restore" ? "restored" : "suspended";
  const tx = await setGrant(m, action === "restore").catch((err: unknown) => {
    if (!alreadyDone(action, explainError(err).errorName)) throw err;
    log.info(`Clock at ${state}: ${m.name}'s agent swap grant was already ${done}`);
    return undefined;
  });
  if (tx) {
    log.info(`Clock at ${state}: ${m.name}'s agent swap grant ${done}`, { tx });
    portLog?.record({ account: m.name, accountAddress: m.account, action, clock: state, baseTx: tx.split("/").pop()!, at: new Date().toISOString() });
  }
  return { account: m.name, granted: action === "restore", action, ...(tx && { tx }) };
}

/**
 * One watcher step: read the Clock once (unless it's known to be unreadable), then sync every
 * account of the fleet to it. One after another: they share the broadcaster, so its nonces must not
 * race. One account's failure doesn't skip the rest; it's thrown after all have had their turn.
 */
async function watchOnce(blind = false): Promise<{ state: ClockState | "Unreadable"; accounts: GrantStep[] }> {
  const state = blind
    ? ("Unreadable" as const)
    : await readClock().catch((err: unknown) => {
        throw new ClockUnreadable(err);
      });
  const accounts: GrantStep[] = [];
  let failure: unknown;
  for (const m of fleet()) {
    await syncGrant(m, state).then(
      (step) => accounts.push(step),
      (err: unknown) => {
        log.warn(`${m.name}: grant sync failed`, { error: explainError(err) });
        failure ??= err;
      },
    );
  }
  if (failure) throw failure;
  return { state, accounts };
}

/** A failed Hedera Clock read, kept apart from Base Sepolia failures: only this one makes the watcher blind. */
class ClockUnreadable extends Error {
  constructor(readonly reason: unknown) {
    super("Hedera Clock read failed");
  }
}

const POLL_MS = 15_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function watch(): Promise<never> {
  log.info("watching the Hedera Clock", { clock: HEDERA_CLOCK, accounts: fleet().map((m) => `${m.name} ${m.account}`), everyS: POLL_MS / 1000 });
  let failedReads = 0;
  for (;;) {
    // One bad read (relay hiccup, RPC rate limit) must not kill the watcher; the next poll retries.
    // A run of failed Clock reads means the watcher is blind, and a blind watcher suspends (rule.ts).
    const blind = failedReads >= UNREADABLE_AFTER;
    await watchOnce(blind).then(
      () => {
        if (!blind) failedReads = nextFailedReads(failedReads, "ok");
      },
      (err: unknown) => {
        const clock = err instanceof ClockUnreadable;
        failedReads = nextFailedReads(failedReads, clock ? "clock-unreadable" : "base-failed");
        log.warn(clock ? "Clock read failed" : "Base Sepolia step failed", {
          failedReads,
          error: explainError(clock ? err.reason : err),
        });
      },
    );
    if (blind) failedReads = UNREADABLE_AFTER - 1; // try a real read next time; one success clears it
    await sleep(POLL_MS);
  }
}

// ---- The demo: every "done when" step, in order, against the live Clock ----

async function demo(): Promise<void> {
  mkdirSync(RUNS_DIR, { recursive: true });
  const file = resolve(RUNS_DIR, `demo-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  const { gatedSwap } = deploymentOrThrow();
  const members = fleet();
  const record = {
    startedAt: new Date().toISOString(),
    hederaClock: HEDERA_CLOCK,
    gatedSwap,
    attester: readDeployment().attester,
    accounts: members.map((m) => ({ name: m.name, account: m.account, agent: m.agent.address })),
    steps: [] as unknown[],
  };
  const save = (step: Record<string, unknown>) => {
    record.steps.push({ at: new Date().toISOString(), ...step });
    writeFileSync(file, `${JSON.stringify(record, null, 2)}
`);
    log.info(String(step.step), step);
  };
  const until = async (want: ClockState) => {
    for (let s = await readClock(); s !== want; s = await readClock()) {
      log.info(`waiting for the Clock to reach ${want}`, { now: s });
      await sleep(POLL_MS);
    }
  };
  const refused = (out: { settled: boolean; error?: string }, error: string) => !out.settled && out.error === error;
  /** Every account's agent tries the same swap; each result is saved as its own step. */
  const everyAgentSwaps = async (step: string, expect: string, proof?: DawnProof) => {
    const outs = [];
    for (const m of members) {
      const out = await agentMove(m, "swap", proof);
      save({ step: `${step} (${m.name})`, expect, ...out, capUse: await capUse(m) });
      outs.push(out);
    }
    return outs;
  };
  const first = primary;

  await until("Dawn");
  save({ step: "0. Clock at Dawn, grants synced", ...(await watchOnce()) });
  const dawn = await everyAgentSwaps("1. agent swap through ClockGatedSwap at Dawn, with the attester's proof", "settled");
  const stray = await agentMove(first, "stray");
  save({ step: "2. agent call to a non-whitelisted target", expect: "TargetNotWhitelisted", ...stray });
  const over = await agentMove(first, "overcap");
  save({ step: "3. agent swap over the per-swap cap", expect: "OverSwapCap (ClockGatedSwap)", ...over, capUse: await capUse(first) });
  const direct = await agentMove(first, "router");
  save({ step: "4. agent swap straight on the Uniswap router", expect: "refused by the account", ...direct });
  const forged = await agentMove(first, "forged");
  save({ step: "5. agent swap with a Dawn proof it signed itself", expect: "NotDawnAttester(agent) (ClockGatedSwap)", ...forged });

  // While waiting for Midnight the agents keep their Dawn proof fresh, as a trading agent would.
  let lastProof = await dawnProofOrThrow();
  for (let s = await readClock(); s !== "Midnight"; s = await readClock()) {
    const got = await fetchDawn();
    if ("proof" in got) lastProof = got.proof;
    log.info("waiting for the Clock to reach Midnight", { now: s, agentsHoldProofUntil: new Date(lastProof.validUntil * 1000).toISOString() });
    await sleep(POLL_MS);
  }
  const midnightSeen = Math.floor(Date.now() / 1000);
  // The attester reads the Clock every 5 s, so give it a moment to see Midnight too.
  let attester = await fetchDawn();
  for (let i = 0; i < 3 && "proof" in attester; i++) {
    await sleep(6_000);
    attester = await fetchDawn();
  }
  save({
    step: "6a. Clock at Midnight: the attester stops signing Dawn proofs",
    expect: "attester says Midnight",
    attester: "proof" in attester ? "still signing" : attester.refused,
    agentsLastProofUntil: new Date(lastProof.validUntil * 1000).toISOString(),
  });
  // No watcher has acted yet: the agents still hold their swap grant. Their last proof runs out by
  // itself; a few seconds' margin so the block that includes the swap is past it too.
  const runsOutMs = (lastProof.validUntil + 4) * 1000 - Date.now();
  if (runsOutMs > 0) await sleep(runsOutMs);
  const unwatched = await everyAgentSwaps("6b. no watcher yet: agent swap with its last Dawn proof", "DawnExpired (ClockGatedSwap)", lastProof);
  save({ step: "6c. halted without the watcher", secondsFromMidnightSeenToProofExpiry: lastProof.validUntil - midnightSeen });

  save({ step: "7a. watcher suspends every agent's grant too", ...(await watchOnce()) });
  const halted = await everyAgentSwaps("7b. agent swap at Midnight", "SignerNotAuthorized", lastProof);

  await until("Dawn");
  save({ step: "8a. Clock back at Dawn: watcher restores every agent", ...(await watchOnce()) });
  const again = await everyAgentSwaps("8b. agent swap at Dawn again, with a fresh proof", "settled");

  const ok =
    dawn.every((o) => o.settled) &&
    refused(stray, "TargetNotWhitelisted") &&
    refused(over, "OverSwapCap") &&
    over.refusedBy === "target" &&
    !direct.settled &&
    direct.refusedBy === "account" &&
    refused(forged, "NotDawnAttester") &&
    !("proof" in attester) &&
    unwatched.every((o) => refused(o, "DawnExpired") && o.refusedBy === "target") &&
    halted.every((o) => refused(o, "SignerNotAuthorized")) &&
    again.every((o) => o.settled);
  // Every suspend and restore above (7a, 8a) is on the Hedera port log too.
  const logged = await portLog!.flush();
  save({
    step: "9. every suspend and restore is on Hedera too",
    topic: `https://hashscan.io/testnet/topic/${portLog!.topicId}`,
    messages: logged.map((l) => ({ sequence: l.sequence, account: l.halt.account, action: l.halt.action, baseTx: l.halt.baseTx })),
  });
  const onHedera = logged.filter((l) => l.halt.action === "suspend").length >= members.length && logged.filter((l) => l.halt.action === "restore").length >= members.length;
  save({ step: "result", ok: ok && onHedera });
  if (!(ok && onHedera)) process.exitCode = 1;
}

async function main(): Promise<void> {
  const step = process.argv[2];
  // These change the agents' grants and send from the shared broadcaster: one of them per machine at a time.
  if (step === "setup" || step === "fleet-add" || step === "watch" || step === "demo") {
    const release = takeLock(LOCK_FILE);
    process.on("exit", release);
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(130));
    if (step === "setup") return setup();
    if (step === "fleet-add") return addFleetAccount(readDeployment()).then(setup);
    portLog = startPortLog();
    return step === "watch" ? watch() : demo().finally(() => portLog?.close());
  }
  if (step === "swap" || step === "stray" || step === "overcap" || step === "router" || step === "forged") {
    const n = Number(process.argv[3] ?? 1);
    const m = fleet().find((f) => f.index === n - 1);
    if (!m) throw new Error(`no account ${process.argv[3]}: the fleet has ${fleet().length}`);
    return void log.info(`agent ${step}`, { ...(await agentMove(m, step)), capUse: await capUse(m) });
  }
  throw new Error("usage: port.ts setup | fleet-add | swap|stray|overcap|router|forged [n] | watch | demo");
}

main().catch((err: unknown) => {
  log.error("port failed", { error: explainError(err) });
  process.exitCode = 1;
});
