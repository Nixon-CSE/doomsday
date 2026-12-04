import { type Address, type Hex, isAddressEqual, recoverMessageAddress } from "viem";
import { z } from "zod";

export interface Publisher {
  address: Address;
  name: string;
  /** Drill publishers' items are always labelled drill: true. */
  drill: boolean;
}

export const publishBody = z.object({
  title: z.string().min(1).max(280),
  url: z.url(),
  source: z.string().min(1).max(64),
  issuedAt: z.number().int().positive(),
  signature: z.string().regex(/^0x[0-9a-fA-F]{130}$/),
});
export type PublishBody = z.infer<typeof publishBody>;

/** What a publisher signs (EIP-191 personal_sign). Field order is fixed so both sides agree. */
export function publishMessage(b: Omit<PublishBody, "signature">): string {
  return `doomsday-herald publish\n${JSON.stringify({ title: b.title, url: b.url, source: b.source, issuedAt: b.issuedAt })}`;
}

const MAX_SKEW_S = 300;

export class PublisherRegistry {
  readonly #publishers: Publisher[];
  readonly #usedSignatures = new Set<string>();

  constructor(publishers: Publisher[]) {
    this.#publishers = publishers;
  }

  /** Returns the publisher behind a valid, fresh, never-seen signature; throws otherwise. */
  async verify(body: PublishBody, nowS = Math.floor(Date.now() / 1000)): Promise<Publisher> {
    if (Math.abs(nowS - body.issuedAt) > MAX_SKEW_S) throw new PublishError(401, "stale or future issuedAt");
    if (this.#usedSignatures.has(body.signature)) throw new PublishError(409, "replayed signature");

    const signer = await recoverMessageAddress({ message: publishMessage(body), signature: body.signature as Hex });
    const publisher = this.#publishers.find((p) => isAddressEqual(p.address, signer));
    if (!publisher) throw new PublishError(403, "unknown publisher");

    this.#usedSignatures.add(body.signature);
    return publisher;
  }
}

export class PublishError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
