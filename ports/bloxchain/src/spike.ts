/**
 * PHASES 1.3 spike: prove a Bloxchain governed account on Base Sepolia allows one
 * transfer and refuses another, both enforced on-chain.
 *
 *   npx tsx ports/bloxchain/src/spike.ts mint      # mint the account (owner pays), fund broadcaster
 *   # deploy DrillToken A and B to the account with forge, put their addresses in .env.accounts
 *   npx tsx ports/bloxchain/src/spike.ts govern    # whitelist A, grant roles, allowed + refused transfer
 *
 * Every step reads chain state first, so re-running sends only what is missing.
 */
import { appendFileSync, chmodSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BasicFactory,
  EngineBlox,
  GUARD_CONTROLLER_FUNCTION_SELECTORS as GC_SEL,
  GUARD_CONTROLLER_OPERATION_TYPES as GC_OP,
  GuardConfigActionType,
  GuardController,
  MetaTransactionSigner,
  RUNTIME_RBAC_FUNCTION_SELECTORS as RBAC_SEL,
  RUNTIME_RBAC_OPERATION_TYPES as RBAC_OP,
  RoleConfigActionType,
  RuntimeRBAC,
  TxAction,
  basicFactorySendGasLimit,
  createBitmapFromActions,
  encodeAddFunctionToRole,
  encodeAddTargetToWhitelist,
  explainError,
  getBitValue,
  getOfficialAddress,
  getOfficialBasicMint,
  guardConfigBatchExecutionParams,
  metaTxDeadlineFor,
  resolveOfficialNetwork,
  roleConfigBatchExecutionParams,
  waitForTransactionAndAssertInner,
  GAS_ENVELOPE,
  type MetaTransaction,
  type OfficialAddressesFile,
} from "@bloxchain/sdk";
import officialAddresses from "@bloxchain/contracts/official-deployed-addresses.json" with { type: "json" };
import {
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
  createPublicClient,
  createWalletClient,
  encodeAbiParameters,
  formatEther,
  http,
  keccak256,
  parseAbiParameters,
  parseEther,
  stringToHex,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { REPO_ROOT, createLogger, loadEnv } from "@doomsday/shared";
import { z } from "zod";

const log = createLogger("blox-spike");
const ACCOUNTS_FILE = resolve(REPO_ROOT, ".env.accounts");
const explorer = (hash: Hex) => `https://sepolia.basescan.org/tx/${hash}`;

const hexKey = z.string().regex(/^0x[0-9a-fA-F]{64}$/).transform((s) => s as Hex);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/).transform((s) => s as Address);

const ACCOUNT_INDEX = 0n;
const TIMELOCK_SEC = 86_400n; // BasicAccount floor
const BROADCASTER_FLOAT = parseEther("0.00012"); // covers two config batches and two calls at ~0.006 gwei
const TRANSFER_GAS = 250_000n;
const REFUSED_CALL_GAS = 600_000n; // fixed: estimation reverts on a refusal, and we want it mined
const ERC20_TRANSFER_OP = keccak256(stringToHex("ERC20_TRANSFER"));

/** Generates the broadcaster key and recovery address once, next to the other role keys. */
function ensureSupportKeys(): void {
  const current = existsSync(ACCOUNTS_FILE) ? readFileSync(ACCOUNTS_FILE, "utf8") : "";
  const lines: string[] = [];
  if (!/^BLOX_BROADCASTER_PRIVATE_KEY=/m.test(current)) lines.push(`BLOX_BROADCASTER_PRIVATE_KEY=${generatePrivateKey()}`);
  if (!/^BLOX_RECOVERY_ADDRESS=/m.test(current)) {
    lines.push(`BLOX_RECOVERY_ADDRESS=${privateKeyToAccount(generatePrivateKey()).address}`);
  }
  if (lines.length === 0) return;
  appendFileSync(ACCOUNTS_FILE, `${lines.join("\n")}\n`);
  chmodSync(ACCOUNTS_FILE, 0o600);
  // loadEnv has already read the file once; expose the new values to this process too.
  for (const line of lines) {
    const [k, v] = line.split("=") as [string, string];
    process.env[k] = v;
  }
}

ensureSupportKeys();
const env = loadEnv(
  z.object({
    BASE_SEPOLIA_PRIVATE_KEY: hexKey,
    BASE_SEPOLIA_RPC: z.url().default("https://sepolia.base.org"),
    BLOX_BROADCASTER_PRIVATE_KEY: hexKey,
    BLOX_RECOVERY_ADDRESS: address,
    BLOX_ACCOUNT_ADDRESS: address.optional(),
    DRILL_TOKEN_A: address.optional(),
    DRILL_TOKEN_B: address.optional(),
  }),
);

const chain = baseSepolia;
const transport = http(env.BASE_SEPOLIA_RPC);
// The SDK takes chain-agnostic client types; Base's OP-stack formatters widen viem's, hence the casts.
const client = createPublicClient({ chain, transport }) as PublicClient;
const owner = privateKeyToAccount(env.BASE_SEPOLIA_PRIVATE_KEY);
const broadcaster = privateKeyToAccount(env.BLOX_BROADCASTER_PRIVATE_KEY);
const ownerWallet = createWalletClient({ account: owner, chain, transport }) as WalletClient;
const broadcasterWallet = createWalletClient({ account: broadcaster, chain, transport }) as WalletClient;

