CREATE TYPE "public"."referral_application_status" AS ENUM('pendiente', 'aprobada', 'rechazada');--> statement-breakpoint
CREATE TYPE "public"."referral_commission_status" AS ENUM('pendiente', 'causada', 'en_aprobacion', 'aprobada', 'programada', 'pagada', 'no_procede', 'anulada');--> statement-breakpoint
CREATE TYPE "public"."referral_modality" AS ENUM('comercial', 'gestionado');--> statement-breakpoint
CREATE TYPE "public"."referral_lead_status" AS ENUM('recibido', 'en_revision', 'aceptado', 'en_gestion', 'propuesta', 'ganado', 'perdido', 'no_aceptado', 'vencido', 'retirado');--> statement-breakpoint
CREATE TYPE "public"."referral_terms_status" AS ENUM('borrador', 'vigente', 'retirada');--> statement-breakpoint
CREATE TABLE "referral_acceptance" (
	"user_id" text NOT NULL,
	"terms_id" uuid NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_acceptance_user_id_terms_id_pk" PRIMARY KEY("user_id","terms_id")
);
--> statement-breakpoint
CREATE TABLE "referral_application" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"city" text NOT NULL,
	"message" text,
	"status" "referral_application_status" DEFAULT 'pendiente' NOT NULL,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_application_email_lower" CHECK ("referral_application"."email" = lower("referral_application"."email"))
);
--> statement-breakpoint
CREATE TABLE "referral_commission" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_id" uuid NOT NULL,
	"referrer_id" text NOT NULL,
	"terms_id" uuid NOT NULL,
	"modality" "referral_modality" NOT NULL,
	"rate" integer NOT NULL,
	"status" "referral_commission_status" DEFAULT 'pendiente' NOT NULL,
	"base_amount" bigint,
	"amount" bigint,
	"requested_by" text,
	"requested_at" timestamp with time zone,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"scheduled_on" date,
	"paid_by" text,
	"paid_on" date,
	"payment_reference" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_commission_lead_id_unique" UNIQUE("lead_id"),
	CONSTRAINT "referral_commission_people" CHECK (("referral_commission"."requested_by" is null or "referral_commission"."requested_by" <> "referral_commission"."referrer_id")
        and ("referral_commission"."approved_by" is null or ("referral_commission"."approved_by" <> "referral_commission"."referrer_id" and "referral_commission"."approved_by" <> "referral_commission"."requested_by"))
        and ("referral_commission"."paid_by" is null or ("referral_commission"."paid_by" <> "referral_commission"."referrer_id" and "referral_commission"."paid_by" <> "referral_commission"."requested_by" and "referral_commission"."paid_by" <> "referral_commission"."approved_by"))),
	CONSTRAINT "referral_commission_steps" CHECK (("referral_commission"."status" not in ('en_aprobacion', 'aprobada', 'programada', 'pagada') or ("referral_commission"."requested_by" is not null and "referral_commission"."base_amount" > 0 and "referral_commission"."amount" >= 0))
        and ("referral_commission"."status" not in ('aprobada', 'programada', 'pagada') or "referral_commission"."approved_by" is not null)
        and ("referral_commission"."status" <> 'pagada' or ("referral_commission"."paid_by" is not null and "referral_commission"."paid_on" is not null)))
);
--> statement-breakpoint
CREATE TABLE "referral_commission_adjustment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"commission_id" uuid NOT NULL,
	"amount" bigint NOT NULL,
	"reason" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_commission_adjustment_amount" CHECK ("referral_commission_adjustment"."amount" <> 0)
);
--> statement-breakpoint
CREATE TABLE "referral_commission_event" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "referral_commission_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"commission_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"status" "referral_commission_status" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "referral_lead" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"referrer_id" text NOT NULL,
	"registered_terms_id" uuid NOT NULL,
	"name" text NOT NULL,
	"document" text NOT NULL,
	"contact_name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"city" text NOT NULL,
	"notes" text,
	"status" "referral_lead_status" DEFAULT 'recibido' NOT NULL,
	"duplicate_of" uuid,
	"modality" "referral_modality",
	"modality_reason" text,
	"applied_terms_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_lead_document" CHECK ("referral_lead"."document" ~ '^[0-9]{5,15}$'),
	CONSTRAINT "referral_lead_duplicate_review" CHECK ("referral_lead"."duplicate_of" is null or "referral_lead"."status" in ('en_revision', 'no_aceptado', 'retirado')),
	CONSTRAINT "referral_lead_accepted_terms" CHECK (("referral_lead"."status" in ('recibido', 'en_revision', 'no_aceptado', 'retirado')) or ("referral_lead"."applied_terms_id" is not null and "referral_lead"."modality" is not null))
);
--> statement-breakpoint
CREATE TABLE "referral_lead_event" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "referral_lead_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"lead_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"status" "referral_lead_status" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "referral_terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "referral_terms_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"example" boolean NOT NULL,
	"title" text NOT NULL,
	"commercial_rate" integer NOT NULL,
	"managed_rate" integer NOT NULL,
	"base" text NOT NULL,
	"causation" text NOT NULL,
	"payment" text NOT NULL,
	"participation" text NOT NULL,
	"protection_days" integer NOT NULL,
	"body" text NOT NULL,
	"status" "referral_terms_status" DEFAULT 'borrador' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"retired_at" timestamp with time zone,
	CONSTRAINT "referral_terms_number_unique" UNIQUE("number"),
	CONSTRAINT "referral_terms_rates" CHECK ("referral_terms"."commercial_rate" between 1 and 5000 and "referral_terms"."managed_rate" between 1 and 5000),
	CONSTRAINT "referral_terms_protection" CHECK ("referral_terms"."protection_days" between 1 and 3650)
);
--> statement-breakpoint
CREATE TABLE "referrer" (
	"user_id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referrer_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "referral_acceptance" ADD CONSTRAINT "referral_acceptance_user_id_referrer_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."referrer"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_acceptance" ADD CONSTRAINT "referral_acceptance_terms_id_referral_terms_id_fk" FOREIGN KEY ("terms_id") REFERENCES "public"."referral_terms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_application" ADD CONSTRAINT "referral_application_reviewed_by_auth_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission" ADD CONSTRAINT "referral_commission_lead_id_referral_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."referral_lead"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission" ADD CONSTRAINT "referral_commission_referrer_id_referrer_user_id_fk" FOREIGN KEY ("referrer_id") REFERENCES "public"."referrer"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission" ADD CONSTRAINT "referral_commission_terms_id_referral_terms_id_fk" FOREIGN KEY ("terms_id") REFERENCES "public"."referral_terms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission" ADD CONSTRAINT "referral_commission_requested_by_auth_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission" ADD CONSTRAINT "referral_commission_approved_by_auth_user_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission" ADD CONSTRAINT "referral_commission_paid_by_auth_user_id_fk" FOREIGN KEY ("paid_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission_adjustment" ADD CONSTRAINT "referral_commission_adjustment_commission_id_referral_commission_id_fk" FOREIGN KEY ("commission_id") REFERENCES "public"."referral_commission"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission_adjustment" ADD CONSTRAINT "referral_commission_adjustment_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission_event" ADD CONSTRAINT "referral_commission_event_commission_id_referral_commission_id_fk" FOREIGN KEY ("commission_id") REFERENCES "public"."referral_commission"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_commission_event" ADD CONSTRAINT "referral_commission_event_author_id_auth_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_lead" ADD CONSTRAINT "referral_lead_referrer_id_referrer_user_id_fk" FOREIGN KEY ("referrer_id") REFERENCES "public"."referrer"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_lead" ADD CONSTRAINT "referral_lead_registered_terms_id_referral_terms_id_fk" FOREIGN KEY ("registered_terms_id") REFERENCES "public"."referral_terms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_lead" ADD CONSTRAINT "referral_lead_duplicate_of_referral_lead_id_fk" FOREIGN KEY ("duplicate_of") REFERENCES "public"."referral_lead"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_lead" ADD CONSTRAINT "referral_lead_applied_terms_id_referral_terms_id_fk" FOREIGN KEY ("applied_terms_id") REFERENCES "public"."referral_terms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_lead_event" ADD CONSTRAINT "referral_lead_event_lead_id_referral_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."referral_lead"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_lead_event" ADD CONSTRAINT "referral_lead_event_author_id_auth_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_terms" ADD CONSTRAINT "referral_terms_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrer" ADD CONSTRAINT "referrer_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "referral_application_pending_idx" ON "referral_application" USING btree ("email") WHERE "referral_application"."status" = 'pendiente';--> statement-breakpoint
CREATE INDEX "referral_commission_status_idx" ON "referral_commission" USING btree ("status");--> statement-breakpoint
CREATE INDEX "referral_commission_event_idx" ON "referral_commission_event" USING btree ("commission_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "referral_lead_document_idx" ON "referral_lead" USING btree ("document") WHERE "referral_lead"."duplicate_of" is null and "referral_lead"."status" not in ('perdido', 'no_aceptado', 'vencido', 'retirado');--> statement-breakpoint
CREATE INDEX "referral_lead_referrer_idx" ON "referral_lead" USING btree ("referrer_id");--> statement-breakpoint
CREATE INDEX "referral_lead_status_idx" ON "referral_lead" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "referral_lead_event_lead_idx" ON "referral_lead_event" USING btree ("lead_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "referral_terms_current_idx" ON "referral_terms" USING btree ("status") WHERE "referral_terms"."status" = 'vigente';