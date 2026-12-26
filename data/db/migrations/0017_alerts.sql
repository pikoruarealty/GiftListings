CREATE TYPE "public"."alert_channel" AS ENUM('whatsapp', 'email');--> statement-breakpoint
CREATE TABLE "alert_project" (
	"alert_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"sent_at" timestamp with time zone,
	CONSTRAINT "alert_project_alert_id_project_id_pk" PRIMARY KEY("alert_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "alert" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" "alert_channel" NOT NULL,
	"customer_id" uuid,
	"email" text,
	"query" text NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"pending" jsonb,
	"confirmed_at" timestamp with time zone,
	"consent_text_version" text NOT NULL,
	"page_url" text NOT NULL,
	"user_agent" text,
	"consented_at" timestamp with time zone NOT NULL,
	"stopped_at" timestamp with time zone,
	"last_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "alert_customerId_unique" UNIQUE("customer_id"),
	CONSTRAINT "alert_email_unique" UNIQUE("email"),
	CONSTRAINT "alert_one_contact" CHECK (num_nonnulls("alert"."customer_id", "alert"."email") = 1)
);
--> statement-breakpoint
ALTER TABLE "alert_project" ADD CONSTRAINT "alert_project_alert_id_alert_id_fk" FOREIGN KEY ("alert_id") REFERENCES "public"."alert"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert" ADD CONSTRAINT "alert_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;