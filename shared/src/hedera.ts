import { AccountId, Client, PrivateKey } from "@hiero-ledger/sdk";

export const NETWORK = "hedera:testnet" as const;

export function hashscanTx(txId: string): string {
  return `https://hashscan.io/testnet/transaction/${encodeURIComponent(txId)}`;
}

export function parseKey(hex: string): PrivateKey {
  return PrivateKey.fromStringECDSA(hex.replace(/^0x/i, ""));
}

/** Testnet client that signs and pays as the given account. Caller closes it. */
export function testnetClient(account: string, keyHex: string): Client {
  return Client.forTestnet().setOperator(AccountId.fromString(account), parseKey(keyHex));
}
