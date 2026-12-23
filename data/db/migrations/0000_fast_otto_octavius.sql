CREATE TYPE "public"."access_tier" AS ENUM('open', 'otp');--> statement-breakpoint
CREATE TYPE "public"."amenity_category" AS ENUM('wellness', 'sports', 'social', 'mobility', 'security', 'work', 'other');--> statement-breakpoint
CREATE TYPE "public"."reg_zone_confidence" AS ENUM('confirmed', 'likely', 'unverified');--> statement-breakpoint
CREATE TYPE "public"."construction_status" AS ENUM('not_started', 'under_construction', 'completed');--> statement-breakpoint
CREATE TYPE "public"."entity_type" AS ENUM('llp', 'private_limited', 'other');--> statement-breakpoint
CREATE TYPE "public"."land_use" AS ENUM('residential', 'commercial', 'mixed', 'other');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('photo', 'floor_plan', 'master_plan', 'brochure', 'price_sheet', 'construction_update');--> statement-breakpoint
CREATE TYPE "public"."mode" AS ENUM('residential', 'commercial');--> statement-breakpoint
CREATE TYPE "public"."nearby_category" AS ENUM('metro', 'airport', 'school', 'hospital', 'mall', 'office_hub', 'other');--> statement-breakpoint
CREATE TYPE "public"."offer_mode" AS ENUM('buy', 'rent', 'lease');--> statement-breakpoint
CREATE TYPE "public"."plan_type" AS ENUM('construction_linked', 'time_linked', 'possession_linked', 'other');--> statement-breakpoint
CREATE TYPE "public"."project_type" AS ENUM('residential', 'commercial', 'mixed', 'retail', 'hospitality');--> statement-breakpoint
CREATE TYPE "public"."publish_status" AS ENUM('draft', 'in_review', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."reg_zone" AS ENUM('sez', 'dta', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."segment" AS ENUM('residential', 'commercial', 'both');--> statement-breakpoint
CREATE TYPE "public"."sez_subtype" AS ENUM('processing', 'non_processing', 'dual_use', 'sez_only');--> statement-breakpoint
CREATE TYPE "public"."stage" AS ENUM('upcoming', 'new_launch', 'under_construction', 'ready_to_move');--> statement-breakpoint
CREATE TYPE "public"."unit_kind" AS ENUM('apartment', 'penthouse', 'office', 'full_floor_plate', 'coworking_managed', 'retail_showroom', 'hospitality_unit');--> statement-breakpoint
CREATE TABLE "amenity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "amenity_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"category" "amenity_category" NOT NULL,
	"icon_key" text
);
--> statement-breakpoint
CREATE TABLE "block" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "block_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"zone_id" uuid NOT NULL,
	"block_no" integer NOT NULL,
	"name" text NOT NULL,
	"land_use" "land_use" NOT NULL,
	"default_reg_zone" "reg_zone" NOT NULL,
	"map_geometry" jsonb,
	CONSTRAINT "block_zoneId_blockNo_unique" UNIQUE("zone_id","block_no")
);
--> statement-breakpoint
CREATE TABLE "commute_destination" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "commute_destination_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "configuration" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "configuration_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"tower_id" uuid,
	"unit_kind" "unit_kind" NOT NULL,
	"label" text NOT NULL,
	"bedrooms" smallint,
	"carpet_area_sqft" numeric NOT NULL,
	"built_up_area_sqft" numeric,
	"super_built_up_area_sqft" numeric,
	"offer_modes" "offer_mode"[] NOT NULL,
	"price_min_inr" bigint,
	"price_max_inr" bigint,
	"price_on_request" boolean DEFAULT true NOT NULL,
	"rent_min_inr" bigint,
	"rent_max_inr" bigint,
	"rate_per_sqft_inr" bigint,
	"units_total" integer,
	"units_available" integer,
	"floor_from" smallint,
	"floor_to" smallint,
	"floor_plan_media_id" uuid,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "developer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "developer_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"about" text,
	"website" text,
	CONSTRAINT "developer_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "project_document" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "project_document_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"issuer" text,
	"issued_on" date,
	"url" text,
	"access_tier" "access_tier" DEFAULT 'open' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "faq" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "faq_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "featured_slot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "featured_slot_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"segment" "segment" NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"starts_on" date,
	"ends_on" date
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "media_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"tower_id" uuid,
	"configuration_id" uuid,
	"kind" "media_kind" NOT NULL,
	"category" text,
	"url" text,
	"title" text NOT NULL,
	"alt_text" text NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"access_tier" "access_tier" DEFAULT 'open' NOT NULL,
	"is_artist_impression" boolean DEFAULT false NOT NULL,
	"captured_on" date,
	"width" integer NOT NULL,
	"height" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nearby_place" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "nearby_place_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"category" "nearby_category" NOT NULL,
	"distance_km" numeric NOT NULL,
	"travel_time_min" integer,
	"lat" double precision,
	"lng" double precision
);
--> statement-breakpoint
CREATE TABLE "payment_installment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "payment_installment_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"plan_id" uuid NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"milestone" text NOT NULL,
	"percent" numeric NOT NULL,
	"due_note" text
);
--> statement-breakpoint
CREATE TABLE "payment_plan_project" (
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "payment_plan_project_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"plan_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	CONSTRAINT "payment_plan_project_plan_id_project_id_pk" PRIMARY KEY("plan_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "payment_plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "payment_plan_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"plan_type" "plan_type" NOT NULL,
	"booking_amount_pct" numeric,
	"notes" text,
	"source" text,
	"as_of" date
);
--> statement-breakpoint
CREATE TABLE "popular_search" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "popular_search_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"mode" "mode" NOT NULL,
	"label" text NOT NULL,
	"params" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_amenity" (
	"seq" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_amenity_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"amenity_id" uuid,
	"custom_label" text,
	CONSTRAINT "one_of_amenity_or_label" CHECK (num_nonnulls("project_amenity"."amenity_id", "project_amenity"."custom_label") = 1)
);
--> statement-breakpoint
CREATE TABLE "project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "project_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"project_type" "project_type" NOT NULL,
	"stage" "stage" NOT NULL,
	"developer_id" uuid NOT NULL,
	"promoter_entity_id" uuid,
	"block_id" uuid NOT NULL,
	"footprint" text,
	"address_text" text,
	"lat" double precision,
	"lng" double precision,
	"boundary" jsonb,
	"reg_zone" "reg_zone" DEFAULT 'unknown' NOT NULL,
	"sez_subtype" "sez_subtype",
	"reg_zone_confidence" "reg_zone_confidence" DEFAULT 'unverified' NOT NULL,
	"reg_zone_evidence" text,
	"launch_date" date,
	"possession_date" date,
	"overview" text DEFAULT '' NOT NULL,
	"highlights" text[] DEFAULT '{}' NOT NULL,
	"specifications" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"land_area_acres" numeric,
	"total_units" integer,
	"seo_title" text,
	"seo_description" text,
	"publish_status" "publish_status" DEFAULT 'draft' NOT NULL,
	"last_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "promoter_entity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"developer_id" uuid NOT NULL,
	"legal_name" text NOT NULL,
	"entity_type" "entity_type" NOT NULL,
	"gujrera_promoter_ref" text
);
--> statement-breakpoint
CREATE TABLE "rera_registration" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "rera_registration_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"registration_no" text NOT NULL,
	"registration_code" text,
	"phase_label" text,
	"approving_authority" text,
	"registered_on" date,
	"declared_completion_date" date,
	"status" text,
	"source_url" text,
	"last_synced_at" timestamp with time zone,
	CONSTRAINT "rera_registration_registrationNo_unique" UNIQUE("registration_no")
);
--> statement-breakpoint
CREATE TABLE "tower" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "tower_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"floors" integer,
	"units_total" integer,
	"units_available" integer,
	"construction_status" "construction_status" NOT NULL,
	"progress_pct" numeric,
	"expected_completion" date,
	"rera_registration_id" uuid,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "zone" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "zone_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"zone_no" integer NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "zone_zoneNo_unique" UNIQUE("zone_no")
);
--> statement-breakpoint
ALTER TABLE "block" ADD CONSTRAINT "block_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zone"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "configuration" ADD CONSTRAINT "configuration_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "configuration" ADD CONSTRAINT "configuration_tower_id_tower_id_fk" FOREIGN KEY ("tower_id") REFERENCES "public"."tower"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_document" ADD CONSTRAINT "project_document_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "faq" ADD CONSTRAINT "faq_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "featured_slot" ADD CONSTRAINT "featured_slot_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_tower_id_tower_id_fk" FOREIGN KEY ("tower_id") REFERENCES "public"."tower"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_configuration_id_configuration_id_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."configuration"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nearby_place" ADD CONSTRAINT "nearby_place_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_installment" ADD CONSTRAINT "payment_installment_plan_id_payment_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."payment_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_plan_project" ADD CONSTRAINT "payment_plan_project_plan_id_payment_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."payment_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_plan_project" ADD CONSTRAINT "payment_plan_project_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_amenity" ADD CONSTRAINT "project_amenity_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_amenity" ADD CONSTRAINT "project_amenity_amenity_id_amenity_id_fk" FOREIGN KEY ("amenity_id") REFERENCES "public"."amenity"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_developer_id_developer_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_promoter_entity_id_promoter_entity_id_fk" FOREIGN KEY ("promoter_entity_id") REFERENCES "public"."promoter_entity"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_block_id_block_id_fk" FOREIGN KEY ("block_id") REFERENCES "public"."block"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promoter_entity" ADD CONSTRAINT "promoter_entity_developer_id_developer_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rera_registration" ADD CONSTRAINT "rera_registration_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tower" ADD CONSTRAINT "tower_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tower" ADD CONSTRAINT "tower_rera_registration_id_rera_registration_id_fk" FOREIGN KEY ("rera_registration_id") REFERENCES "public"."rera_registration"("id") ON DELETE no action ON UPDATE no action;