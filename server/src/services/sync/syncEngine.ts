import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  fubAppointmentInvitees,
  fubAppointments,
  fubCalls,
  fubCustomFields,
  fubDealCustomFieldValues,
  fubDealCustomFields,
  fubDealPeople,
  fubDealUsers,
  fubDeals,
  fubEvents,
  fubPeople,
  fubPersonAddresses,
  fubPersonCustomFieldValues,
  fubPersonEmails,
  fubPersonPhones,
  fubPersonTags,
  fubSyncRuns,
  fubTeamUsers,
  fubTeams,
  fubTextMessages,
  fubUsers,
} from "../../db/schema.js";
import { logJson } from "../../utils/logger.js";
import { FubClient } from "../fubClient.js";

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function bool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === 0) return Boolean(v);
  if (typeof v === "string") {
    const s = v.toLowerCase();
    if (s === "true" || s === "1") return true;
    if (s === "false" || s === "0") return false;
  }
  return null;
}

function isoDate(v: unknown): Date | null {
  if (typeof v !== "string" || !v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

async function startRun(accountId: string, resource: string): Promise<string> {
  const [row] = await db
    .insert(fubSyncRuns)
    .values({ fubAccountId: accountId, resource, status: "running" })
    .returning({ id: fubSyncRuns.id });
  return row!.id;
}

async function finishRun(
  id: string,
  patch: Partial<typeof fubSyncRuns.$inferInsert>
): Promise<void> {
  await db.update(fubSyncRuns).set(patch).where(eq(fubSyncRuns.id, id));
}

function coerceCustomValue(val: unknown): {
  valueText?: string | null;
  valueNumber?: number | null;
  valueDate?: Date | null;
  valueRaw?: unknown;
} {
  if (val === null || val === undefined || val === "") return {};
  if (typeof val === "number" && Number.isFinite(val))
    return { valueNumber: val, valueRaw: val };
  if (typeof val === "boolean") return { valueText: String(val), valueRaw: val };
  if (typeof val === "string") {
    const d = isoDate(val);
    if (d && /^\d{4}-\d{2}-\d{2}/.test(val)) return { valueDate: d, valueRaw: val };
    return { valueText: val, valueRaw: val };
  }
  return { valueRaw: val, valueText: JSON.stringify(val) };
}

export async function upsertPerson(accountId: string, raw: Record<string, unknown>): Promise<void> {
  const pid = num(raw.id);
  if (pid === null) return;

  const payload = raw;
  const tags = Array.isArray(raw.tags) ? (raw.tags as unknown[]).filter((t) => typeof t === "string") : [];
  const emails = Array.isArray(raw.emails) ? (raw.emails as unknown[]) : [];
  const phones = Array.isArray(raw.phones) ? (raw.phones as unknown[]) : [];
  const addresses = Array.isArray(raw.addresses) ? (raw.addresses as unknown[]) : [];

  const customEntries = Object.entries(raw).filter(([k]) => k.startsWith("custom"));

  await db.transaction(async (tx) => {
    const [personRow] = await tx
      .insert(fubPeople)
      .values({
        fubAccountId: accountId,
        fubPersonId: pid,
        createdAtFub: isoDate(raw.created),
        updatedAtFub: isoDate(raw.updated),
        lastActivityAt: isoDate(raw.lastActivity),
        name: typeof raw.name === "string" ? raw.name : null,
        firstName: typeof raw.firstName === "string" ? raw.firstName : null,
        lastName: typeof raw.lastName === "string" ? raw.lastName : null,
        stage: typeof raw.stage === "string" ? raw.stage : null,
        stageId: num(raw.stageId),
        source: typeof raw.source === "string" ? raw.source : null,
        sourceUrl: typeof raw.sourceUrl === "string" ? raw.sourceUrl : null,
        contacted: bool(raw.contacted),
        price: num(raw.price),
        assignedUserId: num(raw.assignedUserId),
        assignedTo: typeof raw.assignedTo === "string" ? raw.assignedTo : null,
        assignedLenderId: num(raw.assignedLenderId),
        assignedLenderName:
          typeof raw.assignedLenderName === "string" ? raw.assignedLenderName : null,
        createdVia: typeof raw.createdVia === "string" ? raw.createdVia : null,
        payload,
      })
      .onConflictDoUpdate({
        target: [fubPeople.fubAccountId, fubPeople.fubPersonId],
        set: {
          createdAtFub: isoDate(raw.created),
          updatedAtFub: isoDate(raw.updated),
          lastActivityAt: isoDate(raw.lastActivity),
          name: typeof raw.name === "string" ? raw.name : null,
          firstName: typeof raw.firstName === "string" ? raw.firstName : null,
          lastName: typeof raw.lastName === "string" ? raw.lastName : null,
          stage: typeof raw.stage === "string" ? raw.stage : null,
          stageId: num(raw.stageId),
          source: typeof raw.source === "string" ? raw.source : null,
          sourceUrl: typeof raw.sourceUrl === "string" ? raw.sourceUrl : null,
          contacted: bool(raw.contacted),
          price: num(raw.price),
          assignedUserId: num(raw.assignedUserId),
          assignedTo: typeof raw.assignedTo === "string" ? raw.assignedTo : null,
          assignedLenderId: num(raw.assignedLenderId),
          assignedLenderName:
            typeof raw.assignedLenderName === "string" ? raw.assignedLenderName : null,
          createdVia: typeof raw.createdVia === "string" ? raw.createdVia : null,
          payload,
          deletedAt: null,
          syncedAt: new Date(),
        },
      })
      .returning({ id: fubPeople.id });

    const internalId = personRow!.id;

    await tx.delete(fubPersonEmails).where(eq(fubPersonEmails.personInternalId, internalId));
    await tx.delete(fubPersonPhones).where(eq(fubPersonPhones.personInternalId, internalId));
    await tx.delete(fubPersonTags).where(eq(fubPersonTags.personInternalId, internalId));
    await tx.delete(fubPersonAddresses).where(eq(fubPersonAddresses.personInternalId, internalId));
    await tx
      .delete(fubPersonCustomFieldValues)
      .where(eq(fubPersonCustomFieldValues.personInternalId, internalId));

    for (const e of emails) {
      const er = asRecord(e);
      const value = typeof er.value === "string" ? er.value : null;
      if (!value) continue;
      await tx.insert(fubPersonEmails).values({
        fubAccountId: accountId,
        personInternalId: internalId,
        value,
        type: typeof er.type === "string" ? er.type : null,
        isPrimary: num(er.isPrimary),
        status: typeof er.status === "string" ? er.status : null,
      });
    }

    for (const p of phones) {
      const pr = asRecord(p);
      const value = typeof pr.value === "string" ? pr.value : null;
      if (!value) continue;
      await tx.insert(fubPersonPhones).values({
        fubAccountId: accountId,
        personInternalId: internalId,
        value,
        type: typeof pr.type === "string" ? pr.type : null,
        status: typeof pr.status === "string" ? pr.status : null,
      });
    }

    for (const t of tags) {
      await tx.insert(fubPersonTags).values({
        fubAccountId: accountId,
        personInternalId: internalId,
        tag: String(t),
      });
    }

    for (const a of addresses) {
      const ar = asRecord(a);
      await tx.insert(fubPersonAddresses).values({
        fubAccountId: accountId,
        personInternalId: internalId,
        type: typeof ar.type === "string" ? ar.type : null,
        street: typeof ar.street === "string" ? ar.street : null,
        city: typeof ar.city === "string" ? ar.city : null,
        state: typeof ar.state === "string" ? ar.state : null,
        code: typeof ar.code === "string" ? ar.code : null,
        country: typeof ar.country === "string" ? ar.country : null,
      });
    }

    for (const [fieldName, val] of customEntries) {
      const c = coerceCustomValue(val);
      await tx.insert(fubPersonCustomFieldValues).values({
        fubAccountId: accountId,
        personInternalId: internalId,
        fieldName,
        valueText: c.valueText ?? null,
        valueNumber: c.valueNumber ?? null,
        valueDate: c.valueDate ?? null,
        valueRaw: c.valueRaw ?? null,
      });
    }
  });
}

export async function upsertDeal(accountId: string, raw: Record<string, unknown>): Promise<void> {
  const did = num(raw.id);
  if (did === null) return;

  const people = Array.isArray(raw.people) ? (raw.people as unknown[]) : [];
  const users = Array.isArray(raw.users) ? (raw.users as unknown[]) : [];

  const knownKeys = new Set([
    "id",
    "pipelineId",
    "stageId",
    "enteredStageAt",
    "name",
    "title",
    "type",
    "status",
    "price",
    "createdAt",
    "orderWeight",
    "description",
    "projectedCloseDate",
    "people",
    "users",
    "agentCommission",
    "teamCommission",
  ]);

  await db.transaction(async (tx) => {
    const title =
      (typeof raw.name === "string" && raw.name) ||
      (typeof raw.title === "string" && raw.title) ||
      null;

    const [dealRow] = await tx
      .insert(fubDeals)
      .values({
        fubAccountId: accountId,
        fubDealId: did,
        pipelineId: num(raw.pipelineId),
        stageId: num(raw.stageId),
        enteredStageAt: isoDate(raw.enteredStageAt),
        name: title,
        dealType: num(raw.type),
        status: typeof raw.status === "string" ? raw.status : null,
        price: num(raw.price),
        projectedCloseDate: isoDate(raw.projectedCloseDate),
        description: typeof raw.description === "string" ? raw.description : null,
        agentCommission:
          typeof raw.agentCommission === "number" ? raw.agentCommission : num(raw.agentCommission),
        teamCommission:
          typeof raw.teamCommission === "number" ? raw.teamCommission : num(raw.teamCommission),
        createdAtFub: isoDate(raw.createdAt),
        payload: raw,
      })
      .onConflictDoUpdate({
        target: [fubDeals.fubAccountId, fubDeals.fubDealId],
        set: {
          pipelineId: num(raw.pipelineId),
          stageId: num(raw.stageId),
          enteredStageAt: isoDate(raw.enteredStageAt),
          name: title,
          dealType: num(raw.type),
          status: typeof raw.status === "string" ? raw.status : null,
          price: num(raw.price),
          projectedCloseDate: isoDate(raw.projectedCloseDate),
          description: typeof raw.description === "string" ? raw.description : null,
          agentCommission:
            typeof raw.agentCommission === "number"
              ? raw.agentCommission
              : num(raw.agentCommission),
          teamCommission:
            typeof raw.teamCommission === "number"
              ? raw.teamCommission
              : num(raw.teamCommission),
          createdAtFub: isoDate(raw.createdAt),
          payload: raw,
          syncedAt: new Date(),
        },
      })
      .returning({ id: fubDeals.id });

    const internalDealId = dealRow!.id;

    await tx.delete(fubDealPeople).where(eq(fubDealPeople.dealInternalId, internalDealId));
    await tx.delete(fubDealUsers).where(eq(fubDealUsers.dealInternalId, internalDealId));
    await tx
      .delete(fubDealCustomFieldValues)
      .where(eq(fubDealCustomFieldValues.dealInternalId, internalDealId));

    for (const p of people) {
      const pr = asRecord(p);
      const id = num(pr.id);
      if (id === null) continue;
      await tx.insert(fubDealPeople).values({
        fubAccountId: accountId,
        dealInternalId: internalDealId,
        fubPersonId: id,
        name: typeof pr.name === "string" ? pr.name : null,
      });
    }

    for (const u of users) {
      const ur = asRecord(u);
      const id = num(ur.id);
      if (id === null) continue;
      await tx.insert(fubDealUsers).values({
        fubAccountId: accountId,
        dealInternalId: internalDealId,
        fubUserId: id,
        name: typeof ur.name === "string" ? ur.name : null,
      });
    }

    for (const [k, val] of Object.entries(raw)) {
      if (knownKeys.has(k)) continue;
      if (!k.startsWith("custom")) continue;
      const c = coerceCustomValue(val);
      await tx.insert(fubDealCustomFieldValues).values({
        fubAccountId: accountId,
        dealInternalId: internalDealId,
        fieldName: k,
        valueText: c.valueText ?? null,
        valueNumber: c.valueNumber ?? null,
        valueDate: c.valueDate ?? null,
        valueRaw: c.valueRaw ?? null,
      });
    }
  });
}

export async function upsertAppointment(accountId: string, raw: Record<string, unknown>): Promise<void> {
  const aid = num(raw.id);
  if (aid === null) return;

  const typeObj = asRecord(raw.type);
  const outcomeObj = asRecord(raw.outcome);

  await db.transaction(async (tx) => {
    const [appt] = await tx
      .insert(fubAppointments)
      .values({
        fubAccountId: accountId,
        fubAppointmentId: aid,
        createdAtFub: isoDate(raw.created),
        updatedAtFub: isoDate(raw.updated),
        title: typeof raw.title === "string" ? raw.title : null,
        description: typeof raw.description === "string" ? raw.description : null,
        startAt: isoDate(raw.start),
        endAt: isoDate(raw.end),
        allDay: bool(raw.allDay),
        originFub: bool(raw.originFub),
        location: typeof raw.location === "string" ? raw.location : null,
        typeId: num(raw.typeId),
        typeLabel: typeof typeObj.name === "string" ? typeObj.name : null,
        outcomeId: num(raw.outcomeId),
        outcomeLabel: typeof outcomeObj.name === "string" ? outcomeObj.name : null,
        isEditable: bool(raw.isEditable),
        detailsVisible: bool(raw.detailsVisible),
        createdById: num(raw.createdById),
        payload: raw,
      })
      .onConflictDoUpdate({
        target: [fubAppointments.fubAccountId, fubAppointments.fubAppointmentId],
        set: {
          createdAtFub: isoDate(raw.created),
          updatedAtFub: isoDate(raw.updated),
          title: typeof raw.title === "string" ? raw.title : null,
          description: typeof raw.description === "string" ? raw.description : null,
          startAt: isoDate(raw.start),
          endAt: isoDate(raw.end),
          allDay: bool(raw.allDay),
          originFub: bool(raw.originFub),
          location: typeof raw.location === "string" ? raw.location : null,
          typeId: num(raw.typeId),
          typeLabel: typeof typeObj.name === "string" ? typeObj.name : null,
          outcomeId: num(raw.outcomeId),
          outcomeLabel: typeof outcomeObj.name === "string" ? outcomeObj.name : null,
          isEditable: bool(raw.isEditable),
          detailsVisible: bool(raw.detailsVisible),
          createdById: num(raw.createdById),
          payload: raw,
          syncedAt: new Date(),
        },
      })
      .returning({ id: fubAppointments.id });

    const internalId = appt!.id;
    await tx
      .delete(fubAppointmentInvitees)
      .where(eq(fubAppointmentInvitees.appointmentInternalId, internalId));

    const invitees = Array.isArray(raw.invitees) ? (raw.invitees as unknown[]) : [];
    for (const inv of invitees) {
      const ir = asRecord(inv);
      await tx.insert(fubAppointmentInvitees).values({
        fubAccountId: accountId,
        appointmentInternalId: internalId,
        userId: num(ir.userId),
        personId: num(ir.personId),
        name: typeof ir.name === "string" ? ir.name : null,
        email: typeof ir.email === "string" ? ir.email : null,
      });
    }
  });
}

export async function upsertCallRecord(accountId: string, c: Record<string, unknown>): Promise<void> {
  const cid = num(c.id);
  if (cid === null) return;

  await db
    .insert(fubCalls)
    .values({
      fubAccountId: accountId,
      fubCallId: cid,
      createdAtFub: isoDate(c.created),
      updatedAtFub: isoDate(c.updated),
      personId: num(c.personId),
      userId: num(c.userId),
      userName: typeof c.userName === "string" ? c.userName : null,
      phone: typeof c.phone === "string" ? c.phone : null,
      note: typeof c.note === "string" ? c.note : null,
      outcome: typeof c.outcome === "string" ? c.outcome : null,
      isIncoming: bool(c.isIncoming),
      duration: num(c.duration),
      ringDuration: num(c.ringDuration),
      payload: c,
    })
    .onConflictDoUpdate({
      target: [fubCalls.fubAccountId, fubCalls.fubCallId],
      set: {
        createdAtFub: isoDate(c.created),
        updatedAtFub: isoDate(c.updated),
        personId: num(c.personId),
        userId: num(c.userId),
        userName: typeof c.userName === "string" ? c.userName : null,
        phone: typeof c.phone === "string" ? c.phone : null,
        note: typeof c.note === "string" ? c.note : null,
        outcome: typeof c.outcome === "string" ? c.outcome : null,
        isIncoming: bool(c.isIncoming),
        duration: num(c.duration),
        ringDuration: num(c.ringDuration),
        payload: c,
        syncedAt: new Date(),
      },
    });
}

export async function upsertTextMessageRecord(
  accountId: string,
  t: Record<string, unknown>
): Promise<void> {
  const tid = num(t.id);
  if (tid === null) return;

  await db
    .insert(fubTextMessages)
    .values({
      fubAccountId: accountId,
      fubTextId: tid,
      createdAtFub: isoDate(t.created),
      updatedAtFub: isoDate(t.updated),
      personId: num(t.personId),
      userId: num(t.userId),
      userName: typeof t.userName === "string" ? t.userName : null,
      status: typeof t.status === "string" ? t.status : null,
      message: typeof t.message === "string" ? t.message : null,
      fromNumber: typeof t.fromNumber === "string" ? t.fromNumber : null,
      toNumber: typeof t.toNumber === "string" ? t.toNumber : null,
      sentAt: isoDate(t.sent),
      isIncoming: bool(t.isIncoming),
      archived: bool(t.archived),
      read: bool(t.read),
      groupTextId: num(t.groupTextId),
      isExternal: bool(t.isExternal),
      systemName: typeof t.systemName === "string" ? t.systemName : null,
      payload: t,
    })
    .onConflictDoUpdate({
      target: [fubTextMessages.fubAccountId, fubTextMessages.fubTextId],
      set: {
        createdAtFub: isoDate(t.created),
        updatedAtFub: isoDate(t.updated),
        personId: num(t.personId),
        userId: num(t.userId),
        userName: typeof t.userName === "string" ? t.userName : null,
        status: typeof t.status === "string" ? t.status : null,
        message: typeof t.message === "string" ? t.message : null,
        fromNumber: typeof t.fromNumber === "string" ? t.fromNumber : null,
        toNumber: typeof t.toNumber === "string" ? t.toNumber : null,
        sentAt: isoDate(t.sent),
        isIncoming: bool(t.isIncoming),
        archived: bool(t.archived),
        read: bool(t.read),
        groupTextId: num(t.groupTextId),
        isExternal: bool(t.isExternal),
        systemName: typeof t.systemName === "string" ? t.systemName : null,
        payload: t,
        syncedAt: new Date(),
      },
    });
}

export async function upsertEventRecord(accountId: string, ev: Record<string, unknown>): Promise<void> {
  const eid = num(ev.id);
  if (eid === null) return;

  await db
    .insert(fubEvents)
    .values({
      fubAccountId: accountId,
      fubEventId: eid,
      personId: num(ev.personId),
      eventType: typeof ev.type === "string" ? ev.type : null,
      source: typeof ev.source === "string" ? ev.source : null,
      systemName: typeof ev.system === "string" ? ev.system : null,
      createdAtFub: isoDate(ev.created),
      payload: ev,
    })
    .onConflictDoUpdate({
      target: [fubEvents.fubAccountId, fubEvents.fubEventId],
      set: {
        personId: num(ev.personId),
        eventType: typeof ev.type === "string" ? ev.type : null,
        source: typeof ev.source === "string" ? ev.source : null,
        systemName: typeof ev.system === "string" ? ev.system : null,
        createdAtFub: isoDate(ev.created),
        payload: ev,
        syncedAt: new Date(),
      },
    });
}

export async function markPeopleDeleted(accountId: string, ids: number[]): Promise<void> {
  if (!ids.length) return;
  await db
    .update(fubPeople)
    .set({ deletedAt: new Date(), syncedAt: new Date() })
    .where(and(eq(fubPeople.fubAccountId, accountId), inArray(fubPeople.fubPersonId, ids)));
}

export async function syncUsers(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/users", ["users"], {
    fields: "id,created,updated,name,firstName,lastName,email,phone,role,status,timezone,isOwner,teamLeaderOf,teamIds,groups",
  })) {
    for (const row of batch) {
      const u = asRecord(row);
      const uid = num(u.id);
      if (uid === null) continue;

      await db
        .insert(fubUsers)
        .values({
          fubAccountId: accountId,
          fubUserId: uid,
          createdAtFub: isoDate(u.created),
          updatedAtFub: isoDate(u.updated),
          name: typeof u.name === "string" ? u.name : null,
          firstName: typeof u.firstName === "string" ? u.firstName : null,
          lastName: typeof u.lastName === "string" ? u.lastName : null,
          email: typeof u.email === "string" ? u.email : null,
          phone: typeof u.phone === "string" ? u.phone : null,
          role: typeof u.role === "string" ? u.role : null,
          status: typeof u.status === "string" ? u.status : null,
          timezone: typeof u.timezone === "string" ? u.timezone : null,
          isOwner: bool(u.isOwner),
          teamLeaderOf: Array.isArray(u.teamLeaderOf) ? (u.teamLeaderOf as number[]) : null,
          teamIds: Array.isArray(u.teamIds) ? (u.teamIds as number[]) : null,
          payload: u,
        })
        .onConflictDoUpdate({
          target: [fubUsers.fubAccountId, fubUsers.fubUserId],
          set: {
            createdAtFub: isoDate(u.created),
            updatedAtFub: isoDate(u.updated),
            name: typeof u.name === "string" ? u.name : null,
            firstName: typeof u.firstName === "string" ? u.firstName : null,
            lastName: typeof u.lastName === "string" ? u.lastName : null,
            email: typeof u.email === "string" ? u.email : null,
            phone: typeof u.phone === "string" ? u.phone : null,
            role: typeof u.role === "string" ? u.role : null,
            status: typeof u.status === "string" ? u.status : null,
            timezone: typeof u.timezone === "string" ? u.timezone : null,
            isOwner: bool(u.isOwner),
            teamLeaderOf: Array.isArray(u.teamLeaderOf) ? (u.teamLeaderOf as number[]) : null,
            teamIds: Array.isArray(u.teamIds) ? (u.teamIds as number[]) : null,
            payload: u,
            syncedAt: new Date(),
            deletedAtFub: null,
          },
        });

      n += 1;
    }
  }
  return n;
}

