CREATE TYPE "public"."content_type" AS ENUM('proyecto');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('imagen', 'video');--> statement-breakpoint
CREATE TYPE "public"."media_storage" AS ENUM('repositorio', 'local', 'blob');--> statement-breakpoint
CREATE TABLE "content_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "content_type" NOT NULL,
	"slug" text,
	"position" integer NOT NULL,
	"draft_revision_id" uuid,
	"submitted_revision_id" uuid,
	"published_revision_id" uuid,
	"published_at" timestamp with time zone,
	"hidden_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_entry_published_slug" CHECK ("content_entry"."published_revision_id" is null or "content_entry"."slug" is not null)
);
--> statement-breakpoint
CREATE TABLE "content_redirect" (
	"type" "content_type" NOT NULL,
	"slug" text NOT NULL,
	"entry_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_redirect_type_slug_pk" PRIMARY KEY("type","slug")
);
--> statement-breakpoint
CREATE TABLE "content_revision" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"schema_version" integer NOT NULL,
	"data" jsonb NOT NULL,
	"author_id" text,
	"restored_from" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_revision_media" (
	"revision_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	CONSTRAINT "content_revision_media_revision_id_asset_id_pk" PRIMARY KEY("revision_id","asset_id")
);
--> statement-breakpoint
CREATE TABLE "media_asset" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "media_kind" NOT NULL,
	"storage" "media_storage" NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"small_url" text,
	"poster_url" text,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"blur_data_url" text NOT NULL,
	"default_alt" text DEFAULT '' NOT NULL,
	"sha256" text NOT NULL,
	"bytes" integer NOT NULL,
	"uploaded_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "media_asset_url_unique" UNIQUE("url"),
	CONSTRAINT "media_asset_sha256_unique" UNIQUE("sha256"),
	CONSTRAINT "media_asset_size" CHECK ("media_asset"."width" > 0 and "media_asset"."height" > 0 and "media_asset"."bytes" > 0),
	CONSTRAINT "media_asset_video_poster" CHECK ("media_asset"."kind" <> 'video' or "media_asset"."poster_url" is not null)
);
--> statement-breakpoint
ALTER TABLE "content_redirect" ADD CONSTRAINT "content_redirect_entry_id_content_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."content_entry"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revision" ADD CONSTRAINT "content_revision_entry_id_content_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."content_entry"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revision" ADD CONSTRAINT "content_revision_author_id_auth_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revision_media" ADD CONSTRAINT "content_revision_media_revision_id_content_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."content_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revision_media" ADD CONSTRAINT "content_revision_media_asset_id_media_asset_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."media_asset"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_asset" ADD CONSTRAINT "media_asset_uploaded_by_auth_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "content_entry_slug_idx" ON "content_entry" USING btree ("type","slug");--> statement-breakpoint
CREATE INDEX "content_entry_position_idx" ON "content_entry" USING btree ("type","position");--> statement-breakpoint
CREATE INDEX "content_redirect_entry_idx" ON "content_redirect" USING btree ("entry_id");--> statement-breakpoint
CREATE UNIQUE INDEX "content_revision_number_idx" ON "content_revision" USING btree ("entry_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "content_revision_entry_idx" ON "content_revision" USING btree ("entry_id","id");--> statement-breakpoint
CREATE INDEX "content_revision_media_asset_idx" ON "content_revision_media" USING btree ("asset_id");