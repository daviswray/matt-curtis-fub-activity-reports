import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { fubWebhookEvents } from "../db/schema.js";
import { ensureDefaultAccount } from "../services/accountService.js";
import type { FubWebhookPayload } from "../services/webhookProcessor.js";
import { verifyFubWebhookSignature } from "../utils/webhookSignature.js";

export const webhooksRouter = Router();

webhooksRouter.post("/fub/:slug", async (req, res) => {
  const slug = req.params.slug;
  const account = await ensureDefaultAccount(slug);

  const payload = req.body as FubWebhookPayload;
  const eventId = typeof payload.eventId === "string" ? payload.eventId : null;
  if (!eventId) {
    res.status(400).json({ error: "Missing eventId" });
    return;
  }

  const rawBody =
    typeof req.rawBody === "string" && req.rawBody.length > 0
      ? req.rawBody
      : JSON.stringify(req.body ?? {});

  const sigHeader =
    (req.headers["fub-signature"] as string | undefined) ??
    (req.headers["FUB-Signature"] as string | undefined);

  const systemKey = process.env.FUB_SYSTEM_KEY ?? "";
  const signatureValid = verifyFubWebhookSignature(rawBody, sigHeader, systemKey);

  const dup = await db
    .select({ id: fubWebhookEvents.id })
    .from(fubWebhookEvents)
    .where(eq(fubWebhookEvents.eventId, eventId))
    .limit(1);

  if (dup[0]) {
    res.status(204).end();
    return;
  }

  await db.insert(fubWebhookEvents).values({
    fubAccountId: account.id,
    eventId,
    eventName: payload.event ?? "unknown",
    resourceIds: (payload.resourceIds ?? null) as unknown as number[] | string[] | null,
    uri: payload.uri ?? null,
    payloadJson: payload as unknown as Record<string, unknown>,
    signatureHeader: sigHeader ?? null,
    signatureValid,
    processingStatus: "pending",
  });

  res.status(200).json({ ok: true, queued: true });
});
