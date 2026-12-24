ALTER TABLE "configuration" ADD COLUMN "area_basis" text DEFAULT 'carpet' NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "facts" jsonb DEFAULT '{}'::jsonb NOT NULL;