CREATE TYPE "public"."swipe_action" AS ENUM('pass', 'like');--> statement-breakpoint
ALTER TYPE "public"."application_via" ADD VALUE 'swipe';--> statement-breakpoint
CREATE TABLE "job_swipes" (
	"user_id" uuid NOT NULL,
	"job_id" text NOT NULL,
	"action" "swipe_action" NOT NULL,
	"application_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_swipes_user_id_job_id_pk" PRIMARY KEY("user_id","job_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_sub" text;--> statement-breakpoint
ALTER TABLE "job_swipes" ADD CONSTRAINT "job_swipes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_swipes" ADD CONSTRAINT "job_swipes_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "job_swipes_user" ON "job_swipes" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_google_sub_uq" ON "users" USING btree ("google_sub");