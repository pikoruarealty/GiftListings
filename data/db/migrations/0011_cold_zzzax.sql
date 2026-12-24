CREATE TYPE "public"."follow_up" AS ENUM('new', 'contacted', 'closed');--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "follow_up" "follow_up" DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_visit" ADD COLUMN "follow_up" "follow_up" DEFAULT 'new' NOT NULL;