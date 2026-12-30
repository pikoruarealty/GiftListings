CREATE TABLE "browsing_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"visitor_id" uuid NOT NULL,
	"visit_id" uuid NOT NULL,
	"name" text NOT NULL,
	"screen" text NOT NULL,
	"item" text,
	"source" text,
	"device" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "visitor_id" uuid;--> statement-breakpoint
ALTER TABLE "site_visit" ADD COLUMN "visitor_id" uuid;--> statement-breakpoint
CREATE INDEX "browsing_event_at_index" ON "browsing_event" USING btree ("at");--> statement-breakpoint
CREATE INDEX "browsing_event_visitor_id_index" ON "browsing_event" USING btree ("visitor_id");