ALTER TABLE "rera_rate" ADD COLUMN "filed_on" date;--> statement-breakpoint
-- Figures kept so far were only ever kept for the same filing, so the reading's date is theirs.
UPDATE "rera_rate" SET "filed_on" = "rera_unit_reading"."filed_on" FROM "rera_unit_reading" WHERE "rera_unit_reading"."registration_no" = "rera_rate"."registration_no";--> statement-breakpoint
ALTER TABLE "rera_rate" ALTER COLUMN "filed_on" SET NOT NULL;
