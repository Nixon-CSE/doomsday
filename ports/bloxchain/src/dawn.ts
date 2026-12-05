/**
 * The Dawn proof that ClockGatedSwap checks (contracts/src/port/ClockGatedSwap.sol): the attester's
 * EIP-712 signature over `Dawn(uint256 validUntil)`, bound to one ClockGatedSwap on Base Sepolia.
 * Shared by the attester that signs it, the agent that sends it with each swap, and the tests.
 * Pure: no keys or network here.
 */
import { type Address, type Hex, type LocalAccount, recoverTypedDataAddress } from "viem";
import { baseSepolia } from "viem/chains";
import { z } from "zod";
import type { ClockState } from "./rule.ts";

/** How long a proof the attester signs stays live. ClockGatedSwap accepts at most MAX_VALIDITY = 60. */
export const PROOF_SECONDS = 30;
/** A proof with less than this left isn't handed out: the agent still has to sign and send its swap. */
export const MIN_LEFT_SECONDS = 10;

export const dawnTypes = { Dawn: [{ name: "validUntil", type: "uint256" }] } as const;
export const dawnDomain = (gatedSwap: Address, chainId: number = baseSepolia.id) =>
  ({ name: "ClockGatedSwap", version: "1", chainId, verifyingContract: gatedSwap }) as const;

export interface DawnProof {
  validUntil: number;
  signature: Hex;
  attester: Address;
  gatedSwap: Address;
}

export async function signDawn(signer: LocalAccount, gatedSwap: Address, nowS: number): Promise<DawnProof> {
  const validUntil = nowS + PROOF_SECONDS;
  const signature = await signer.signTypedData({
    domain: dawnDomain(gatedSwap),
    types: dawnTypes,
    primaryType: "Dawn",
    message: { validUntil: BigInt(validUntil) },
  });
  return { validUntil, signature, attester: signer.address, gatedSwap };
}

/** Who signed a proof, as ClockGatedSwap will see it. */
export function dawnSigner(proof: Pick<DawnProof, "validUntil" | "signature" | "gatedSwap">): Promise<Address> {
  return recoverTypedDataAddress({
    domain: dawnDomain(proof.gatedSwap),
    types: dawnTypes,
    primaryType: "Dawn",
    message: { validUntil: BigInt(proof.validUntil) },
    signature: proof.signature,
  });
}

/** What the attester knows: the Clock's last read, and the proof it signed then, if it was Dawn. */
export interface AttesterState {
  clock: ClockState | "Unreadable" | "Starting";
  proof?: DawnProof;
}

/** The attester's answer to `GET /dawn`: a live proof, or why there is none. */
export function answer(state: AttesterState, nowS: number): { status: 200; proof: DawnProof } | { status: 409 | 503; clock: AttesterState["clock"] } {
  if (state.clock === "Dawn" && state.proof && state.proof.validUntil - nowS >= MIN_LEFT_SECONDS) return { status: 200, proof: state.proof };
  // Not at Dawn is a real answer (409); an attester that can't currently vouch for anything is 503.
  return { status: state.clock === "Dawn" || state.clock === "Unreadable" || state.clock === "Starting" ? 503 : 409, clock: state.clock };
}

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/).transform((s) => s as Hex);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/).transform((s) => s as Address);
/** An attester's 200 body. Anything that doesn't parse is no proof. */
export const dawnProofSchema = z.object({ validUntil: z.number().int().positive(), signature: hex, attester: address, gatedSwap: address });
