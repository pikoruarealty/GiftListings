ALTER TABLE "news_item" ADD COLUMN "via" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
UPDATE "news_item" SET "via" = jsonb_build_array(CASE "source" WHEN 'ifsca' THEN 'IFSCA website' WHEN 'pib' THEN 'PIB feed' WHEN 'propshort' THEN 'PropShort' ELSE 'Google Alerts' END);
