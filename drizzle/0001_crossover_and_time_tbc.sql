ALTER TABLE "matches" ADD COLUMN "time_tbc" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "seasons" ADD COLUMN "crossover_win_points" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "seasons" ADD COLUMN "crossover_draw_points" integer DEFAULT 0 NOT NULL;