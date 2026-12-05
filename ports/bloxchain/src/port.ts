/**
 * PHASES 6.1: one Clock on Hedera, an agent on Base Sepolia whose own Bloxchain account stops it.
 *
 *   npx tsx ports/bloxchain/src/port.ts setup   # tokens, Uniswap v3 pool, schemas, whitelist, agent role
 *   npx tsx ports/bloxchain/src/port.ts swap    # the agent swaps through its account (agent signs)
 *   npx tsx ports/bloxchain/src/port.ts stray   # the agent calls a contract that isn't whitelisted
 *   npx tsx ports/bloxchain/src/port.ts watch   # Hedera Clock → suspend at Midnight, restore at Dawn
 *   npx tsx ports/bloxchain/src/port.ts demo    # the four "done when" steps, saved to ports/bloxchain/runs/
 *
 * Setup reads chain state before every step, so re-running sends only what is missing. Public
 * addresses go to ports/bloxchain/base-sepolia.json; keys stay in .env.accounts.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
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
  flowReadiness,
  formatFlowReadiness,
  getBitValue,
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
import { REPO_ROOT, createLogger } from "@doomsday/shared";
import {
  APPROVE,
  APPROVE_SIGNATURE,
  AGENT_ROLE_NAME,
  POOL_FEE,
  ROLES,
  SWAP,
  SWAP_SIGNATURE,
  UNISWAP,
  account,
  agent,
  basescan,
  broadcaster,
  chain,
  client,
  definitions,
  env,
  erc20,
  execute,
  explainError,
  guard,
  guardBatch,
  holdsGrant,
  opType,
  owner,
  ownerWallet,
  rbac,
  roleBatch,
  signMeta,
} from "./blox.ts";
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
  txs: Record<string, string>;
}

function readDeployment(): Deployment {
  const base: Deployment = {
    network: "base-sepolia",
    account,
    owner: owner.address,
    broadcaster: broadcaster.address,
    agent: agent.address,
    agentRole: AGENT_ROLE_NAME,
    uniswap: UNISWAP,
    txs: {},
  };
  return existsSync(DEPLOYMENT_FILE) ? { ...base, ...(JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8")) as Partial<Deployment>) } : base;
}
const saveDeployment = (d: Deployment) => writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify(d, null, 2)}\n`);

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
  const artifact = JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/out/DrillToken.sol/DrillToken.json"), "utf8")) as {
    abi: Abi;
    bytecode: { object: Hex };
  };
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

async function fundAccount(d: Deployment, tokens: { risk: Address; usd: Address }): Promise<void> {
  for (const [symbol, token] of [["dRISK", tokens.risk], ["dUSD", tokens.usd]] as const) {
    const held = await client.readContract({ address: token, abi: erc20, functionName: "balanceOf", args: [account] });
    if (held >= ACCOUNT_FLOAT / 2n) continue;
    await sendOwner(`fund account with ${symbol}`, d, { to: token, abi: erc20, functionName: "transfer", args: [account, ACCOUNT_FLOAT - held] });
  }
  const gas = await client.getBalance({ address: broadcaster.address });
  if (gas < BROADCASTER_FLOAT / 2n) {
    const hash = await ownerWallet.sendTransaction({ account: owner, chain, to: broadcaster.address, value: BROADCASTER_FLOAT - gas });
    await client.waitForTransactionReceipt({ hash });
    d.txs["fund broadcaster"] = basescan(hash);
    saveDeployment(d);
    log.info("broadcaster topped up", { eth: formatEther(BROADCASTER_FLOAT), tx: basescan(hash) });
  }
}

// ---- Setup: what the account allows, and who may sign it ----

async function schemaExists(selector: Hex): Promise<boolean> {
  return guard.getFunctionSchema(selector).then(
    () => true,
    () => false, // the read reverts for an unregistered selector
  );
}

async function configureGuard(d: Deployment, tokens: { risk: Address; usd: Address }): Promise<void> {
  const actions: GuardConfigAction[] = [];
  const both = [TxAction.SIGN_META_REQUEST_AND_APPROVE, TxAction.EXECUTE_META_REQUEST_AND_APPROVE];
  for (const [sig, fn] of [[SWAP_SIGNATURE, SWAP], [APPROVE_SIGNATURE, APPROVE]] as const) {
    if (!(await schemaExists(fn.selector))) {
      actions.push({ actionType: GuardConfigActionType.REGISTER_FUNCTION, data: encodeRegisterFunction(client, definitions.guard, sig, fn.operation, both) });
    }
  }
  const wanted: [Hex, Address][] = [[SWAP.selector, UNISWAP.router], [APPROVE.selector, tokens.risk], [APPROVE.selector, tokens.usd]];
  for (const [selector, target] of wanted) {
    const listed = await guard.getFunctionWhitelistTargets(selector).catch(() => [] as Address[]);
    if (listed.some((t) => t.toLowerCase() === target.toLowerCase())) continue;
    actions.push({ actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST, data: encodeAddTargetToWhitelist(client, definitions.guard, selector, target) });
  }
  if (actions.length === 0) return log.info("guard already configured");
  const tx = await guardBatch(actions);
  d.txs["guard batch: register swap + approve, whitelist router + tokens"] = basescan(tx);
  saveDeployment(d);
  log.info("guard configured", { actions: actions.length, tx: basescan(tx) });
}

/** A grant whose handler list comes from the schema: self for our selectors, the built-in list otherwise. */
const grantOf = async (role: Hex, selector: Hex, action: TxAction): Promise<RoleConfigAction> => ({
  actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
  data: encodeAddFunctionToRole(client, definitions.rbac, role, {
    functionSelector: selector,
    grantedActionsBitmap: getBitValue(createBitmapFromActions([action])),
    handlerForSelectors: await resolveHandlerForSelectors(guard, selector),
  }),
});

