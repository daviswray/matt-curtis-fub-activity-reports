import "../config/env.js";
import { asc, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { fubWebhookEvents } from "../db/schema.js";
import { getFubConfig } from "../config/env.js";
import { processWebhookRow } from "../services/webhookProcessor.js";

async function main(): Promise<void> {
  getFubConfig();

  const pending = await db
    .select()
    .from(fubWebhookEvents)
    .where(eq(fubWebhookEvents.processingStatus, "pending"))
    .orderBy(asc(fubWebhookEvents.receivedAt))
    .limit(100);

  for (const row of pending) {
    const attempts = row.attempts + 1;
    await db
      .update(fubWebhookEvents)
      .set({ attempts })
      .where(eq(fubWebhookEvents.id, row.id));

    try {
      await processWebhookRow(row);
      await db
        .update(fubWebhookEvents)
        .set({
          processingStatus: "processed",
          processedAt: new Date(),
          lastError: null,
        })
        .where(eq(fubWebhookEvents.id, row.id));
      console.error(`Processed webhook ${row.eventId}`);
    } catch (e) {
      await db
        .update(fubWebhookEvents)
        .set({
          processingStatus: "failed",
          lastError: String(e),
        })
        .where(eq(fubWebhookEvents.id, row.id));
      console.error(`Failed webhook ${row.eventId}:`, e);
    }
  }

  if (!pending.length) console.error("No pending webhooks.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
