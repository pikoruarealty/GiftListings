-- Fixed commute places moved to where OpenStreetMap has them (checked 2026-12-24).
UPDATE "commute_destination" SET "lat" = 23.15335, "lng" = 72.68558 WHERE "id" = 'gift-metro';
--> statement-breakpoint
UPDATE "commute_destination" SET "lat" = 23.0747, "lng" = 72.6242 WHERE "id" = 'ahmedabad-airport';
--> statement-breakpoint
UPDATE "commute_destination" SET "lat" = 23.2348, "lng" = 72.6303 WHERE "id" = 'gandhinagar-station';
--> statement-breakpoint
UPDATE "commute_destination" SET "lat" = 23.0263, "lng" = 72.601 WHERE "id" = 'ahmedabad-junction';
--> statement-breakpoint
UPDATE "commute_destination" SET "lat" = 23.1933, "lng" = 72.6349 WHERE "id" = 'infocity';
--> statement-breakpoint
UPDATE "commute_destination" SET "lat" = 23.1564, "lng" = 72.6653 WHERE "id" = 'pdeu';
