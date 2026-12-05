/**
 * Plumbing for the Bloxchain port (PHASES 6.1): clients, the role keys, and the three kinds of
 * governed transaction the port sends through the agent's official BasicAccount on Base Sepolia:
 * guard config batches, role config batches and executions. Every one is a meta-transaction: a
 * signer that holds a SIGN_* grant signs off-chain, and the broadcaster, which holds the matching
 * EXECUTE_* grant, submits it. The account itself checks both, so a refusal comes from Bloxchain.
 */
import { appendFileSync, chmodSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  EngineBlox,
  GAS_ENVELOPE,
  GUARD_CONTROLLER_FUNCTION_SELECTORS as GC_SEL,
  GUARD_CONTROLLER_OPERATION_TYPES as GC_OP,
  type GuardConfigAction,
  GuardController,
  MetaTransactionSigner,
  type MetaTransaction,
  type OfficialAddressesFile,
  RUNTIME_RBAC_FUNCTION_SELECTORS as RBAC_SEL,
  RUNTIME_RBAC_OPERATION_TYPES as RBAC_OP,
  type RoleConfigAction,
  RuntimeRBAC,
  TxAction,
  explainError,
  getOfficialAddress,
  guardConfigBatchExecutionParams,
  metaTxDeadlineFor,
  readInnerOutcomes,
  resolveOfficialNetwork,
  roleConfigBatchExecutionParams,
  waitForTransactionAndAssertInner,
} from "@bloxchain/sdk";
import officialAddresses from "@bloxchain/contracts/official-deployed-addresses.json" with { type: "json" };
import {
  type Address,
  type Hex,
  type PrivateKeyAccount,
  type PublicClient,
  type WalletClient,
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  parseAbi,
  stringToHex,
  toFunctionSelector,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { REPO_ROOT, loadEnv } from "@doomsday/shared";
import { z } from "zod";
import { agentKeyName, agentKeyPlan } from "./safety.ts";

export { agentKeyName };

const ACCOUNTS_FILE = resolve(REPO_ROOT, ".env.accounts");
const DEPLOYMENT_FILE = resolve(REPO_ROOT, "ports/bloxchain/base-sepolia.json");
export const basescan = (hash: Hex) => `https://sepolia.basescan.org/tx/${hash}`;

/** One more account of the fleet, as setup records it in base-sepolia.json (the first is the top-level one). */
export interface FleetEntry {
  /** BasicFactory's deterministic index; the first account, from the 1.3 spike, is index 0. */
  index: number;
  account: Address;
  agent: Address;
}

const recordedDeployment = (): { agent?: Address; fleet?: FleetEntry[] } =>
  existsSync(DEPLOYMENT_FILE) ? (JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8")) as { agent?: Address; fleet?: FleetEntry[] }) : {};

/**
 * A role key (an agent's, or the Dawn attester's), generated before the setup that first records it,
 * next to the other role keys (git-ignored, mode 600). After setup has recorded its address, the key
 * here must be that one: a new or different agent key holds no role, and its refused swaps would look
 * like a Midnight halt; a different attester key signs proofs ClockGatedSwap refuses.
 */
export function ensureRoleKey(name: string, recorded: string | undefined, role = "agent"): Hex {
  const current = existsSync(ACCOUNTS_FILE) ? readFileSync(ACCOUNTS_FILE, "utf8") : "";
  const found = new RegExp(`^${name}=(\\S+)`, "m").exec(current)?.[1] ?? process.env[name];
  const plan = agentKeyPlan(recorded, found);
  if (plan.kind === "use") return found as Hex;
  if (plan.kind === "missing") {
    throw new Error(`${name} is not set, but setup recorded ${role} ${plan.recorded}. Copy that ${role}'s key into .env.accounts; a new key wouldn't be trusted.`);
  }
  if (plan.kind === "mismatch") {
    throw new Error(`${name} is ${plan.derived}'s key, but setup recorded ${role} ${plan.recorded}. Use the recorded ${role}'s key; this one isn't trusted.`);
  }
  const key = generatePrivateKey();
  appendFileSync(ACCOUNTS_FILE, `${current.endsWith("\n") || current === "" ? "" : "\n"}${name}=${key}\n`);
  chmodSync(ACCOUNTS_FILE, 0o600);
  process.env[name] = key; // loadEnv below reads process.env too
  return key;
}

ensureRoleKey(agentKeyName(0), recordedDeployment().agent);
const hexKey = z.string().regex(/^0x[0-9a-fA-F]{64}$/).transform((s) => s as Hex);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/).transform((s) => s as Address);
export const env = loadEnv(
  z.object({
    BASE_SEPOLIA_PRIVATE_KEY: hexKey, // the account's owner: signs config batches and approvals
    BASE_SEPOLIA_RPC: z.url().default("https://sepolia.base.org"),
    BLOX_BROADCASTER_PRIVATE_KEY: hexKey, // submits signed meta-transactions, pays gas
    BLOX_AGENT_PRIVATE_KEY: hexKey, // the trading agent: may sign one thing, a Clock-gated swap
    BLOX_ACCOUNT_ADDRESS: address,
    BLOX_RECOVERY_ADDRESS: address.optional(), // only to mint another fleet account
    HEDERA_JSON_RPC: z.url(),
    DAWN_ATTESTER_URL: z.url().default("http://localhost:4031"), // where agents get their Dawn proof
  }),
);

export const chain = baseSepolia;
const transport = http(env.BASE_SEPOLIA_RPC);
// The SDK takes chain-agnostic client types; Base's OP-stack formatters widen viem's, hence the casts.
export const client = createPublicClient({ chain, transport }) as PublicClient;
export const owner = privateKeyToAccount(env.BASE_SEPOLIA_PRIVATE_KEY);
export const broadcaster = privateKeyToAccount(env.BLOX_BROADCASTER_PRIVATE_KEY);
export const ownerWallet = createWalletClient({ account: owner, chain, transport }) as WalletClient;
const broadcasterWallet = createWalletClient({ account: broadcaster, chain, transport }) as WalletClient;

export const network = resolveOfficialNetwork(officialAddresses as OfficialAddressesFile, chain.id);
export const definitions = {
  guard: getOfficialAddress(network, "GuardControllerDefinitions"),
  rbac: getOfficialAddress(network, "RuntimeRBACDefinitions"),
};

/**
 * One governed account of the fleet: its own BasicAccount and agent, the same owner, broadcaster and
 * Clock. Readers act as the broadcaster: Bloxchain's reads are permissioned to role holders.
 */
export interface Member {
  name: string;
  index: number;
  account: Address;
  agent: PrivateKeyAccount;
  agentKey: Hex;
  guard: GuardController;
  rbac: RuntimeRBAC;
}

export function member(index: number, account: Address, agentKey: Hex): Member {
  return {
    name: index === 0 ? "account 1" : `account ${index + 1}`,
    index,
    account,
    agent: privateKeyToAccount(agentKey),
    agentKey,
    guard: new GuardController(client, broadcasterWallet, account, chain),
    rbac: new RuntimeRBAC(client, broadcasterWallet, account, chain),
  };
}

/** The first account, from the 1.3 spike, and every account setup has added since. */
export function fleet(): Member[] {
  const recorded = recordedDeployment().fleet ?? [];
  return [
    member(0, env.BLOX_ACCOUNT_ADDRESS, env.BLOX_AGENT_PRIVATE_KEY),
    ...recorded.map((f) => member(f.index, f.account, ensureRoleKey(agentKeyName(f.index), f.agent))),
  ];
}
export const primary = fleet()[0] as Member;

// Uniswap v3 on Base Sepolia. Checked on-chain: the router and the position manager both report
// factory 0x4752…aD24 and WETH9 0x4200…0006 (the OP-stack predeploy).
export const UNISWAP = {
  factory: "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24",
  router: "0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4", // SwapRouter02
  positions: "0x27F971cb582BF9E50F397e4d29a5C7A34f11faA2", // NonfungiblePositionManager
} as const satisfies Record<string, Address>;
export const POOL_FEE = 3000;

export const SWAP_SIGNATURE = "exactInputSingle((address,address,uint24,address,uint256,uint256,uint160))";
export const APPROVE_SIGNATURE = "approve(address,uint256)";
export const SWAP = { selector: toFunctionSelector(SWAP_SIGNATURE), operation: "UNISWAP_EXACT_INPUT_SINGLE" };
// CappedSwap (contracts/src/port): the agent's swap from review R-3 until ClockGatedSwap replaced it.
// Kept so setup can retire it from accounts that still allow it.
export const CAPPED = { selector: toFunctionSelector("swapExactIn(address,uint256,uint256)"), operation: "DOOMSDAY_CAPPED_SWAP" };
// ClockGatedSwap (contracts/src/port, DECISIONS 029): CappedSwap's swap, plus a live Dawn proof from
// the attester with every call. The agent's only swap.
export const GATED_SIGNATURE = "swapExactIn(address,uint256,uint256,uint256,bytes)";
export const GATED = { selector: toFunctionSelector(GATED_SIGNATURE), operation: "DOOMSDAY_GATED_SWAP" };
export const gatedSwapAbi = parseAbi([
  "function swapExactIn(address tokenIn, uint256 amountIn, uint256 minOut, uint256 validUntil, bytes dawnSig) returns (uint256)",
  "function spent(address) view returns (uint64 start, uint192 used)",
  "function attester() view returns (address)",
  "error BadConfig()",
  "error NotPoolToken(address token)",
  "error ZeroAmount()",
  "error OverSwapCap(uint256 amountIn, uint256 cap)",
  "error OverWindowCap(uint256 wouldUse, uint256 cap)",
  "error DawnExpired(uint256 validUntil)",
  "error DawnTooFar(uint256 validUntil, uint256 latest)",
  "error NotDawnAttester(address signer)",
  "error SafeERC20FailedOperation(address token)",
]);
export const APPROVE = { selector: toFunctionSelector(APPROVE_SIGNATURE), operation: "ERC20_APPROVE" };
export const opType = (name: string) => keccak256(stringToHex(name));

export const AGENT_ROLE_NAME = "DOOMSDAY_AGENT";
export const AGENT_ROLE = keccak256(stringToHex(AGENT_ROLE_NAME)); // Bloxchain: keccak256(bytes(roleName))
export const ROLES = { owner: EngineBlox.OWNER_ROLE, broadcaster: EngineBlox.BROADCASTER_ROLE, agent: AGENT_ROLE };

export const erc20 = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address, address) view returns (uint256)",
  "function approve(address, uint256) returns (bool)",
  "function transfer(address, uint256) returns (bool)",
  "function symbol() view returns (string)",
]);