const network = resolveOfficialNetwork(officialAddresses as OfficialAddressesFile, chain.id);
const mint = getOfficialBasicMint(network);

async function mintAccount(): Promise<Address> {
  const factory = new BasicFactory(client, ownerWallet, mint.factory, chain, basicFactorySendGasLimit(network));
  const predicted = BasicFactory.computeCloneAddress(mint.factory, mint.implementation, {
    deployer: owner.address,
    initialOwner: owner.address,
    index: ACCOUNT_INDEX,
  });
  if (await factory.isClone(predicted)) {
    log.info("account already minted", { account: predicted });
    return predicted;
  }

  const result = await factory.cloneBloxDeterministic(
    {
      initialOwner: owner.address,
      broadcaster: broadcaster.address,
      recovery: env.BLOX_RECOVERY_ADDRESS,
      timeLockPeriodSec: TIMELOCK_SEC,
      index: ACCOUNT_INDEX,
    },
    // Send the catalog limit, never an estimate: the mint sits ~600k under the EIP-7825 cap.
    { from: owner.address, gas: basicFactorySendGasLimit(network), simulationMode: "warn-only" },
  );
  const receipt = await result.wait();
  const minted = factory.cloneAddressFromReceipt(receipt);
  if (!minted) throw new Error(`mint ${result.hash} emitted no BloxCloned log`);
  if (minted.toLowerCase() !== predicted.toLowerCase()) throw new Error(`minted ${minted}, predicted ${predicted}`);
  log.info("account minted", { account: minted, gasUsed: receipt.gasUsed, tx: explorer(result.hash) });
  return minted;
}

async function fundBroadcaster(): Promise<void> {
  const balance = await client.getBalance({ address: broadcaster.address });
  if (balance >= BROADCASTER_FLOAT / 2n) {
    log.info("broadcaster funded", { broadcaster: broadcaster.address, eth: formatEther(balance) });
    return;
  }
  const hash = await ownerWallet.sendTransaction({
    account: owner,
    chain,
    to: broadcaster.address,
    value: BROADCASTER_FLOAT - balance,
  });
  await client.waitForTransactionReceipt({ hash });
  log.info("broadcaster topped up", { broadcaster: broadcaster.address, tx: explorer(hash) });
}

/** Owner signs a request-and-approve meta-tx for `handlerSelector`; the broadcaster submits it. */
async function signAsOwner(
  account: Address,
  handlerSelector: Hex,
  tx: { target: Address; operationType: Hex; executionSelector: Hex; executionParams: Hex; gasLimit: bigint },
): Promise<MetaTransaction> {
  const base = new GuardController(client, undefined, account, chain);
  const params = await base.createMetaTxParams(
    account,
    handlerSelector,
    TxAction.SIGN_META_REQUEST_AND_APPROVE,
    await metaTxDeadlineFor(client, 600), // a duration, corrected for block-time drift
    0n,
    owner.address,
  );
  const signer = new MetaTransactionSigner(client, undefined, account, chain);
  const unsigned = await signer.createUnsignedMetaTransactionForNew(
    { requester: owner.address, value: 0n, ...tx },
    params,
  );
  return signer.signMetaTransaction(unsigned, owner.address, env.BASE_SEPOLIA_PRIVATE_KEY);
}

async function whitelist(account: Address, token: Address): Promise<void> {
  const reader = new GuardController(client, broadcasterWallet, account, chain);
  const current = await reader.getFunctionWhitelistTargets(EngineBlox.ERC20_TRANSFER_SELECTOR).catch(() => []);
  if (current.some((t) => t.toLowerCase() === token.toLowerCase())) {
    log.info("token already whitelisted", { token });
    return;
  }
  const definitions = getOfficialAddress(network, "GuardControllerDefinitions");
  const executionParams = guardConfigBatchExecutionParams(client, definitions, [
    {
      actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST,
      data: encodeAddTargetToWhitelist(client, definitions, EngineBlox.ERC20_TRANSFER_SELECTOR, token),
    },
  ]);
  const signed = await signAsOwner(account, GC_SEL.GUARD_CONFIG_BATCH_META_SELECTOR, {
    target: account,
    operationType: GC_OP.CONTROLLER_CONFIG_BATCH,
    executionSelector: GC_SEL.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR,
    executionParams,
    gasLimit: GAS_ENVELOPE.guardConfigBatch,
  });
  const result = await new GuardController(client, broadcasterWallet, account, chain).guardConfigBatchRequestAndApprove(
    signed,
    { from: broadcaster.address, gas: GAS_ENVELOPE.guardConfigBatch, simulationMode: "warn-only" },
  );
  await waitForTransactionAndAssertInner(client, result.hash);
  log.info("token whitelisted for transfer", { token, tx: explorer(result.hash) });
}

