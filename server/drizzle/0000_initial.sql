CREATE EXTENSION IF NOT EXISTS "pgcrypto";
--> statement-breakpoint
CREATE TABLE "fub_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_accounts_slug_uidx" ON "fub_accounts" USING btree ("slug");
--> statement-breakpoint
CREATE TABLE "fub_sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"resource" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"offset_last" integer DEFAULT 0,
	"records_processed" integer DEFAULT 0,
	"error_message" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fub_webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid,
	"event_id" text NOT NULL,
	"event_name" text NOT NULL,
	"resource_ids" jsonb,
	"uri" text,
	"payload_json" jsonb NOT NULL,
	"signature_header" text,
	"signature_valid" boolean DEFAULT false NOT NULL,
	"processing_status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fub_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_user_id" integer NOT NULL,
	"created_at_fub" timestamp with time zone,
	"updated_at_fub" timestamp with time zone,
	"name" text,
	"first_name" text,
	"last_name" text,
	"email" text,
	"phone" text,
	"role" text,
	"status" text,
	"timezone" text,
	"is_owner" boolean,
	"team_leader_of" jsonb,
	"team_ids" jsonb,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at_fub" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fub_teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_team_id" integer NOT NULL,
	"name" text,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_team_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_team_id" integer NOT NULL,
	"fub_user_id" integer NOT NULL,
	"is_leader" boolean DEFAULT false NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_person_id" integer NOT NULL,
	"created_at_fub" timestamp with time zone,
	"updated_at_fub" timestamp with time zone,
	"last_activity_at" timestamp with time zone,
	"name" text,
	"first_name" text,
	"last_name" text,
	"stage" text,
	"stage_id" integer,
	"source" text,
	"source_url" text,
	"contacted" boolean,
	"price" integer,
	"assigned_user_id" integer,
	"assigned_to" text,
	"assigned_lender_id" integer,
	"assigned_lender_name" text,
	"created_via" text,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fub_person_emails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"person_internal_id" uuid NOT NULL,
	"value" text NOT NULL,
	"type" text,
	"is_primary" integer,
	"status" text
);
--> statement-breakpoint
CREATE TABLE "fub_person_phones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"person_internal_id" uuid NOT NULL,
	"value" text NOT NULL,
	"type" text,
	"status" text
);
--> statement-breakpoint
CREATE TABLE "fub_person_tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"person_internal_id" uuid NOT NULL,
	"tag" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_person_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"person_internal_id" uuid NOT NULL,
	"type" text,
	"street" text,
	"city" text,
	"state" text,
	"code" text,
	"country" text
);
--> statement-breakpoint
CREATE TABLE "fub_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_call_id" integer NOT NULL,
	"created_at_fub" timestamp with time zone,
	"updated_at_fub" timestamp with time zone,
	"person_id" integer,
	"user_id" integer,
	"user_name" text,
	"phone" text,
	"note" text,
	"outcome" text,
	"is_incoming" boolean,
	"duration" integer,
	"ring_duration" integer,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_text_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_text_id" integer NOT NULL,
	"created_at_fub" timestamp with time zone,
	"updated_at_fub" timestamp with time zone,
	"person_id" integer,
	"user_id" integer,
	"user_name" text,
	"status" text,
	"message" text,
	"from_number" text,
	"to_number" text,
	"sent_at" timestamp with time zone,
	"is_incoming" boolean,
	"archived" boolean,
	"read" boolean,
	"group_text_id" integer,
	"is_external" boolean,
	"system_name" text,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_appointments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_appointment_id" integer NOT NULL,
	"created_at_fub" timestamp with time zone,
	"updated_at_fub" timestamp with time zone,
	"title" text,
	"description" text,
	"start_at" timestamp with time zone,
	"end_at" timestamp with time zone,
	"all_day" boolean,
	"origin_fub" boolean,
	"location" text,
	"type_id" integer,
	"type_label" text,
	"outcome_id" integer,
	"outcome_label" text,
	"is_editable" boolean,
	"details_visible" boolean,
	"created_by_id" integer,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_appointment_invitees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"appointment_internal_id" uuid NOT NULL,
	"user_id" integer,
	"person_id" integer,
	"name" text,
	"email" text
);
--> statement-breakpoint
CREATE TABLE "fub_deals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_deal_id" integer NOT NULL,
	"pipeline_id" integer,
	"stage_id" integer,
	"entered_stage_at" timestamp with time zone,
	"name" text,
	"deal_type" integer,
	"status" text,
	"price" integer,
	"projected_close_date" timestamp with time zone,
	"description" text,
	"agent_commission" real,
	"team_commission" real,
	"created_at_fub" timestamp with time zone,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_deal_people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"deal_internal_id" uuid NOT NULL,
	"fub_person_id" integer NOT NULL,
	"name" text
);
--> statement-breakpoint
CREATE TABLE "fub_deal_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"deal_internal_id" uuid NOT NULL,
	"fub_user_id" integer NOT NULL,
	"name" text
);
--> statement-breakpoint
CREATE TABLE "fub_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_event_id" integer NOT NULL,
	"person_id" integer,
	"event_type" text,
	"source" text,
	"system_name" text,
	"created_at_fub" timestamp with time zone,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_custom_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_field_id" integer NOT NULL,
	"label" text,
	"name" text NOT NULL,
	"field_type" text,
	"is_recurring" boolean,
	"choices" jsonb,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_deal_custom_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"fub_field_id" integer NOT NULL,
	"label" text,
	"name" text NOT NULL,
	"field_type" text,
	"order_weight" integer,
	"hide_if_empty" boolean,
	"read_only" boolean,
	"choices" jsonb,
	"payload" jsonb NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_person_custom_field_values" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"person_internal_id" uuid NOT NULL,
	"field_name" text NOT NULL,
	"value_text" text,
	"value_number" real,
	"value_date" timestamp with time zone,
	"value_raw" jsonb,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fub_deal_custom_field_values" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fub_account_id" uuid NOT NULL,
	"deal_internal_id" uuid NOT NULL,
	"field_name" text NOT NULL,
	"value_text" text,
	"value_number" real,
	"value_date" timestamp with time zone,
	"value_raw" jsonb,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fub_sync_runs" ADD CONSTRAINT "fub_sync_runs_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_webhook_events" ADD CONSTRAINT "fub_webhook_events_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_users" ADD CONSTRAINT "fub_users_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_teams" ADD CONSTRAINT "fub_teams_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_team_users" ADD CONSTRAINT "fub_team_users_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_people" ADD CONSTRAINT "fub_people_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_emails" ADD CONSTRAINT "fub_person_emails_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_emails" ADD CONSTRAINT "fub_person_emails_person_internal_id_fub_people_id_fk" FOREIGN KEY ("person_internal_id") REFERENCES "public"."fub_people"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_phones" ADD CONSTRAINT "fub_person_phones_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_phones" ADD CONSTRAINT "fub_person_phones_person_internal_id_fub_people_id_fk" FOREIGN KEY ("person_internal_id") REFERENCES "public"."fub_people"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_tags" ADD CONSTRAINT "fub_person_tags_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_tags" ADD CONSTRAINT "fub_person_tags_person_internal_id_fub_people_id_fk" FOREIGN KEY ("person_internal_id") REFERENCES "public"."fub_people"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_addresses" ADD CONSTRAINT "fub_person_addresses_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_addresses" ADD CONSTRAINT "fub_person_addresses_person_internal_id_fub_people_id_fk" FOREIGN KEY ("person_internal_id") REFERENCES "public"."fub_people"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_calls" ADD CONSTRAINT "fub_calls_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_text_messages" ADD CONSTRAINT "fub_text_messages_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_appointments" ADD CONSTRAINT "fub_appointments_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_appointment_invitees" ADD CONSTRAINT "fub_appointment_invitees_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_appointment_invitees" ADD CONSTRAINT "fub_appointment_invitees_appointment_internal_id_fub_appointments_id_fk" FOREIGN KEY ("appointment_internal_id") REFERENCES "public"."fub_appointments"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deals" ADD CONSTRAINT "fub_deals_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_people" ADD CONSTRAINT "fub_deal_people_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_people" ADD CONSTRAINT "fub_deal_people_deal_internal_id_fub_deals_id_fk" FOREIGN KEY ("deal_internal_id") REFERENCES "public"."fub_deals"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_users" ADD CONSTRAINT "fub_deal_users_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_users" ADD CONSTRAINT "fub_deal_users_deal_internal_id_fub_deals_id_fk" FOREIGN KEY ("deal_internal_id") REFERENCES "public"."fub_deals"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_events" ADD CONSTRAINT "fub_events_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_custom_fields" ADD CONSTRAINT "fub_custom_fields_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_custom_fields" ADD CONSTRAINT "fub_deal_custom_fields_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_custom_field_values" ADD CONSTRAINT "fub_person_custom_field_values_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_person_custom_field_values" ADD CONSTRAINT "fub_person_custom_field_values_person_internal_id_fub_people_id_fk" FOREIGN KEY ("person_internal_id") REFERENCES "public"."fub_people"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_custom_field_values" ADD CONSTRAINT "fub_deal_custom_field_values_fub_account_id_fub_accounts_id_fk" FOREIGN KEY ("fub_account_id") REFERENCES "public"."fub_accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "fub_deal_custom_field_values" ADD CONSTRAINT "fub_deal_custom_field_values_deal_internal_id_fub_deals_id_fk" FOREIGN KEY ("deal_internal_id") REFERENCES "public"."fub_deals"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "fub_sync_runs_account_resource_idx" ON "fub_sync_runs" USING btree ("fub_account_id","resource");