export async function syncTeams(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/teams", ["teams"])) {
    for (const row of batch) {
      const t = asRecord(row);
      const tid = num(t.id);
      if (tid === null) continue;

      await db
        .insert(fubTeams)
        .values({
          fubAccountId: accountId,
          fubTeamId: tid,
          name: typeof t.name === "string" ? t.name : null,
          payload: t,
        })
        .onConflictDoUpdate({
          target: [fubTeams.fubAccountId, fubTeams.fubTeamId],
          set: {
            name: typeof t.name === "string" ? t.name : null,
            payload: t,
            syncedAt: new Date(),
          },
        });

      await db.delete(fubTeamUsers).where(
        and(eq(fubTeamUsers.fubAccountId, accountId), eq(fubTeamUsers.fubTeamId, tid))
      );

      const userIds = Array.isArray(t.userIds) ? (t.userIds as unknown[]) : [];
      const leaderIds = Array.isArray(t.leaderIds) ? (t.leaderIds as unknown[]) : [];
      const leaderSet = new Set(
        leaderIds.map((x) => num(x)).filter((x): x is number => x !== null)
      );

      const memberIds = new Set<number>();
      for (const uidRaw of [...userIds, ...leaderIds]) {
        const uid = num(uidRaw);
        if (uid !== null) memberIds.add(uid);
      }

      for (const uid of memberIds) {
        await db.insert(fubTeamUsers).values({
          fubAccountId: accountId,
          fubTeamId: tid,
          fubUserId: uid,
          isLeader: leaderSet.has(uid),
        });
      }

      n += 1;
    }
  }
  return n;
}

