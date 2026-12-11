CREATE TABLE "store_settings" (
	"id" text PRIMARY KEY DEFAULT 'main' NOT NULL,
	"hours" text DEFAULT '' NOT NULL,
	"season" text DEFAULT '' NOT NULL,
	"drop_name" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store_settings" ENABLE ROW LEVEL SECURITY;