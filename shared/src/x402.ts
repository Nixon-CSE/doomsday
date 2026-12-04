import { x402Client, x402HTTPClient } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { NETWORK, parseKey } from "./hedera.ts";

export interface PaidResponse {
  res: Response;
  /** Hedera transaction id of the settled payment, when the server reports one. */
  settlement?: string;
}

/**
 * A fetch that pays x402 challenges in HBAR from the given account, and refuses any challenge that
 * asks for more than `maxTinybars` or for anything other than HBAR.
 */
export function paidFetcher(account: string, keyHex: string, maxTinybars: bigint): (url: string) => Promise<PaidResponse> {
  const signer = createClientHederaSigner(account, parseKey(keyHex), { network: NETWORK });
  const client = new x402Client().register(NETWORK, new ExactHederaScheme(signer)).setSpendControls({
    allowedAssets: [{ network: NETWORK, asset: "0.0.0", maxAmountPerPayment: maxTinybars.toString() }],
  });
  const paid = wrapFetchWithPayment(fetch, client);
  const http = new x402HTTPClient(client);

  return async (url) => {
    const res = await paid(url);
    if (!res.headers.get("PAYMENT-RESPONSE")) return { res };
    const settlement = http.getPaymentSettleResponse((name) => res.headers.get(name)).transaction;
    return settlement ? { res, settlement } : { res };
  };
}
