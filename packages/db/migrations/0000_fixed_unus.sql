CREATE TYPE "public"."action" AS ENUM('REPLY', 'HIDE', 'NONE', 'HOLD');--> statement-breakpoint
CREATE TYPE "public"."autonomy_preset" AS ENUM('autopilot', 'cautious', 'moderate_only');--> statement-breakpoint
CREATE TYPE "public"."hold_reason" AS ENUM('protected_label', 'account_penalty', 'integrity_check_failed', 'creator_setting', 'cannot_answer');--> statement-breakpoint
CREATE TYPE "public"."hold_status" AS ENUM('open', 'resolved', 'expired');--> statement-breakpoint
CREATE TYPE "public"."label" AS ENUM('praise', 'question', 'feedback', 'neutral', 'spam', 'toxic', 'threat', 'crisis', 'sensitive');--> statement-breakpoint
CREATE TYPE "public"."model_version_status" AS ENUM('candidate', 'shadow', 'production', 'retired');--> statement-breakpoint
CREATE TYPE "public"."platform" AS ENUM('instagram', 'facebook');--> statement-breakpoint
CREATE TYPE "public"."reply_source" AS ENUM('generated', 'keyword');--> statement-breakpoint
CREATE TYPE "public"."reply_status" AS ENUM('posted', 'held', 'deleted', 'failed');--> statement-breakpoint
CREATE TYPE "public"."tier" AS ENUM('rules', 'classifier', 'llm');--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"platform_comment_id" text NOT NULL,
	"parent_id" uuid,
	"author_handle" text NOT NULL,
	"author_platform_id" text NOT NULL,
	"text" text,
	"language" text,
	"received_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"platform_post_id" text NOT NULL,
	"caption" text,
	"media_type" text,
	"permalink" text,
	"thumbnail_url" text,
	"posted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "decision_trace" (
	"decision_id" uuid NOT NULL,
	"step" text NOT NULL,
	"input_ref" text,
	"output_json" jsonb,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "decision_trace_decision_id_step_pk" PRIMARY KEY("decision_id","step")
);
--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"comment_id" uuid NOT NULL,
	"tier_resolved" "tier" NOT NULL,
	"label" "label" NOT NULL,
	"confidence" real NOT NULL,
	"action" "action" NOT NULL,
	"reply_source" "reply_source",
	"model_version" text,
	"prompt_version" text,
	"policy_version" text NOT NULL,
	"llm_calls" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(12, 6) DEFAULT '0' NOT NULL,
	"latency_ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"decision_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"payload_json" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "holds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"comment_id" uuid NOT NULL,
	"reason" "hold_reason" NOT NULL,
	"suggested_action" "action",
	"suggested_reply" text,
	"status" "hold_status" DEFAULT 'open' NOT NULL,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "replies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"comment_id" uuid NOT NULL,
	"platform_reply_id" text,
	"text" text NOT NULL,
	"status" "reply_status" NOT NULL,
	"posted_at" timestamp with time zone,
	CONSTRAINT "replies_platform_reply_id_unique" UNIQUE("platform_reply_id")
);
--> statement-breakpoint
CREATE TABLE "connected_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"platform" "platform" NOT NULL,
	"platform_account_id" text NOT NULL,
	"display_name" text NOT NULL,
	"token_ciphertext" text NOT NULL,
	"token_expires_at" timestamp with time zone,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"plan" text DEFAULT 'free' NOT NULL,
	"autonomy_preset" "autonomy_preset" DEFAULT 'autopilot' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "model_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"artifact_uri" text NOT NULL,
	"metrics_json" jsonb NOT NULL,
	"thresholds_json" jsonb NOT NULL,
	"status" "model_version_status" DEFAULT 'candidate' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage_daily" (
	"account_id" uuid NOT NULL,
	"date" date NOT NULL,
	"comments" integer DEFAULT 0 NOT NULL,
	"llm_calls" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(12, 6) DEFAULT '0' NOT NULL,
	"replies" integer DEFAULT 0 NOT NULL,
	"hides" integer DEFAULT 0 NOT NULL,
	"holds" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "usage_daily_account_id_date_pk" PRIMARY KEY("account_id","date")
);
--> statement-breakpoint
CREATE TABLE "keyword_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"keywords" text[] NOT NULL,
	"messages" text[] NOT NULL,
	"post_ids" uuid[] DEFAULT '{}' NOT NULL,
	"smart_match" boolean DEFAULT false NOT NULL,
	"cooldown_hours" integer DEFAULT 24 NOT NULL,
	"active_from" timestamp with time zone,
	"active_until" timestamp with time zone,
	"enabled" boolean DEFAULT true NOT NULL,
	"match_count" integer DEFAULT 0 NOT NULL,
	"sent_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "keyword_rules_keywords_present" CHECK (cardinality("keyword_rules"."keywords") >= 1),
	CONSTRAINT "keyword_rules_message_variants" CHECK (cardinality("keyword_rules"."messages") between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "knowledge_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "policy_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"account_id" uuid,
	"matrix_json" jsonb NOT NULL,
	"blocklist" text[] DEFAULT '{}' NOT NULL,
	"allowlist" text[] DEFAULT '{}' NOT NULL,
	"link_whitelist" text[] DEFAULT '{}' NOT NULL,
	"pacing" jsonb,
	CONSTRAINT "policy_settings_scope" UNIQUE NULLS NOT DISTINCT("workspace_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "voice_profiles" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"style_guide" text,
	"examples_json" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_thread_id_chat_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."chat_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_parent_id_comments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_account_id_connected_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."connected_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decision_trace" ADD CONSTRAINT "decision_trace_decision_id_decisions_id_fk" FOREIGN KEY ("decision_id") REFERENCES "public"."decisions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_events" ADD CONSTRAINT "feedback_events_decision_id_decisions_id_fk" FOREIGN KEY ("decision_id") REFERENCES "public"."decisions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holds" ADD CONSTRAINT "holds_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holds" ADD CONSTRAINT "holds_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replies" ADD CONSTRAINT "replies_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connected_accounts" ADD CONSTRAINT "connected_accounts_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_daily" ADD CONSTRAINT "usage_daily_account_id_connected_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."connected_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD CONSTRAINT "keyword_rules_account_id_connected_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."connected_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "knowledge_items" ADD CONSTRAINT "knowledge_items_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "policy_settings" ADD CONSTRAINT "policy_settings_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "policy_settings" ADD CONSTRAINT "policy_settings_account_id_connected_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."connected_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voice_profiles" ADD CONSTRAINT "voice_profiles_account_id_connected_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."connected_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_messages_thread_created" ON "chat_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "comments_platform_comment_id" ON "comments" USING btree ("platform_comment_id");--> statement-breakpoint
CREATE INDEX "comments_post_received" ON "comments" USING btree ("post_id","received_at");--> statement-breakpoint
CREATE UNIQUE INDEX "posts_account_platform_post" ON "posts" USING btree ("account_id","platform_post_id");--> statement-breakpoint
CREATE UNIQUE INDEX "decisions_comment" ON "decisions" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "decisions_created_action" ON "decisions" USING btree ("created_at","action");--> statement-breakpoint
CREATE INDEX "holds_status_created" ON "holds" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "connected_accounts_platform_account" ON "connected_accounts" USING btree ("platform","platform_account_id");