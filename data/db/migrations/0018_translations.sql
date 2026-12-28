ALTER TABLE "developer" ADD COLUMN "translations" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "translations" jsonb DEFAULT '{}'::jsonb NOT NULL;