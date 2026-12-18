ALTER TABLE "ai_requests" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "description_source" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "source_contacts" jsonb;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "rewrite_hash" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "rewritten_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "rewrite_error" text;