--> statement-breakpoint
CREATE INDEX "fub_sync_runs_started_idx" ON "fub_sync_runs" USING btree ("started_at");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_webhook_events_event_id_uidx" ON "fub_webhook_events" USING btree ("event_id");
--> statement-breakpoint
CREATE INDEX "fub_webhook_events_status_idx" ON "fub_webhook_events" USING btree ("processing_status");
--> statement-breakpoint
CREATE INDEX "fub_webhook_events_received_idx" ON "fub_webhook_events" USING btree ("received_at");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_users_account_fub_uidx" ON "fub_users" USING btree ("fub_account_id","fub_user_id");
--> statement-breakpoint
CREATE INDEX "fub_users_email_idx" ON "fub_users" USING btree ("fub_account_id","email");
--> statement-breakpoint
CREATE INDEX "fub_users_role_idx" ON "fub_users" USING btree ("fub_account_id","role");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_teams_account_fub_uidx" ON "fub_teams" USING btree ("fub_account_id","fub_team_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_team_users_uidx" ON "fub_team_users" USING btree ("fub_account_id","fub_team_id","fub_user_id");
--> statement-breakpoint
CREATE INDEX "fub_team_users_team_idx" ON "fub_team_users" USING btree ("fub_account_id","fub_team_id");
--> statement-breakpoint
CREATE INDEX "fub_team_users_user_idx" ON "fub_team_users" USING btree ("fub_account_id","fub_user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_people_account_fub_uidx" ON "fub_people" USING btree ("fub_account_id","fub_person_id");
--> statement-breakpoint
CREATE INDEX "fub_people_stage_idx" ON "fub_people" USING btree ("fub_account_id","stage");
--> statement-breakpoint
CREATE INDEX "fub_people_assigned_idx" ON "fub_people" USING btree ("fub_account_id","assigned_user_id");
--> statement-breakpoint
CREATE INDEX "fub_people_updated_idx" ON "fub_people" USING btree ("fub_account_id","updated_at_fub");
--> statement-breakpoint
CREATE INDEX "fub_people_last_activity_idx" ON "fub_people" USING btree ("fub_account_id","last_activity_at");
--> statement-breakpoint
CREATE INDEX "fub_person_emails_person_idx" ON "fub_person_emails" USING btree ("person_internal_id");
--> statement-breakpoint
CREATE INDEX "fub_person_emails_value_idx" ON "fub_person_emails" USING btree ("fub_account_id","value");
--> statement-breakpoint
CREATE INDEX "fub_person_phones_person_idx" ON "fub_person_phones" USING btree ("person_internal_id");
--> statement-breakpoint
CREATE INDEX "fub_person_phones_value_idx" ON "fub_person_phones" USING btree ("fub_account_id","value");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_person_tags_uidx" ON "fub_person_tags" USING btree ("person_internal_id","tag");
--> statement-breakpoint
CREATE INDEX "fub_person_tags_tag_idx" ON "fub_person_tags" USING btree ("fub_account_id","tag");
--> statement-breakpoint
CREATE INDEX "fub_person_addresses_person_idx" ON "fub_person_addresses" USING btree ("person_internal_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_calls_account_fub_uidx" ON "fub_calls" USING btree ("fub_account_id","fub_call_id");
--> statement-breakpoint
CREATE INDEX "fub_calls_person_idx" ON "fub_calls" USING btree ("fub_account_id","person_id");
--> statement-breakpoint
CREATE INDEX "fub_calls_user_idx" ON "fub_calls" USING btree ("fub_account_id","user_id");
--> statement-breakpoint
CREATE INDEX "fub_calls_created_idx" ON "fub_calls" USING btree ("fub_account_id","created_at_fub");
--> statement-breakpoint
CREATE INDEX "fub_calls_incoming_idx" ON "fub_calls" USING btree ("fub_account_id","is_incoming");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_text_messages_account_fub_uidx" ON "fub_text_messages" USING btree ("fub_account_id","fub_text_id");
--> statement-breakpoint
CREATE INDEX "fub_text_messages_person_idx" ON "fub_text_messages" USING btree ("fub_account_id","person_id");
--> statement-breakpoint
CREATE INDEX "fub_text_messages_sent_idx" ON "fub_text_messages" USING btree ("fub_account_id","sent_at");
--> statement-breakpoint
CREATE INDEX "fub_text_messages_user_idx" ON "fub_text_messages" USING btree ("fub_account_id","user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_appointments_account_fub_uidx" ON "fub_appointments" USING btree ("fub_account_id","fub_appointment_id");
--> statement-breakpoint
CREATE INDEX "fub_appointments_start_idx" ON "fub_appointments" USING btree ("fub_account_id","start_at");
--> statement-breakpoint
CREATE INDEX "fub_appointments_created_by_idx" ON "fub_appointments" USING btree ("fub_account_id","created_by_id");
--> statement-breakpoint
CREATE INDEX "fub_appt_inv_appt_idx" ON "fub_appointment_invitees" USING btree ("appointment_internal_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_deals_account_fub_uidx" ON "fub_deals" USING btree ("fub_account_id","fub_deal_id");
--> statement-breakpoint
CREATE INDEX "fub_deals_pipeline_idx" ON "fub_deals" USING btree ("fub_account_id","pipeline_id");
--> statement-breakpoint
CREATE INDEX "fub_deals_stage_idx" ON "fub_deals" USING btree ("fub_account_id","stage_id");
--> statement-breakpoint
CREATE INDEX "fub_deals_status_idx" ON "fub_deals" USING btree ("fub_account_id","status");
--> statement-breakpoint
CREATE INDEX "fub_deals_entered_stage_idx" ON "fub_deals" USING btree ("fub_account_id","entered_stage_at");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_deal_people_uidx" ON "fub_deal_people" USING btree ("deal_internal_id","fub_person_id");
--> statement-breakpoint
CREATE INDEX "fub_deal_people_person_idx" ON "fub_deal_people" USING btree ("fub_account_id","fub_person_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_deal_users_uidx" ON "fub_deal_users" USING btree ("deal_internal_id","fub_user_id");
--> statement-breakpoint
CREATE INDEX "fub_deal_users_user_idx" ON "fub_deal_users" USING btree ("fub_account_id","fub_user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_events_account_fub_uidx" ON "fub_events" USING btree ("fub_account_id","fub_event_id");
--> statement-breakpoint
CREATE INDEX "fub_events_person_idx" ON "fub_events" USING btree ("fub_account_id","person_id");
--> statement-breakpoint
CREATE INDEX "fub_events_type_idx" ON "fub_events" USING btree ("fub_account_id","event_type");
--> statement-breakpoint
CREATE INDEX "fub_events_created_idx" ON "fub_events" USING btree ("fub_account_id","created_at_fub");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_custom_fields_account_fub_uidx" ON "fub_custom_fields" USING btree ("fub_account_id","fub_field_id");
--> statement-breakpoint
CREATE INDEX "fub_custom_fields_name_idx" ON "fub_custom_fields" USING btree ("fub_account_id","name");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_deal_cf_account_fub_uidx" ON "fub_deal_custom_fields" USING btree ("fub_account_id","fub_field_id");
--> statement-breakpoint
CREATE INDEX "fub_deal_cf_name_idx" ON "fub_deal_custom_fields" USING btree ("fub_account_id","name");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_person_cfv_uidx" ON "fub_person_custom_field_values" USING btree ("person_internal_id","field_name");
--> statement-breakpoint
CREATE INDEX "fub_person_cfv_field_idx" ON "fub_person_custom_field_values" USING btree ("fub_account_id","field_name");
--> statement-breakpoint
CREATE UNIQUE INDEX "fub_deal_cfv_uidx" ON "fub_deal_custom_field_values" USING btree ("deal_internal_id","field_name");
--> statement-breakpoint
CREATE INDEX "fub_deal_cfv_field_idx" ON "fub_deal_custom_field_values" USING btree ("fub_account_id","field_name");
