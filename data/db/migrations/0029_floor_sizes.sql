ALTER TYPE "public"."unit_kind" ADD VALUE 'restaurant';--> statement-breakpoint
ALTER TABLE "floor_group" ALTER COLUMN "units_per_floor" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "floor_group" ALTER COLUMN "carpet_min_sqft" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "floor_group" ALTER COLUMN "carpet_max_sqft" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "floor_group" ADD COLUMN "floor_sqft" numeric;--> statement-breakpoint
ALTER TABLE "floor_group" ADD COLUMN "floor_area_basis" text;--> statement-breakpoint
ALTER TABLE "floor_group" ADD COLUMN "part_answer" text;--> statement-breakpoint
ALTER TABLE "floor_group" ADD COLUMN "part_min_sqft" numeric;--> statement-breakpoint
ALTER TABLE "floor_group" ADD COLUMN "part_answered_on" date;