ALTER TABLE "seeker_profiles" ADD COLUMN "funcs" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
UPDATE "seeker_profiles" SET "funcs" = ARRAY["func"] WHERE "func" IS NOT NULL;
