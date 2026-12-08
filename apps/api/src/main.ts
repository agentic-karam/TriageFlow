import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { createClient } from "redis";
import { healthRoutes } from "./features/health/index.js";
import { redisIntakeStore, webhookRoutes } from "./features/webhooks/index.js";
import { loadEnv } from "./platform/env/env.js";

const env = loadEnv(process.env);
const redis = createClient({ url: env.REDIS_URL });

await redis.connect();

const app = new Hono().route("/", healthRoutes).route(
  "/",
  webhookRoutes({
    appSecret: env.META_APP_SECRET,
    verifyToken: env.META_VERIFY_TOKEN,
    store: redisIntakeStore(redis),
    // shortcut: logs ids only until the Temporal client is wired in with CommentWorkflow (ticket 19). Never log comment text.
    startCommentWorkflow: async (comment) =>
      console.log(`comment accepted: ${comment.platform}:${comment.platformCommentId} account=${comment.accountId}`),
  }),
);

serve({ fetch: app.fetch, port: env.PORT }, () => console.log(`api listening on :${env.PORT}`));
