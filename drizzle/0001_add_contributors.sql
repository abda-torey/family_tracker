CREATE TABLE "contributors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"is_pool_member" boolean DEFAULT false NOT NULL,
	"monthly_target" numeric,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "contributors_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "sends" ADD COLUMN "funded_by_id" uuid;--> statement-breakpoint
ALTER TABLE "sends" ADD CONSTRAINT "sends_funded_by_id_contributors_id_fk" FOREIGN KEY ("funded_by_id") REFERENCES "public"."contributors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Seed contributors: Abdul & Dara deposit into the pool (monthly_target set);
-- Abda, Fatuma, Fardowsa are occasional out-of-pool senders (no target).
INSERT INTO "contributors" ("name", "is_pool_member", "monthly_target") VALUES
  ('Abdul',    true,  1100),
  ('Dara',     true,  1100),
  ('Abda',     false, NULL),
  ('Fatuma',   false, NULL),
  ('Fardowsa', false, NULL)
ON CONFLICT ("name") DO NOTHING;