import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/client.js";
import {
  fubAppointments,
  fubCalls,
  fubDeals,
  fubTextMessages,
  fubWebhookEvents,
} from "../db/schema.js";
import { FubClient, pickCollection } from "./fubClient.js";
import {
  markPeopleDeleted,
  upsertAppointment,
  upsertCallRecord,
  upsertDeal,
  upsertEventRecord,
  upsertPerson,
  upsertTextMessageRecord,
} from "./sync/syncEngine.js";

export type FubWebhookPayload = {
  eventId?: string;
  eventCreated?: string;
  event: string;
  resourceIds?: Array<number | string>;
  uri?: string | null;
  data?: Record<string, unknown>;
};

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function normalizeIds(ids: Array<number | string> | undefined): number[] {
  if (!ids?.length) return [];
  return ids.map((x) => num(x)).filter((x): x is number => x !== null);
}

function extractPeople(data: unknown): Record<string, unknown>[] {
  const list = pickCollection(data, ["people"]);
  if (list.length) return list.map(asRecord);
  const o = asRecord(data);
  if (o.person) return [asRecord(o.person)];
  if (num(o.id) !== null) return [o];
  return [];
}

function extractDeals(data: unknown): Record<string, unknown>[] {
  const list = pickCollection(data, ["deals"]);
  if (list.length) return list.map(asRecord);
  const o = asRecord(data);
  if (o.deal) return [asRecord(o.deal)];
  if (num(o.id) !== null) return [o];
  return [];
}

function extractCalls(data: unknown): Record<string, unknown>[] {
  const list = pickCollection(data, ["calls"]);
  if (list.length) return list.map(asRecord);
  const o = asRecord(data);
  if (o.call) return [asRecord(o.call)];
  if (num(o.id) !== null) return [o];
  return [];
}

function extractTextMessages(data: unknown): Record<string, unknown>[] {
  const list = pickCollection(data, ["textmessages", "textMessages"]);
  if (list.length) return list.map(asRecord);
  const o = asRecord(data);
  if (num(o.id) !== null) return [o];
  return [];
}

function extractAppointments(data: unknown): Record<string, unknown>[] {
  const list = pickCollection(data, ["appointments"]);
  if (list.length) return list.map(asRecord);
  const o = asRecord(data);
  if (num(o.id) !== null) return [o];
  return [];
}

function extractEvents(data: unknown): Record<string, unknown>[] {
  const list = pickCollection(data, ["events"]);
  if (list.length) return list.map(asRecord);
  const o = asRecord(data);
  if (num(o.id) !== null) return [o];
  return [];
}

async function ingestFromUri(
  client: FubClient,
  accountId: string,
  uri: string,
  kind: "people" | "deals" | "calls" | "textMessages" | "appointments" | "events"
): Promise<void> {
  const data = await client.fetchAbsolute(uri, { operation: `webhook GET ${kind}` });
  switch (kind) {
    case "people":
      for (const p of extractPeople(data)) await upsertPerson(accountId, p);
      return;
    case "deals":
      for (const d of extractDeals(data)) await upsertDeal(accountId, d);
      return;
    case "calls":
      for (const c of extractCalls(data)) await upsertCallRecord(accountId, c);
      return;
    case "textMessages":
      for (const t of extractTextMessages(data)) await upsertTextMessageRecord(accountId, t);
      return;
    case "appointments":
      for (const a of extractAppointments(data)) await upsertAppointment(accountId, a);
      return;
    case "events":
      for (const e of extractEvents(data)) await upsertEventRecord(accountId, e);
      return;
    default: {
      const _exhaustive: never = kind;
      void _exhaustive;
    }
  }
}

async function deleteDeals(accountId: string, ids: number[]): Promise<void> {
  if (!ids.length) return;
  await db
    .delete(fubDeals)
    .where(and(eq(fubDeals.fubAccountId, accountId), inArray(fubDeals.fubDealId, ids)));
}

async function deleteCalls(accountId: string, ids: number[]): Promise<void> {
  if (!ids.length) return;
  await db
    .delete(fubCalls)
    .where(and(eq(fubCalls.fubAccountId, accountId), inArray(fubCalls.fubCallId, ids)));
}

async function deleteTexts(accountId: string, ids: number[]): Promise<void> {
  if (!ids.length) return;
  await db
    .delete(fubTextMessages)
    .where(and(eq(fubTextMessages.fubAccountId, accountId), inArray(fubTextMessages.fubTextId, ids)));
}

async function deleteAppointments(accountId: string, ids: number[]): Promise<void> {
  if (!ids.length) return;
  await db
    .delete(fubAppointments)
    .where(
      and(eq(fubAppointments.fubAccountId, accountId), inArray(fubAppointments.fubAppointmentId, ids))
    );
}

export async function processWebhookRow(row: typeof fubWebhookEvents.$inferSelect): Promise<void> {
  if (!row.fubAccountId) throw new Error("Webhook row missing fubAccountId");

  if (!row.signatureValid) {
    throw new Error("Invalid FUB-Signature — not processing");
  }

  const payload = row.payloadJson as FubWebhookPayload;
  const event = payload.event;
  const accountId = row.fubAccountId;
  const ids = normalizeIds(payload.resourceIds);
  const uri = payload.uri ?? undefined;

  const client = new FubClient();

  switch (event) {
    case "peopleCreated":
    case "peopleUpdated":
    case "peopleTagsCreated":
    case "peopleStageUpdated":
      if (uri) await ingestFromUri(client, accountId, uri, "people");
      break;

    case "peopleDeleted":
      await markPeopleDeleted(accountId, ids);
      break;

    case "dealsCreated":
    case "dealsUpdated":
      if (uri) await ingestFromUri(client, accountId, uri, "deals");
      break;

    case "dealsDeleted":
      await deleteDeals(accountId, ids);
      break;

    case "callsCreated":
    case "callsUpdated":
      if (uri) await ingestFromUri(client, accountId, uri, "calls");
      break;

    case "callsDeleted":
      await deleteCalls(accountId, ids);
      break;

    case "textMessagesCreated":
    case "textMessagesUpdated":
      if (uri) await ingestFromUri(client, accountId, uri, "textMessages");
      break;

    case "textMessagesDeleted":
      await deleteTexts(accountId, ids);
      break;

    case "appointmentsCreated":
    case "appointmentsUpdated":
      if (uri) await ingestFromUri(client, accountId, uri, "appointments");
      break;

    case "appointmentsDeleted":
      await deleteAppointments(accountId, ids);
      break;

    case "eventsCreated":
      if (uri) await ingestFromUri(client, accountId, uri, "events");
      break;

    default:
      logWebhookSkipped(event);
  }
}

function logWebhookSkipped(event: string): void {
  console.log(JSON.stringify({ ts: new Date().toISOString(), event: "webhook_event_skipped", eventType: event }));
}
