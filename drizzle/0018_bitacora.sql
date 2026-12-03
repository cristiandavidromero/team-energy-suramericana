CREATE TABLE "work_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"day" date NOT NULL,
	"activity" text NOT NULL,
	"people" integer NOT NULL,
	"hours_per_person" numeric(4, 1) NOT NULL,
	"modules" integer,
	"kwp" numeric(10, 3),
	"note" text DEFAULT '' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_log_people" CHECK ("work_log"."people" between 1 and 500),
	CONSTRAINT "work_log_hours" CHECK ("work_log"."hours_per_person" > 0 and "work_log"."hours_per_person" <= 24),
	CONSTRAINT "work_log_modules" CHECK ("work_log"."modules" is null or "work_log"."modules" >= 0),
	CONSTRAINT "work_log_kwp" CHECK ("work_log"."kwp" is null or "work_log"."kwp" >= 0)
);
--> statement-breakpoint
ALTER TABLE "work_log" ADD CONSTRAINT "work_log_project_id_client_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."client_project"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_log" ADD CONSTRAINT "work_log_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "work_log_project_idx" ON "work_log" USING btree ("project_id","day");