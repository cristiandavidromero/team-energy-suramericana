CREATE TABLE "monitoring_import" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"file_name" text NOT NULL,
	"replace" boolean NOT NULL,
	"total" integer NOT NULL,
	"inserted" integer NOT NULL,
	"unchanged" integer NOT NULL,
	"replaced" integer NOT NULL,
	"conflicts" integer NOT NULL,
	"rejected" integer NOT NULL,
	"problems" jsonb NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monitoring_import_project_key" UNIQUE("project_id","id")
);
--> statement-breakpoint
CREATE TABLE "monitoring_reading" (
	"project_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"day" date NOT NULL,
	"energy_wh" bigint NOT NULL,
	"import_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monitoring_reading_source_id_day_pk" PRIMARY KEY("source_id","day"),
	CONSTRAINT "monitoring_reading_energy" CHECK ("monitoring_reading"."energy_wh" >= 0)
);
--> statement-breakpoint
CREATE TABLE "monitoring_source" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"provider" text,
	"visible_at" timestamp with time zone,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monitoring_source_project_key" UNIQUE("project_id","id")
);
--> statement-breakpoint
ALTER TABLE "monitoring_import" ADD CONSTRAINT "monitoring_import_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_import" ADD CONSTRAINT "monitoring_import_source_fk" FOREIGN KEY ("project_id","source_id") REFERENCES "public"."monitoring_source"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_reading" ADD CONSTRAINT "monitoring_reading_source_fk" FOREIGN KEY ("project_id","source_id") REFERENCES "public"."monitoring_source"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_reading" ADD CONSTRAINT "monitoring_reading_import_fk" FOREIGN KEY ("project_id","import_id") REFERENCES "public"."monitoring_import"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_source" ADD CONSTRAINT "monitoring_source_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_source" ADD CONSTRAINT "monitoring_source_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "monitoring_import_source_idx" ON "monitoring_import" USING btree ("source_id","created_at");