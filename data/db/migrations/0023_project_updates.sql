CREATE TYPE "public"."update_status" AS ENUM('draft', 'published', 'dismissed');--> statement-breakpoint
CREATE TABLE "follow_sent" (
	"follow_id" uuid NOT NULL,
	"update_id" uuid NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	CONSTRAINT "follow_sent_follow_id_update_id_pk" PRIMARY KEY("follow_id","update_id")
);
--> statement-breakpoint
CREATE TABLE "follow" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" "alert_channel" NOT NULL,
	"customer_id" uuid,
	"email" text,
	"project_id" uuid NOT NULL,
	"topics" jsonb NOT NULL,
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
	CONSTRAINT "follow_number_project" UNIQUE("customer_id","project_id"),
	CONSTRAINT "follow_email_project" UNIQUE("email","project_id"),
	CONSTRAINT "follow_one_contact" CHECK (num_nonnulls("follow"."customer_id", "follow"."email") = 1)
);
--> statement-breakpoint
CREATE TABLE "project_update" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "project_update_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"registration_no" text,
	"data" jsonb NOT NULL,
	"photos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"as_of" date NOT NULL,
	"status" "update_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "rera_progress" (
	"registration_no" text PRIMARY KEY NOT NULL,
	"external_id" text NOT NULL,
	"reading" jsonb NOT NULL,
	"photo_uids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "follow_sent" ADD CONSTRAINT "follow_sent_follow_id_follow_id_fk" FOREIGN KEY ("follow_id") REFERENCES "public"."follow"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follow_sent" ADD CONSTRAINT "follow_sent_update_id_project_update_id_fk" FOREIGN KEY ("update_id") REFERENCES "public"."project_update"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follow" ADD CONSTRAINT "follow_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follow" ADD CONSTRAINT "follow_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_update" ADD CONSTRAINT "project_update_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;