interface Call {
  target: Address;
  operationType: Hex;
  executionSelector: Hex;
  executionParams: Hex;
  gasLimit: bigint;
}

/** `signer` signs a request-and-approve meta-transaction on `m`'s account for `handlerSelector`. */
export async function signMeta(m: Member, signer: PrivateKeyAccount, key: Hex, handlerSelector: Hex, call: Call): Promise<MetaTransaction> {
  const { account } = m;
  const params = await new GuardController(client, undefined, account, chain).createMetaTxParams(
    account,
    handlerSelector,
    TxAction.SIGN_META_REQUEST_AND_APPROVE,
    await metaTxDeadlineFor(client, 600), // a duration, corrected for block-time drift
    0n,
    signer.address,
  );
  const metaSigner = new MetaTransactionSigner(client, undefined, account, chain);
  const unsigned = await metaSigner.createUnsignedMetaTransactionForNew({ requester: signer.address, value: 0n, ...call }, params);
  return metaSigner.signMetaTransaction(unsigned, signer.address, key);
}

/**
 * The SDK's batch envelopes are measured for one action; a batch of n actions needs about n times
 * that inside, plus the meta-tx checks outside. A setup guard batch of 5 actions ran out of gas at
 * 970,975 of 1,000,000 (0xaee66d71…97ec), hence the scaling.
 */
