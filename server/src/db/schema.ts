import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** Connected Follow Up Boss account (tenant). */
export const fubAccounts = pgTable(
  "fub_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("fub_accounts_slug_uidx").on(t.slug)]
);

/** Tracks bulk / incremental sync jobs per resource. */
export const fubSyncRuns = pgTable(
  "fub_sync_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    resource: text("resource").notNull(),
    status: text("status").notNull().default("running"),
    offsetLast: integer("offset_last").default(0),
    recordsProcessed: integer("records_processed").default(0),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("fub_sync_runs_account_resource_idx").on(t.fubAccountId, t.resource),
    index("fub_sync_runs_started_idx").on(t.startedAt),
  ]
);

/** Inbox for FUB webhooks; process asynchronously. */
export const fubWebhookEvents = pgTable(
  "fub_webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id").references(() => fubAccounts.id, {
      onDelete: "set null",
    }),
    eventId: text("event_id").notNull(),
    eventName: text("event_name").notNull(),
    resourceIds: jsonb("resource_ids").$type<number[] | string[] | null>(),
    uri: text("uri"),
    payloadJson: jsonb("payload_json").notNull().$type<Record<string, unknown>>(),
    signatureHeader: text("signature_header"),
    signatureValid: boolean("signature_valid").notNull().default(false),
    processingStatus: text("processing_status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("fub_webhook_events_event_id_uidx").on(t.eventId),
    index("fub_webhook_events_status_idx").on(t.processingStatus),
    index("fub_webhook_events_received_idx").on(t.receivedAt),
  ]
);

export const fubUsers = pgTable(
  "fub_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubUserId: integer("fub_user_id").notNull(),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    updatedAtFub: timestamp("updated_at_fub", { withTimezone: true }),
    name: text("name"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    role: text("role"),
    status: text("status"),
    timezone: text("timezone"),
    isOwner: boolean("is_owner"),
    teamLeaderOf: jsonb("team_leader_of").$type<number[] | null>(),
    teamIds: jsonb("team_ids").$type<number[] | null>(),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAtFub: timestamp("deleted_at_fub", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("fub_users_account_fub_uidx").on(t.fubAccountId, t.fubUserId),
    index("fub_users_email_idx").on(t.fubAccountId, t.email),
    index("fub_users_role_idx").on(t.fubAccountId, t.role),
  ]
);

export const fubTeams = pgTable(
  "fub_teams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubTeamId: integer("fub_team_id").notNull(),
    name: text("name"),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("fub_teams_account_fub_uidx").on(t.fubAccountId, t.fubTeamId)]
);

export const fubTeamUsers = pgTable(
  "fub_team_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubTeamId: integer("fub_team_id").notNull(),
    fubUserId: integer("fub_user_id").notNull(),
    isLeader: boolean("is_leader").notNull().default(false),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_team_users_uidx").on(t.fubAccountId, t.fubTeamId, t.fubUserId),
    index("fub_team_users_team_idx").on(t.fubAccountId, t.fubTeamId),
    index("fub_team_users_user_idx").on(t.fubAccountId, t.fubUserId),
  ]
);

export const fubPeople = pgTable(
  "fub_people",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubPersonId: integer("fub_person_id").notNull(),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    updatedAtFub: timestamp("updated_at_fub", { withTimezone: true }),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true }),
    name: text("name"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    stage: text("stage"),
    stageId: integer("stage_id"),
    source: text("source"),
    sourceUrl: text("source_url"),
    contacted: boolean("contacted"),
    price: integer("price"),
    assignedUserId: integer("assigned_user_id"),
    assignedTo: text("assigned_to"),
    assignedLenderId: integer("assigned_lender_id"),
    assignedLenderName: text("assigned_lender_name"),
    createdVia: text("created_via"),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("fub_people_account_fub_uidx").on(t.fubAccountId, t.fubPersonId),
    index("fub_people_stage_idx").on(t.fubAccountId, t.stage),
    index("fub_people_assigned_idx").on(t.fubAccountId, t.assignedUserId),
    index("fub_people_updated_idx").on(t.fubAccountId, t.updatedAtFub),
    index("fub_people_last_activity_idx").on(t.fubAccountId, t.lastActivityAt),
  ]
);

export const fubPersonEmails = pgTable(
  "fub_person_emails",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    personInternalId: uuid("person_internal_id")
      .notNull()
      .references(() => fubPeople.id, { onDelete: "cascade" }),
    value: text("value").notNull(),
    type: text("type"),
    isPrimary: integer("is_primary"),
    status: text("status"),
  },
  (t) => [
    index("fub_person_emails_person_idx").on(t.personInternalId),
    index("fub_person_emails_value_idx").on(t.fubAccountId, t.value),
  ]
);