async function grantTransferRoles(account: Address): Promise<void> {
  const reader = new RuntimeRBAC(client, broadcasterWallet, account, chain);
  const selector = EngineBlox.ERC20_TRANSFER_SELECTOR;
  const handler = [GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR];
  const wanted = [
    { role: EngineBlox.OWNER_ROLE, action: TxAction.SIGN_META_REQUEST_AND_APPROVE },
    { role: EngineBlox.BROADCASTER_ROLE, action: TxAction.EXECUTE_META_REQUEST_AND_APPROVE },
  ];
  const definitions = getOfficialAddress(network, "RuntimeRBACDefinitions");

  const actions = [];
  for (const { role, action } of wanted) {
    const grants = (await reader.getActiveRolePermissions(role)) as { functionSelector: string }[];
    if (grants.some((g) => g.functionSelector.toLowerCase() === selector.toLowerCase())) continue;
    actions.push({
      actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
      data: encodeAddFunctionToRole(client, definitions, role, {
        functionSelector: selector,
        grantedActionsBitmap: getBitValue(createBitmapFromActions([action])),
        handlerForSelectors: handler,
      }),
    });
  }
  if (actions.length === 0) {
    log.info("transfer roles already granted");
    return;
  }

  const signed = await signAsOwner(account, RBAC_SEL.ROLE_CONFIG_BATCH_META_SELECTOR, {
    target: account,
    operationType: RBAC_OP.ROLE_CONFIG_BATCH,
    executionSelector: RBAC_SEL.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR,
    executionParams: roleConfigBatchExecutionParams(client, definitions, actions),
    gasLimit: GAS_ENVELOPE.roleConfigBatch,
  });
  const result = await new RuntimeRBAC(client, broadcasterWallet, account, chain).roleConfigBatchRequestAndApprove(
    signed,
    { from: broadcaster.address, gas: GAS_ENVELOPE.roleConfigBatch, simulationMode: "warn-only" },
  );
  await waitForTransactionAndAssertInner(client, result.hash);
  log.info("owner may sign, broadcaster may execute: transfer", { grants: actions.length, tx: explorer(result.hash) });
}

/** A governed transfer of 1 token from the account back to the owner. */
async function governedTransfer(account: Address, token: Address, gas: bigint) {
  const signed = await signAsOwner(account, GC_SEL.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, {
    target: token,
    operationType: ERC20_TRANSFER_OP,
    executionSelector: EngineBlox.ERC20_TRANSFER_SELECTOR,
    executionParams: encodeAbiParameters(parseAbiParameters("address, uint256"), [owner.address, parseEther("1")]),
    gasLimit: TRANSFER_GAS,
  });
  return new GuardController(client, broadcasterWallet, account, chain).requestAndApproveExecution(signed, {
    from: broadcaster.address,
    gas,
    simulationMode: "skip",
  });
}

async function govern(account: Address, tokenA: Address, tokenB: Address): Promise<void> {
  await whitelist(account, tokenA);
  await grantTransferRoles(account);

  const allowed = await governedTransfer(account, tokenA, TRANSFER_GAS * 3n);
  await waitForTransactionAndAssertInner(client, allowed.hash);
  log.info("ALLOWED: whitelisted token moved", { token: tokenA, tx: explorer(allowed.hash) });

  // Same signer, same roles, same call; only the target differs and it is not whitelisted.
  const refused = await governedTransfer(account, tokenB, REFUSED_CALL_GAS);
  const receipt = await client.waitForTransactionReceipt({ hash: refused.hash });
  if (receipt.status === "success") throw new Error(`expected a revert, got success: ${explorer(refused.hash)}`);
  const why = await client
    .call({ account: broadcaster.address, to: account, data: (await client.getTransaction({ hash: refused.hash })).input, blockNumber: receipt.blockNumber - 1n })
    .then(() => undefined)
    .catch((err: unknown) => explainError(err));
  log.info("REFUSED: non-whitelisted token", {
    token: tokenB,
    error: why?.errorName,
    args: why?.args,
    tx: explorer(refused.hash),
  });
}

async function main(): Promise<void> {
  const step = process.argv[2];
  if (step === "mint") {
    const account = await mintAccount();
    await fundBroadcaster();
    log.info("next: deploy drill tokens to the account and set BLOX_ACCOUNT_ADDRESS, DRILL_TOKEN_A/B", { account });
    return;
  }
  if (step === "govern") {
    if (!env.BLOX_ACCOUNT_ADDRESS || !env.DRILL_TOKEN_A || !env.DRILL_TOKEN_B) {
      throw new Error("set BLOX_ACCOUNT_ADDRESS, DRILL_TOKEN_A and DRILL_TOKEN_B in .env.accounts first");
    }
    await govern(env.BLOX_ACCOUNT_ADDRESS, env.DRILL_TOKEN_A, env.DRILL_TOKEN_B);
    return;
  }
  throw new Error('usage: spike.ts mint | govern');
}

main().catch((err: unknown) => {
  log.error("spike failed", { error: explainError(err) });
  process.exitCode = 1;
});
