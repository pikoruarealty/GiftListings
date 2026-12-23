CREATE TABLE "floor_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "floor_group_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"floor_from" text NOT NULL,
	"floor_to" text NOT NULL,
	"unit_kind" "unit_kind" NOT NULL,
	"units_per_floor" integer NOT NULL,
	"carpet_min_sqft" numeric NOT NULL,
	"carpet_max_sqft" numeric NOT NULL,
	"floor_plan_media_id" uuid,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nearby_place" ADD COLUMN "distance_source" text;--> statement-breakpoint
ALTER TABLE "floor_group" ADD CONSTRAINT "floor_group_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "configuration" DROP COLUMN "floor_from";--> statement-breakpoint
ALTER TABLE "configuration" DROP COLUMN "floor_to";