export async function syncCustomFields(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/customFields", ["customFields", "customfields"])) {
    for (const row of batch) {
      const f = asRecord(row);
      const fid = num(f.id);
      if (fid === null) continue;
      const name = typeof f.name === "string" ? f.name : null;
      if (!name) continue;

      await db
        .insert(fubCustomFields)
        .values({
          fubAccountId: accountId,
          fubFieldId: fid,
          label: typeof f.label === "string" ? f.label : null,
          name,
          fieldType: typeof f.type === "string" ? f.type : null,
          isRecurring: bool(f.isRecurring),
          choices: Array.isArray(f.choices) ? (f.choices as string[]) : null,
          payload: f,
        })
        .onConflictDoUpdate({
          target: [fubCustomFields.fubAccountId, fubCustomFields.fubFieldId],
          set: {
            label: typeof f.label === "string" ? f.label : null,
            name,
            fieldType: typeof f.type === "string" ? f.type : null,
            isRecurring: bool(f.isRecurring),
            choices: Array.isArray(f.choices) ? (f.choices as string[]) : null,
            payload: f,
            syncedAt: new Date(),
          },
        });
      n += 1;
    }
  }
  return n;
}

export async function syncDealCustomFields(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/dealCustomFields", [
      "dealCustomfields",
      "dealCustomFields",
    ])) {
    for (const row of batch) {
      const f = asRecord(row);
      const fid = num(f.id);
      if (fid === null) continue;
      const name = typeof f.name === "string" ? f.name : null;
      if (!name) continue;

      await db
        .insert(fubDealCustomFields)
        .values({
          fubAccountId: accountId,
          fubFieldId: fid,
          label: typeof f.label === "string" ? f.label : null,
          name,
          fieldType: typeof f.type === "string" ? f.type : null,
          orderWeight: num(f.orderWeight),
          hideIfEmpty: bool(f.hideIfEmpty),
          readOnly: bool(f.readOnly),
          choices: Array.isArray(f.choices) ? (f.choices as string[]) : null,
          payload: f,
        })
        .onConflictDoUpdate({
          target: [fubDealCustomFields.fubAccountId, fubDealCustomFields.fubFieldId],
          set: {
            label: typeof f.label === "string" ? f.label : null,
            name,
            fieldType: typeof f.type === "string" ? f.type : null,
            orderWeight: num(f.orderWeight),
            hideIfEmpty: bool(f.hideIfEmpty),
            readOnly: bool(f.readOnly),
            choices: Array.isArray(f.choices) ? (f.choices as string[]) : null,
            payload: f,
            syncedAt: new Date(),
          },
        });
      n += 1;
    }
  }
  return n;
}

