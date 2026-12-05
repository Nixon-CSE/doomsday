import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { concat, encodeAbiParameters, hashTypedData, keccak256, stringToHex, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { MIN_LEFT_SECONDS, PROOF_SECONDS, answer, dawnDomain, dawnProofSchema, dawnSigner, dawnTypes, signDawn } from "../src/dawn.ts";

// Throwaway keys for tests only.
const attester = privateKeyToAccount("0x3333333333333333333333333333333333333333333333333333333333333333");
const agent = privateKeyToAccount("0x4444444444444444444444444444444444444444444444444444444444444444");
const GATED: Address = "0x5f1cc06ec8125b768698bb390161b73ea11114a9";
const NOW = 1_800_000_000;

describe("Dawn proof", () => {
  it("hashes exactly as ClockGatedSwap does (EIP-712, built by hand from the contract)", () => {
    const word = (type: string, value: unknown) => encodeAbiParameters([{ type }], [value]);
    const domainSeparator = keccak256(
      concat([
        keccak256(stringToHex("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)")),
        keccak256(stringToHex("ClockGatedSwap")),
        keccak256(stringToHex("1")),
        word("uint256", 84532n),
        word("address", GATED),
      ]),
    );
    const structHash = keccak256(concat([keccak256(stringToHex("Dawn(uint256 validUntil)")), word("uint256", 1234n)]));
    const byHand = keccak256(concat(["0x1901", domainSeparator, structHash]));
    const viaViem = hashTypedData({ domain: dawnDomain(GATED), types: dawnTypes, primaryType: "Dawn", message: { validUntil: 1234n } });
    assert.equal(viaViem, byHand);
  });

  it("is signed for PROOF_SECONDS and recovers to the attester", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    assert.equal(proof.validUntil, NOW + PROOF_SECONDS);
    assert.ok(PROOF_SECONDS <= 60, "ClockGatedSwap refuses anything further out than MAX_VALIDITY = 60");
    assert.equal(await dawnSigner(proof), attester.address);
  });

  it("names its real signer, so a proof the agent signs itself is visibly not the attester's", async () => {
    const forged = await signDawn(agent, GATED, NOW);
    assert.equal(await dawnSigner(forged), agent.address);
    assert.notEqual(await dawnSigner(forged), attester.address);
  });

  it("is bound to one ClockGatedSwap", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    const elsewhere = { ...proof, gatedSwap: "0x0000000000000000000000000000000000000001" as Address };
    assert.notEqual(await dawnSigner(elsewhere), attester.address);
  });

  it("parses an attester's answer and rejects a malformed one", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    assert.deepEqual(dawnProofSchema.parse(JSON.parse(JSON.stringify(proof))), proof);
    assert.throws(() => dawnProofSchema.parse({ ...proof, validUntil: "soon" }));
    assert.throws(() => dawnProofSchema.parse({ clock: "Midnight" }));
  });
});

describe("the attester's answer", () => {
  it("hands out a proof at Dawn while enough of it is left", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    const out = answer({ clock: "Dawn", proof }, NOW);
    assert.equal(out.status, 200);
  });

  it("stops handing out a proof that's about to run out (the read loop has stalled)", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    assert.deepEqual(answer({ clock: "Dawn", proof }, proof.validUntil - MIN_LEFT_SECONDS + 1), { status: 503, clock: "Dawn" });
  });

  it("says why there's no proof: 409 when the Clock isn't at Dawn", () => {
    for (const clock of ["Dusk", "Eclipse", "Midnight"] as const) assert.deepEqual(answer({ clock }, NOW), { status: 409, clock });
  });

  it("never serves a Dawn proof once the Clock has left Dawn, even an unexpired one", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    assert.equal(answer({ clock: "Midnight", proof }, NOW).status, 409);
  });

  it("fails closed when it can't read the Clock or hasn't yet", async () => {
    const proof = await signDawn(attester, GATED, NOW);
    assert.deepEqual(answer({ clock: "Unreadable", proof }, NOW), { status: 503, clock: "Unreadable" });
    assert.deepEqual(answer({ clock: "Starting" }, NOW), { status: 503, clock: "Starting" });
  });
});