async function configureRoles(d: Deployment): Promise<void> {
  const actions: RoleConfigAction[] = [];
  // A missing role reads as an empty permission list but makes hasRole revert ResourceNotFound(role).
  const agentInRole = await rbac.hasRole(ROLES.agent, agent.address).then(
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
  }
  if (!agentInRole) {
    actions.push({ actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(client, definitions.rbac, ROLES.agent, agent.address) });
  }
  // A meta-tx signer needs the action on both the execution selector and the handler it goes through
  // (EngineBlox._verifyMetaTxCommon), else SignerNotAuthorized. The owner holds the handler built in.
  const grants: [Hex, Hex, TxAction][] = [
    [ROLES.agent, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, TxAction.SIGN_META_REQUEST_AND_APPROVE],
    [ROLES.agent, SWAP.selector, TxAction.SIGN_META_REQUEST_AND_APPROVE],
    [ROLES.broadcaster, SWAP.selector, TxAction.EXECUTE_META_REQUEST_AND_APPROVE],
    [ROLES.owner, APPROVE.selector, TxAction.SIGN_META_REQUEST_AND_APPROVE],
    [ROLES.broadcaster, APPROVE.selector, TxAction.EXECUTE_META_REQUEST_AND_APPROVE],
  ];
  for (const [role, selector, action] of grants) {
    // A role created in this same batch can't be read yet: it has no grants by definition.
    const held = role === ROLES.agent && !roleExists ? false : await holdsGrant(role, selector);
    if (!held) actions.push(await grantOf(role, selector, action));
  }
  if (actions.length === 0) return log.info("roles already configured");
  const tx = await roleBatch(actions);
  d.txs[`role batch ${Object.keys(d.txs).length}: ${actions.length} actions (agent role, wallet, grants)`] = basescan(tx);
  saveDeployment(d);
  log.info("roles configured", { actions: actions.length, tx: basescan(tx) });
}

