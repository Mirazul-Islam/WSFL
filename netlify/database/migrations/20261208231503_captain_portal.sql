ALTER TABLE "teams" ADD COLUMN "captain_token" text;--> statement-breakpoint
UPDATE "teams" SET "captain_token" = replace(gen_random_uuid()::text, '-', '') WHERE "captain_token" IS NULL;--> statement-breakpoint
ALTER TABLE "teams" ALTER COLUMN "captain_token" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "waivers" ADD COLUMN "emergency_relation" text;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_captain_token_unique" UNIQUE("captain_token");