export async function syncPeople(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/people", ["people"], {
    fields: "allFields",
    includeTrash: "true",
  })) {
    for (const row of batch) {
      await upsertPerson(accountId, asRecord(row));
      n += 1;
    }
  }
  return n;
}

export async function syncCalls(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/calls", ["calls"])) {
    for (const row of batch) {
      const c = asRecord(row);
      if (num(c.id) === null) continue;
      await upsertCallRecord(accountId, c);
      n += 1;
    }
  }
  return n;
}

async function syncTextMessagesPaginated(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  try {
    for await (const batch of client.paginate("/textMessages", ["textmessages", "textMessages"])) {
      for (const row of batch) {
        const t = asRecord(row);
        if (num(t.id) === null) continue;
        await upsertTextMessageRecord(accountId, t);
        n += 1;
      }
    }
  } catch (e) {
    logJson("sync_textmessages_pagination_failed", { error: String(e) });
    throw e;
  }
  return n;
}

export async function syncTextMessages(client: FubClient, accountId: string): Promise<number> {
  try {
    return await syncTextMessagesPaginated(client, accountId);
  } catch {
    let n = 0;
    const peopleRows = await db
      .select({ fubPersonId: fubPeople.fubPersonId })
      .from(fubPeople)
      .where(and(eq(fubPeople.fubAccountId, accountId), sql`${fubPeople.deletedAt} IS NULL`));

    for (const p of peopleRows) {
      for await (const batch of client.paginate("/textMessages", ["textmessages", "textMessages"], {
        personId: p.fubPersonId,
      })) {
        for (const row of batch) {
          const t = asRecord(row);
          if (num(t.id) === null) continue;
          await upsertTextMessageRecord(accountId, t);
          n += 1;
        }
      }
    }
    return n;
  }
}

