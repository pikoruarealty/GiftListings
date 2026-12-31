ALTER TABLE "configuration" ADD COLUMN "rera_area" jsonb;--> statement-breakpoint
ALTER TABLE "floor_group" ADD COLUMN "rera_area" jsonb;--> statement-breakpoint
ALTER TABLE "rera_unit" ADD COLUMN "balcony_sqft" integer;