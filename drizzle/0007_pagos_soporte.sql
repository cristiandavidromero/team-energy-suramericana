CREATE TYPE "public"."support_case_category" AS ENUM('falla', 'consulta', 'documentos', 'mantenimiento', 'otro');--> statement-breakpoint
CREATE TYPE "public"."support_event_kind" AS ENUM('mensaje', 'nota_interna', 'estado', 'prioridad', 'asignacion');--> statement-breakpoint
CREATE TYPE "public"."support_case_priority" AS ENUM('baja', 'media', 'alta');--> statement-breakpoint
CREATE TYPE "public"."support_case_status" AS ENUM('abierto', 'en_proceso', 'esperando_cliente', 'resuelto', 'cerrado');--> statement-breakpoint
CREATE TYPE "public"."payment_kind" AS ENUM('valor_acordado', 'ajuste', 'pago');--> statement-breakpoint
ALTER TYPE "public"."project_record_kind" ADD VALUE 'mantenimiento';--> statement-breakpoint
CREATE TABLE "payment_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"kind" "payment_kind" NOT NULL,
	"amount" bigint NOT NULL,
	"occurred_on" date NOT NULL,
	"concept" text NOT NULL,
	"reference" text,
	"reverses_id" uuid,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_entry_reverses_id_unique" UNIQUE("reverses_id"),
	CONSTRAINT "payment_entry_project_key" UNIQUE("project_id","id"),
	CONSTRAINT "payment_entry_amount" CHECK ("payment_entry"."amount" <> 0),
	CONSTRAINT "payment_entry_sign" CHECK ("payment_entry"."kind" = 'ajuste' or "payment_entry"."reverses_id" is not null or "payment_entry"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "support_case" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "support_case_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"title" text NOT NULL,
	"category" "support_case_category" NOT NULL,
	"priority" "support_case_priority" DEFAULT 'media' NOT NULL,
	"status" "support_case_status" DEFAULT 'abierto' NOT NULL,
	"assignee_id" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_case_number_unique" UNIQUE("number"),
	CONSTRAINT "support_case_project_key" UNIQUE("project_id","id")
);
--> statement-breakpoint
CREATE TABLE "support_event" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "support_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"case_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"kind" "support_event_kind" NOT NULL,
	"body" text,
	"value" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_event_content" CHECK (("support_event"."kind" in ('mensaje', 'nota_interna')) = ("support_event"."body" is not null and "support_event"."value" is null))
);
--> statement-breakpoint
ALTER TABLE "client_project" ADD COLUMN "payments_visible_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organization_member" ADD COLUMN "can_see_payments" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_entry" ADD CONSTRAINT "payment_entry_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_entry" ADD CONSTRAINT "payment_entry_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_entry" ADD CONSTRAINT "payment_entry_reverses_fk" FOREIGN KEY ("project_id","reverses_id") REFERENCES "public"."payment_entry"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_case" ADD CONSTRAINT "support_case_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_case" ADD CONSTRAINT "support_case_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_case" ADD CONSTRAINT "support_case_assignee_id_auth_user_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_event" ADD CONSTRAINT "support_event_author_id_auth_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_event" ADD CONSTRAINT "support_event_case_fk" FOREIGN KEY ("project_id","case_id") REFERENCES "public"."support_case"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payment_entry_project_idx" ON "payment_entry" USING btree ("project_id","occurred_on");--> statement-breakpoint
CREATE INDEX "support_case_status_idx" ON "support_case" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "support_case_assignee_idx" ON "support_case" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "support_event_case_idx" ON "support_event" USING btree ("case_id","id");