export async function syncAppointments(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/appointments", ["appointments"])) {
    for (const row of batch) {
      await upsertAppointment(accountId, asRecord(row));
      n += 1;
    }
  }
  return n;
}

export async function syncDeals(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/deals", ["deals"])) {
    for (const row of batch) {
      await upsertDeal(accountId, asRecord(row));
      n += 1;
    }
  }
  return n;
}

export async function syncEvents(client: FubClient, accountId: string): Promise<number> {
  let n = 0;
  for await (const batch of client.paginate("/events", ["events"])) {
    for (const row of batch) {
      const ev = asRecord(row);
      if (num(ev.id) === null) continue;
      await upsertEventRecord(accountId, ev);
      n += 1;
    }
  }
  return n;
}

export type SyncResourceName =
  | "users"
  | "teams"
  | "customFields"
  | "dealCustomFields"
  | "people"
  | "calls"
  | "textMessages"
  | "appointments"
  | "deals"
  | "events";

export async function syncResource(
  client: FubClient,
  accountId: string,
  resource: SyncResourceName
): Promise<number> {
  const runId = await startRun(accountId, resource);
  try {
    let count = 0;
    switch (resource) {
      case "users":
        count = await syncUsers(client, accountId);
        break;
      case "teams":
        count = await syncTeams(client, accountId);
        break;
      case "customFields":
        count = await syncCustomFields(client, accountId);
        break;
      case "dealCustomFields":
        count = await syncDealCustomFields(client, accountId);
        break;
      case "people":
        count = await syncPeople(client, accountId);
        break;
      case "calls":
        count = await syncCalls(client, accountId);
        break;
      case "textMessages":
        count = await syncTextMessages(client, accountId);
        break;
      case "appointments":
        count = await syncAppointments(client, accountId);
        break;
      case "deals":
        count = await syncDeals(client, accountId);
        break;
      case "events":
        count = await syncEvents(client, accountId);
        break;
    }

    await finishRun(runId, {
      status: "completed",
      recordsProcessed: count,
      completedAt: new Date(),
      errorMessage: null,
    });

    logJson("fub_sync_completed", { accountId, resource, count });
    return count;
  } catch (e) {
    await finishRun(runId, {
      status: "failed",
      completedAt: new Date(),
      errorMessage: String(e),
    });
    logJson("fub_sync_failed", { accountId, resource, error: String(e) });
    throw e;
  }
}

export const SYNC_ORDER: SyncResourceName[] = [
  "users",
  "teams",
  "customFields",
  "dealCustomFields",
  "people",
  "calls",
  "textMessages",
  "appointments",
  "deals",
  "events",
];
