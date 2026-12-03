import express, { type Express } from "express";
import { paymentMiddleware, type x402ResourceServer } from "@x402/express";
import { NETWORK } from "@doomsday/shared";
import { z } from "zod";
import type { ItemStore } from "./store.ts";

export interface HeraldOptions {
  store: ItemStore;
  resourceServer: x402ResourceServer;
  /** Herald's own account; reads are paid to it. */
  payTo: string;
  priceTinybars: bigint;
  /** Off in tests, where there is no facilitator to sync with. */
  syncFacilitatorOnStart?: boolean;
}

export const MAX_PAGE = 50;

const itemsQuery = z.object({
  since: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE).default(20),
});

export function createApp(opts: HeraldOptions): Express {
  const app = express();
  app.disable("x-powered-by");

  app.get("/health", (_req, res) => {
    res.json({ ok: true, latestSeq: opts.store.latestSeq });
  });

  app.use(
    paymentMiddleware(
      {
        "GET /items": {
          accepts: {
            scheme: "exact",
            network: NETWORK,
            payTo: opts.payTo,
            price: { asset: "0.0.0", amount: opts.priceTinybars.toString() },
            maxTimeoutSeconds: 120,
          },
          description: "Doomsday Herald: one page of news items",
          mimeType: "application/json",
        },
      },
      opts.resourceServer,
      undefined,
      undefined,
      opts.syncFacilitatorOnStart ?? true,
    ),
  );

  app.get("/items", (req, res) => {
    // The middleware has already settled payment by the time we get here, so a bad query
    // still returns a (cheap) 400 rather than a free page.
    const parsed = itemsQuery.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "bad query", issues: parsed.error.issues.map((i) => i.message) });
      return;
    }
    const { since, limit } = parsed.data;
    res.json({ items: opts.store.list(since, limit), latestSeq: opts.store.latestSeq });
  });

  return app;
}