function batchGas(envelope: bigint, actions: number): { inner: bigint; outer: bigint } {
  const inner = envelope * BigInt(Math.max(1, actions));
  return { inner, outer: inner + 600_000n };
}

/** The owner signs a guard config batch (schemas, whitelists); the broadcaster submits it. */
export async function guardBatch(m: Member, actions: GuardConfigAction[]): Promise<Hex> {
  const gas = batchGas(GAS_ENVELOPE.guardConfigBatch, actions.length);
  const signed = await signMeta(m, owner, env.BASE_SEPOLIA_PRIVATE_KEY, GC_SEL.GUARD_CONFIG_BATCH_META_SELECTOR, {
    target: m.account,
    operationType: GC_OP.CONTROLLER_CONFIG_BATCH,
    executionSelector: GC_SEL.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR,
    executionParams: guardConfigBatchExecutionParams(client, definitions.guard, actions),
    gasLimit: gas.inner,
  });
  const sent = await m.guard.guardConfigBatchRequestAndApprove(signed, {
    from: broadcaster.address,
    gas: gas.outer,
    simulationMode: "warn-only",
  });
  await waitForTransactionAndAssertInner(client, sent.hash);
  return sent.hash;
}

/** The owner signs a role config batch (roles, wallets, grants); the broadcaster submits it. */
export async function roleBatch(m: Member, actions: RoleConfigAction[]): Promise<Hex> {
  const gas = batchGas(GAS_ENVELOPE.roleConfigBatch, actions.length);
  const signed = await signMeta(m, owner, env.BASE_SEPOLIA_PRIVATE_KEY, RBAC_SEL.ROLE_CONFIG_BATCH_META_SELECTOR, {
    target: m.account,
    operationType: RBAC_OP.ROLE_CONFIG_BATCH,
    executionSelector: RBAC_SEL.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR,
    executionParams: roleConfigBatchExecutionParams(client, definitions.rbac, actions),
    gasLimit: gas.inner,
  });
  const sent = await m.rbac.roleConfigBatchRequestAndApprove(signed, {
    from: broadcaster.address,
    gas: gas.outer,
    simulationMode: "warn-only",
  });
  await waitForTransactionAndAssertInner(client, sent.hash);
  return sent.hash;
}