/** The account approves the router once per token: owner-signed, so the agent can't widen it. */
async function approveRouter(d: Deployment, tokens: { risk: Address; usd: Address }): Promise<void> {
  for (const [symbol, token] of [["dRISK", tokens.risk], ["dUSD", tokens.usd]] as const) {
    const allowance = await client.readContract({ address: token, abi: erc20, functionName: "allowance", args: [account, UNISWAP.router] });
    if (allowance > ACCOUNT_FLOAT) continue;
    const signed = await signMeta(owner, env.BASE_SEPOLIA_PRIVATE_KEY, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, {
      target: token,
      operationType: opType(APPROVE.operation),
      executionSelector: APPROVE.selector,
      executionParams: encodeAbiParameters(parseAbiParameters("address, uint256"), [UNISWAP.router, maxUint256]),
      gasLimit: 120_000n,
    });
    const out = await execute(signed);
    if (!out.settled) throw new Error(`approve ${symbol} refused: ${out.error} ${out.url}`);
    d.txs[`account approves router for ${symbol}`] = out.url;
    saveDeployment(d);
    log.info("account approved router", { symbol, tx: out.url });
  }
}

async function assertSwapFlowOpen(tokens: { risk: Address; usd: Address }): Promise<void> {
  const readiness = await flowReadiness(guard, {
    selector: SWAP.selector,
    targets: [UNISWAP.router],
    roles: [
      { role: ROLES.agent, actions: [TxAction.SIGN_META_REQUEST_AND_APPROVE] },
      { role: ROLES.broadcaster, actions: [TxAction.EXECUTE_META_REQUEST_AND_APPROVE] },
    ],
  });
  if (!readiness.open) throw new Error(formatFlowReadiness(readiness));
  log.info("swap flow open", { router: UNISWAP.router, tokens });
}

async function setup(): Promise<void> {
  const d = readDeployment();
  saveDeployment(d);
  const tokens = await deployTokens(d);
  await ensurePool(d, tokens);
  await fundAccount(d, tokens);
  await configureGuard(d, tokens);
  await configureRoles(d);
  await approveRouter(d, tokens);
  await assertSwapFlowOpen(tokens);
}

// ---- The agent's moves ----

function tokensOrThrow(): { risk: Address; usd: Address } {
  const { tokens } = readDeployment();
  if (!tokens) throw new Error("run setup first");
  return tokens;
}

/** The agent signs a swap of TRADE from the side the account holds more of, so repeated runs don't drain one side. */
async function agentSwap(target: Address = UNISWAP.router) {
  const tokens = tokensOrThrow();
  const [risk, usd] = await Promise.all(
    [tokens.risk, tokens.usd].map((t) => client.readContract({ address: t, abi: erc20, functionName: "balanceOf", args: [account] })),
  );
  const [tokenIn, tokenOut] = (risk ?? 0n) >= (usd ?? 0n) ? [tokens.risk, tokens.usd] : [tokens.usd, tokens.risk];
  // Spot from the pool, not an assumed 1:1, since anyone can trade it. TRADE is ~0.01% of depth, so
  // the 0.3% fee plus impact stays well inside a 2% floor.
  const pool = readDeployment().pool;
  if (!pool) throw new Error("run setup first");
  const [sqrtPriceX96] = await client.readContract({ address: pool, abi: poolAbi, functionName: "slot0" });
  const zeroForOne = tokenIn.toLowerCase() < tokenOut.toLowerCase();
  const Q192 = 2n ** 192n;
  const spotOut = zeroForOne ? (TRADE * sqrtPriceX96 * sqrtPriceX96) / Q192 : (TRADE * Q192) / (sqrtPriceX96 * sqrtPriceX96);
  const minOut = (spotOut * 98n) / 100n;
  const signed = await signMeta(agent, env.BLOX_AGENT_PRIVATE_KEY, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, {
    target,
    operationType: opType(SWAP.operation),
    executionSelector: SWAP.selector,
    executionParams: encodeAbiParameters(parseAbiParameters("(address, address, uint24, address, uint256, uint256, uint160)"), [
      [tokenIn, tokenOut, POOL_FEE, account, TRADE, minOut, 0n],
    ]),
    gasLimit: 300_000n,
  });
  return { ...(await execute(signed)), tokenIn, tokenOut, amountIn: formatUnits(TRADE, 18) };
}

/** Owner-signed role batch that removes or re-adds the agent's swap grant. */
async function setGrant(on: boolean): Promise<string> {
  const action: RoleConfigAction = on
    ? await grantOf(ROLES.agent, SWAP.selector, TxAction.SIGN_META_REQUEST_AND_APPROVE)
    : { actionType: RoleConfigActionType.REMOVE_FUNCTION_FROM_ROLE, data: encodeRemoveFunctionFromRole(client, definitions.rbac, ROLES.agent, SWAP.selector) };
  return basescan(await roleBatch([action]));
}

