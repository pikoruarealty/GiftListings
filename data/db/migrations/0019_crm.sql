CREATE TABLE "crm_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN "crm_opt_out_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "crm_error" text;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "crm_status_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "crm_advisor" jsonb;--> statement-breakpoint
ALTER TABLE "privacy_request" ADD COLUMN "crm_request_id" text;--> statement-breakpoint
ALTER TABLE "privacy_request" ADD COLUMN "crm_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "privacy_request" ADD COLUMN "crm_outcome" text;--> statement-breakpoint
ALTER TABLE "site_visit" ADD COLUMN "crm_error" text;--> statement-breakpoint
ALTER TABLE "site_visit" ADD COLUMN "crm_status_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "site_visit" ADD COLUMN "crm_advisor" jsonb;