export const fubPersonPhones = pgTable(
  "fub_person_phones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    personInternalId: uuid("person_internal_id")
      .notNull()
      .references(() => fubPeople.id, { onDelete: "cascade" }),
    value: text("value").notNull(),
    type: text("type"),
    status: text("status"),
  },
  (t) => [
    index("fub_person_phones_person_idx").on(t.personInternalId),
    index("fub_person_phones_value_idx").on(t.fubAccountId, t.value),
  ]
);

export const fubPersonTags = pgTable(
  "fub_person_tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    personInternalId: uuid("person_internal_id")
      .notNull()
      .references(() => fubPeople.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (t) => [
    uniqueIndex("fub_person_tags_uidx").on(t.personInternalId, t.tag),
    index("fub_person_tags_tag_idx").on(t.fubAccountId, t.tag),
  ]
);

export const fubPersonAddresses = pgTable(
  "fub_person_addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    personInternalId: uuid("person_internal_id")
      .notNull()
      .references(() => fubPeople.id, { onDelete: "cascade" }),
    type: text("type"),
    street: text("street"),
    city: text("city"),
    state: text("state"),
    code: text("code"),
    country: text("country"),
  },
  (t) => [index("fub_person_addresses_person_idx").on(t.personInternalId)]
);

export const fubCalls = pgTable(
  "fub_calls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubCallId: integer("fub_call_id").notNull(),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    updatedAtFub: timestamp("updated_at_fub", { withTimezone: true }),
    personId: integer("person_id"),
    userId: integer("user_id"),
    userName: text("user_name"),
    phone: text("phone"),
    note: text("note"),
    outcome: text("outcome"),
    isIncoming: boolean("is_incoming"),
    duration: integer("duration"),
    ringDuration: integer("ring_duration"),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_calls_account_fub_uidx").on(t.fubAccountId, t.fubCallId),
    index("fub_calls_person_idx").on(t.fubAccountId, t.personId),
    index("fub_calls_user_idx").on(t.fubAccountId, t.userId),
    index("fub_calls_created_idx").on(t.fubAccountId, t.createdAtFub),
    index("fub_calls_incoming_idx").on(t.fubAccountId, t.isIncoming),
  ]
);

export const fubTextMessages = pgTable(
  "fub_text_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubTextId: integer("fub_text_id").notNull(),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    updatedAtFub: timestamp("updated_at_fub", { withTimezone: true }),
    personId: integer("person_id"),
    userId: integer("user_id"),
    userName: text("user_name"),
    status: text("status"),
    message: text("message"),
    fromNumber: text("from_number"),
    toNumber: text("to_number"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    isIncoming: boolean("is_incoming"),
    archived: boolean("archived"),
    read: boolean("read"),
    groupTextId: integer("group_text_id"),
    isExternal: boolean("is_external"),
    systemName: text("system_name"),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_text_messages_account_fub_uidx").on(t.fubAccountId, t.fubTextId),
    index("fub_text_messages_person_idx").on(t.fubAccountId, t.personId),
    index("fub_text_messages_sent_idx").on(t.fubAccountId, t.sentAt),
    index("fub_text_messages_user_idx").on(t.fubAccountId, t.userId),
  ]
);

export const fubAppointments = pgTable(
  "fub_appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubAppointmentId: integer("fub_appointment_id").notNull(),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    updatedAtFub: timestamp("updated_at_fub", { withTimezone: true }),
    title: text("title"),
    description: text("description"),
    startAt: timestamp("start_at", { withTimezone: true }),
    endAt: timestamp("end_at", { withTimezone: true }),
    allDay: boolean("all_day"),
    originFub: boolean("origin_fub"),
    location: text("location"),
    typeId: integer("type_id"),
    typeLabel: text("type_label"),
    outcomeId: integer("outcome_id"),
    outcomeLabel: text("outcome_label"),
    isEditable: boolean("is_editable"),
    detailsVisible: boolean("details_visible"),
    createdById: integer("created_by_id"),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_appointments_account_fub_uidx").on(t.fubAccountId, t.fubAppointmentId),
    index("fub_appointments_start_idx").on(t.fubAccountId, t.startAt),
    index("fub_appointments_created_by_idx").on(t.fubAccountId, t.createdById),
  ]
);

export const fubAppointmentInvitees = pgTable(
  "fub_appointment_invitees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    appointmentInternalId: uuid("appointment_internal_id")
      .notNull()
      .references(() => fubAppointments.id, { onDelete: "cascade" }),
    userId: integer("user_id"),
    personId: integer("person_id"),
    name: text("name"),
    email: text("email"),
  },
  (t) => [index("fub_appt_inv_appt_idx").on(t.appointmentInternalId)]
);

