CREATE TABLE "news_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "news_item_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"source" text NOT NULL,
	"part" text NOT NULL,
	"external_id" text,
	"url" text NOT NULL,
	"url_key" text NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"publisher" text NOT NULL,
	"published_on" date,
	"read_on" date NOT NULL,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"snippet" text DEFAULT '' NOT NULL,
	"event_checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "news_item_urlKey_unique" UNIQUE("url_key")
);
--> statement-breakpoint
ALTER TABLE "event" ADD COLUMN "news_id" uuid;--> statement-breakpoint
ALTER TABLE "event" ADD COLUMN "changes_id" uuid;--> statement-breakpoint
CREATE INDEX "news_item_status_part" ON "news_item" USING btree ("status","part");--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_news_id_news_item_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."news_item"("id") ON DELETE set null ON UPDATE no action;