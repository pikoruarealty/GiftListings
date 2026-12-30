ALTER TYPE "public"."enquiry_kind" ADD VALUE 'quotation';--> statement-breakpoint
ALTER TYPE "public"."enquiry_kind" ADD VALUE 'virtual_tour';--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "cancelled_at" timestamp with time zone;