export const fubDeals = pgTable(
  "fub_deals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubDealId: integer("fub_deal_id").notNull(),
    pipelineId: integer("pipeline_id"),
    stageId: integer("stage_id"),
    enteredStageAt: timestamp("entered_stage_at", { withTimezone: true }),
    name: text("name"),
    dealType: integer("deal_type"),
    status: text("status"),
    price: integer("price"),
    projectedCloseDate: timestamp("projected_close_date", { withTimezone: true }),
    description: text("description"),
    agentCommission: real("agent_commission"),
    teamCommission: real("team_commission"),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_deals_account_fub_uidx").on(t.fubAccountId, t.fubDealId),
    index("fub_deals_pipeline_idx").on(t.fubAccountId, t.pipelineId),
    index("fub_deals_stage_idx").on(t.fubAccountId, t.stageId),
    index("fub_deals_status_idx").on(t.fubAccountId, t.status),
    index("fub_deals_entered_stage_idx").on(t.fubAccountId, t.enteredStageAt),
  ]
);

export const fubDealPeople = pgTable(
  "fub_deal_people",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    dealInternalId: uuid("deal_internal_id")
      .notNull()
      .references(() => fubDeals.id, { onDelete: "cascade" }),
    fubPersonId: integer("fub_person_id").notNull(),
    name: text("name"),
  },
  (t) => [
    uniqueIndex("fub_deal_people_uidx").on(t.dealInternalId, t.fubPersonId),
    index("fub_deal_people_person_idx").on(t.fubAccountId, t.fubPersonId),
  ]
);

export const fubDealUsers = pgTable(
  "fub_deal_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    dealInternalId: uuid("deal_internal_id")
      .notNull()
      .references(() => fubDeals.id, { onDelete: "cascade" }),
    fubUserId: integer("fub_user_id").notNull(),
    name: text("name"),
  },
  (t) => [
    uniqueIndex("fub_deal_users_uidx").on(t.dealInternalId, t.fubUserId),
    index("fub_deal_users_user_idx").on(t.fubAccountId, t.fubUserId),
  ]
);

/** Lead / IDX-style events from GET /v1/events (not webhook payloads). */
export const fubEvents = pgTable(
  "fub_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubEventId: integer("fub_event_id").notNull(),
    personId: integer("person_id"),
    eventType: text("event_type"),
    source: text("source"),
    systemName: text("system_name"),
    createdAtFub: timestamp("created_at_fub", { withTimezone: true }),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_events_account_fub_uidx").on(t.fubAccountId, t.fubEventId),
    index("fub_events_person_idx").on(t.fubAccountId, t.personId),
    index("fub_events_type_idx").on(t.fubAccountId, t.eventType),
    index("fub_events_created_idx").on(t.fubAccountId, t.createdAtFub),
  ]
);

export const fubCustomFields = pgTable(
  "fub_custom_fields",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubFieldId: integer("fub_field_id").notNull(),
    label: text("label"),
    name: text("name").notNull(),
    fieldType: text("field_type"),
    isRecurring: boolean("is_recurring"),
    choices: jsonb("choices").$type<string[] | null>(),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_custom_fields_account_fub_uidx").on(t.fubAccountId, t.fubFieldId),
    index("fub_custom_fields_name_idx").on(t.fubAccountId, t.name),
  ]
);

export const fubDealCustomFields = pgTable(
  "fub_deal_custom_fields",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    fubFieldId: integer("fub_field_id").notNull(),
    label: text("label"),
    name: text("name").notNull(),
    fieldType: text("field_type"),
    orderWeight: integer("order_weight"),
    hideIfEmpty: boolean("hide_if_empty"),
    readOnly: boolean("read_only"),
    choices: jsonb("choices").$type<string[] | null>(),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_deal_cf_account_fub_uidx").on(t.fubAccountId, t.fubFieldId),
    index("fub_deal_cf_name_idx").on(t.fubAccountId, t.name),
  ]
);

export const fubPersonCustomFieldValues = pgTable(
  "fub_person_custom_field_values",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    personInternalId: uuid("person_internal_id")
      .notNull()
      .references(() => fubPeople.id, { onDelete: "cascade" }),
    fieldName: text("field_name").notNull(),
    valueText: text("value_text"),
    valueNumber: real("value_number"),
    valueDate: timestamp("value_date", { withTimezone: true }),
    valueRaw: jsonb("value_raw").$type<unknown>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_person_cfv_uidx").on(t.personInternalId, t.fieldName),
    index("fub_person_cfv_field_idx").on(t.fubAccountId, t.fieldName),
  ]
);

export const fubDealCustomFieldValues = pgTable(
  "fub_deal_custom_field_values",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fubAccountId: uuid("fub_account_id")
      .notNull()
      .references(() => fubAccounts.id, { onDelete: "cascade" }),
    dealInternalId: uuid("deal_internal_id")
      .notNull()
      .references(() => fubDeals.id, { onDelete: "cascade" }),
    fieldName: text("field_name").notNull(),
    valueText: text("value_text"),
    valueNumber: real("value_number"),
    valueDate: timestamp("value_date", { withTimezone: true }),
    valueRaw: jsonb("value_raw").$type<unknown>(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fub_deal_cfv_uidx").on(t.dealInternalId, t.fieldName),
    index("fub_deal_cfv_field_idx").on(t.fubAccountId, t.fieldName),
  ]
);
