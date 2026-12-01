CREATE TYPE "public"."project_file_status" AS ENUM('cuarentena', 'disponible', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."private_storage" AS ENUM('local', 'blob');--> statement-breakpoint
CREATE TYPE "public"."project_record_kind" AS ENUM('documento', 'tramite', 'certificacion', 'equipo', 'garantia', 'foto');--> statement-breakpoint
CREATE TABLE "client_project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"schema_version" integer NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"visible_at" timestamp with time zone,
	"schedule_visible_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"suspended_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "organization_member" (
	"organization_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organization_member_organization_id_user_id_pk" PRIMARY KEY("organization_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "project_assignment" (
	"project_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_assignment_project_id_user_id_pk" PRIMARY KEY("project_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "project_file" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"record_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"bytes" integer NOT NULL,
	"sha256" text NOT NULL,
	"storage" "private_storage" NOT NULL,
	"storage_key" text NOT NULL,
	"status" "project_file_status" DEFAULT 'cuarentena' NOT NULL,
	"visible_at" timestamp with time zone,
	"uploaded_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_file_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "project_file_project_key" UNIQUE("project_id","id"),
	CONSTRAINT "project_file_visible_available" CHECK ("project_file"."visible_at" is null or "project_file"."status" = 'disponible'),
	CONSTRAINT "project_file_size" CHECK ("project_file"."bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "project_file_access" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_file_access_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"project_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"kind" "project_record_kind" NOT NULL,
	"schema_version" integer NOT NULL,
	"data" jsonb NOT NULL,
	"stage_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"visible_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_record_project_key" UNIQUE("project_id","id"),
	CONSTRAINT "project_record_photo_stage" CHECK ("project_record"."stage_id" is null or "project_record"."kind" = 'foto'),
	CONSTRAINT "project_record_archived_hidden" CHECK ("project_record"."archived_at" is null or "project_record"."visible_at" is null)
);
--> statement-breakpoint
CREATE TABLE "project_stage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"weight" integer DEFAULT 0 NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"planned_start" date,
	"planned_end" date,
	"actual_start" date,
	"actual_end" date,
	CONSTRAINT "project_stage_project_key" UNIQUE("project_id","id"),
	CONSTRAINT "project_stage_weight" CHECK ("project_stage"."weight" between 0 and 100),
	CONSTRAINT "project_stage_progress" CHECK ("project_stage"."progress" between 0 and 100),
	CONSTRAINT "project_stage_finished" CHECK (("project_stage"."progress" = 100) = ("project_stage"."actual_end" is not null))
);
--> statement-breakpoint
ALTER TABLE "invitation" ADD COLUMN "organization_id" uuid;--> statement-breakpoint
ALTER TABLE "client_project" ADD CONSTRAINT "client_project_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_assignment" ADD CONSTRAINT "project_assignment_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_assignment" ADD CONSTRAINT "project_assignment_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_file" ADD CONSTRAINT "project_file_uploaded_by_auth_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_file" ADD CONSTRAINT "project_file_record_fk" FOREIGN KEY ("project_id","record_id") REFERENCES "public"."project_record"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_file_access" ADD CONSTRAINT "project_file_access_file_fk" FOREIGN KEY ("project_id","file_id") REFERENCES "public"."project_file"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_record" ADD CONSTRAINT "project_record_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_record" ADD CONSTRAINT "project_record_stage_fk" FOREIGN KEY ("project_id","stage_id") REFERENCES "public"."project_stage"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_stage" ADD CONSTRAINT "project_stage_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_project_organization_idx" ON "client_project" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_name_idx" ON "organization" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "organization_member_user_idx" ON "organization_member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "project_assignment_user_idx" ON "project_assignment" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_file_number_idx" ON "project_file" USING btree ("record_id","number");--> statement-breakpoint
CREATE INDEX "project_file_access_file_idx" ON "project_file_access" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "project_record_kind_idx" ON "project_record" USING btree ("project_id","kind");--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_client_organization" CHECK (("invitation"."organization_id" is not null) = ('cliente' = any("invitation"."roles")) and ("invitation"."organization_id" is null or cardinality("invitation"."roles") = 1));