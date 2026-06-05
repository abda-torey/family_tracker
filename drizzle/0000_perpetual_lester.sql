CREATE TABLE "budgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" text NOT NULL,
	"monthly_cap" numeric NOT NULL,
	"effective_from" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contributions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"contributor" text NOT NULL,
	"amount_usd" numeric NOT NULL,
	"method" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "recipients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"role" text,
	"location" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sends" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"recipient_id" uuid,
	"category" text NOT NULL,
	"amount_usd" numeric NOT NULL,
	"via" text,
	"note" text,
	"out_of_pool" boolean DEFAULT false NOT NULL,
	"funded_by" text,
	"logged_by" text,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "sends" ADD CONSTRAINT "sends_recipient_id_recipients_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."recipients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contributions_date_idx" ON "contributions" USING btree ("date");--> statement-breakpoint
CREATE INDEX "contributions_contributor_idx" ON "contributions" USING btree ("contributor");--> statement-breakpoint
CREATE INDEX "sends_date_idx" ON "sends" USING btree ("date");--> statement-breakpoint
CREATE INDEX "sends_category_idx" ON "sends" USING btree ("category");--> statement-breakpoint
CREATE INDEX "sends_oop_idx" ON "sends" USING btree ("out_of_pool");