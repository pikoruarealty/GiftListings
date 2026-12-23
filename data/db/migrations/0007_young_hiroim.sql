CREATE TYPE "public"."rera_exemption" AS ENUM('completed_building', 'lease_only');--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "rera_exemption" "rera_exemption";