export interface Outcome {
  tx: Hex;
  url: string;
  settled: boolean;
  /**
   * For a refusal: the custom error, and who refused. "account": Bloxchain reverted the whole call
   * (decoded from a replay). "target": the account ran the call and the target reverted it, which
   * Bloxchain records as a FAILED inner transaction inside a mined, successful one.
   */
  error?: string;
  refusedBy?: "account" | "target";
  args?: unknown;
  gasUsed: string;
}

/** Decoded error args hold bigints (a cap, an amount); the run record is JSON, so they go as strings. */
const plain = (args: unknown): unknown => JSON.parse(JSON.stringify(args ?? null, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v)));

// A refused call can't be estimated (estimation reverts), and we want it mined as evidence.
const FIXED_GAS = 900_000n;

/**
 * Sends a signed execution and reports what the chain did, success or refusal. A refusal is mined on
 * purpose, then replayed one block earlier to read the custom error the account reverted with.
 */
export async function execute(m: Member, signed: MetaTransaction): Promise<Outcome> {
  const { account } = m;
  const sent = await m.guard.requestAndApproveExecution(signed, { from: broadcaster.address, gas: FIXED_GAS, simulationMode: "skip" });
  const receipt = await client.waitForTransactionReceipt({ hash: sent.hash });
  const base = { tx: sent.hash, url: basescan(sent.hash), gasUsed: receipt.gasUsed.toString() };
  if (receipt.status === "success") {
    // Outer success can hide an inner failure: a ClockGatedSwap cap or stale proof, say, reverts inside the account.
    const failed = readInnerOutcomes(receipt, { address: account, abi: gatedSwapAbi }).find((o) => o.statusName !== "COMPLETED");
    if (!failed) return { ...base, settled: true };
    return { ...base, settled: false, refusedBy: "target", error: failed.failure?.errorName ?? failed.statusName, args: plain(failed.failure?.args) };
  }
  const input = (await client.getTransaction({ hash: sent.hash })).input;
  const why = await client
    .call({ account: broadcaster.address, to: account, data: input, blockNumber: receipt.blockNumber - 1n })
    .then(() => undefined)
    .catch((err: unknown) => explainError(err));
  return { ...base, settled: false, refusedBy: "account", error: why?.errorName ?? "unknown", args: plain(why?.args) };
}

/** Whether `role` currently holds a grant on `selector` on `m`'s account. */
export async function holdsGrant(m: Member, role: Hex, selector: Hex): Promise<boolean> {
  const grants = (await m.rbac.getActiveRolePermissions(role)) as { functionSelector: Hex }[];
  return grants.some((g) => g.functionSelector.toLowerCase() === selector.toLowerCase());
}

export { explainError };