/** One watcher step: read the Clock (unless it's known to be unreadable), compare with the grant, act if the rule says so. */
async function watchOnce(
  blind = false,
): Promise<{ state: ClockState | "Unreadable"; granted: boolean; action: string | null; tx?: string }> {
  const [state, granted] = await Promise.all([
    blind
      ? ("Unreadable" as const)
      : readClock().catch((err: unknown) => {
          throw new ClockUnreadable(err);
        }),
    holdsGrant(ROLES.agent, SWAP.selector),
  ]);
  const action = grantAction(state, granted);
  if (!action) return { state, granted, action };
  const done = action === "restore" ? "restored" : "suspended";
  const tx = await setGrant(action === "restore").catch((err: unknown) => {
    if (!alreadyDone(action, explainError(err).errorName)) throw err;
    log.info(`Clock at ${state}: agent swap grant was already ${done}`);
    return undefined;
  });
  if (tx) log.info(`Clock at ${state}: agent swap grant ${done}`, { tx });
  return { state, granted: action === "restore", action, ...(tx && { tx }) };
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
  log.info("watching the Hedera Clock", { clock: HEDERA_CLOCK, account, agent: agent.address, everyS: POLL_MS / 1000 });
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

// ---- The demo: the four "done when" steps, in order, against the live Clock ----

async function demo(): Promise<void> {
  mkdirSync(RUNS_DIR, { recursive: true });
  const file = resolve(RUNS_DIR, `demo-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  const record: { startedAt: string; hederaClock: string; account: Address; agent: Address; steps: unknown[] } = {
    startedAt: new Date().toISOString(),
    hederaClock: HEDERA_CLOCK,
    account,
    agent: agent.address,
    steps: [],
  };
  const save = (step: Record<string, unknown>) => {
    record.steps.push({ at: new Date().toISOString(), ...step });
    writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
    log.info(String(step.step), step);
  };
  const until = async (want: ClockState) => {
    for (let s = await readClock(); s !== want; s = await readClock()) {
      log.info(`waiting for the Clock to reach ${want}`, { now: s });
      await sleep(POLL_MS);
    }
  };

  await until("Dawn");
  save({ step: "0. Clock at Dawn, grant synced", ...(await watchOnce()) });
  const first = await agentSwap();
  save({ step: "1. agent swap at Dawn", expect: "settled", ...first });
  const stray = await agentSwap(UNISWAP.positions);
  save({ step: "2. agent call to a non-whitelisted target", expect: "TargetNotWhitelisted", ...stray });

  await until("Midnight");
  save({ step: "3a. Clock at Midnight: watcher suspends the grant", ...(await watchOnce()) });
  const refused = await agentSwap();
  save({ step: "3b. agent swap at Midnight", expect: "SignerNotAuthorized", ...refused });

  await until("Dawn");
  save({ step: "4a. Clock back at Dawn: watcher restores the grant", ...(await watchOnce()) });
  const again = await agentSwap();
  save({ step: "4b. agent swap at Dawn again", expect: "settled", ...again });

  const ok = first.settled && !stray.settled && stray.error === "TargetNotWhitelisted" && !refused.settled && refused.error === "SignerNotAuthorized" && again.settled;
  save({ step: "result", ok });
  if (!ok) process.exitCode = 1;
}

async function main(): Promise<void> {
  const step = process.argv[2];
  if (step === "setup") return setup();
  if (step === "swap") return void log.info("agent swap", await agentSwap());
  if (step === "stray") return void log.info("agent stray call", await agentSwap(UNISWAP.positions));
  // Both change the agent's grant: one of them per machine at a time.
  if (step === "watch" || step === "demo") {
    const release = takeLock(LOCK_FILE);
    process.on("exit", release);
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(130));
    return step === "watch" ? watch() : demo();
  }
  throw new Error("usage: port.ts setup | swap | stray | watch | demo");
}

main().catch((err: unknown) => {
  log.error("port failed", { error: explainError(err) });
  process.exitCode = 1;
});
