CREATE TABLE "project_live" (
	"project_id" uuid PRIMARY KEY NOT NULL,
	"data" json NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_live" ADD CONSTRAINT "project_live_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;