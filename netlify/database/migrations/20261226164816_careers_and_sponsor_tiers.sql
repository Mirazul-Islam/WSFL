CREATE TABLE "job_applications" (
	"id" serial PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"availability" jsonb NOT NULL,
	"experience" text NOT NULL,
	"message" text,
	"status" text DEFAULT 'new' NOT NULL,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sponsors" ALTER COLUMN "tier" SET DEFAULT 'bronze';--> statement-breakpoint
-- The old "partner" level is now the bronze level of the sponsor wall.
UPDATE "sponsors" SET "tier" = 'bronze' WHERE "tier" = 'partner';
