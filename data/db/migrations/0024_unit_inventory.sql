CREATE TABLE "rera_rate" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_no" text NOT NULL,
	"unit_kind" "unit_kind" NOT NULL,
	"kind" text NOT NULL,
	"year" smallint,
	"units" integer NOT NULL,
	"mid_per_sqft_inr" bigint NOT NULL,
	CONSTRAINT "rera_rate_group" UNIQUE NULLS NOT DISTINCT("registration_no","unit_kind","kind","year")
);
--> statement-breakpoint
CREATE TABLE "rera_unit_count" (
	"registration_no" text NOT NULL,
	"filed_on" date NOT NULL,
	"unit_count" integer NOT NULL,
	"booked_count" integer NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rera_unit_count_registration_no_filed_on_pk" PRIMARY KEY("registration_no","filed_on")
);
--> statement-breakpoint
CREATE TABLE "rera_unit_reading" (
	"registration_no" text PRIMARY KEY NOT NULL,
	"external_id" text NOT NULL,
	"filing_ref" text NOT NULL,
	"filed_on" date NOT NULL,
	"period_ends_on" date,
	"unit_count" integer NOT NULL,
	"booked_count" integer NOT NULL,
	"values_hidden" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"held" jsonb
);
--> statement-breakpoint
CREATE TABLE "rera_unit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "rera_unit_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"registration_no" text NOT NULL,
	"block" text NOT NULL,
	"wing" text,
	"floor" text,
	"number" text NOT NULL,
	"unit_kind" "unit_kind" NOT NULL,
	"carpet_sqft" integer NOT NULL,
	"booked" boolean,
	CONSTRAINT "rera_unit_number" UNIQUE("registration_no","block","number")
);
--> statement-breakpoint
ALTER TABLE "rera_rate" ADD CONSTRAINT "rera_rate_registration_no_rera_unit_reading_registration_no_fk" FOREIGN KEY ("registration_no") REFERENCES "public"."rera_unit_reading"("registration_no") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rera_unit_count" ADD CONSTRAINT "rera_unit_count_registration_no_rera_registration_registration_no_fk" FOREIGN KEY ("registration_no") REFERENCES "public"."rera_registration"("registration_no") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rera_unit_reading" ADD CONSTRAINT "rera_unit_reading_registration_no_rera_registration_registration_no_fk" FOREIGN KEY ("registration_no") REFERENCES "public"."rera_registration"("registration_no") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rera_unit" ADD CONSTRAINT "rera_unit_registration_no_rera_unit_reading_registration_no_fk" FOREIGN KEY ("registration_no") REFERENCES "public"."rera_unit_reading"("registration_no") ON DELETE cascade ON UPDATE no action;