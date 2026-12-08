import { timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { type ReceiveDeps, receiveComments } from "../../../application/receive-webhook/receive-webhook.js";
import { commentsFromWebhook } from "../../../domain/meta-payload/meta-payload.js";
import { isValidSignature } from "../../../domain/signature/signature.js";

export type WebhookConfig = ReceiveDeps & { appSecret: string; verifyToken: string; now?: () => Date };

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function webhookRoutes(config: WebhookConfig) {
  return (
    new Hono()
      // Meta's one-time subscription handshake: echo the challenge when the token matches.
      .get("/webhooks/meta", (c) => {
        const { "hub.mode": mode, "hub.verify_token": token, "hub.challenge": challenge } = c.req.query();

        if (mode !== "subscribe" || !challenge || !sameText(token ?? "", config.verifyToken))
          return c.text("forbidden", 403);

        return c.text(challenge);
      })
      .post("/webhooks/meta", async (c) => {
        // The signature covers the exact bytes sent, so read the raw body before parsing anything.
        const rawBody = await c.req.text();

        if (!isValidSignature(rawBody, c.req.header("x-hub-signature-256"), config.appSecret))
          return c.text("invalid signature", 401);

        let payload: unknown;

        try {
          payload = JSON.parse(rawBody);
        } catch {
          return c.text("invalid json", 400);
        }

        const comments = commentsFromWebhook(payload, (config.now?.() ?? new Date()).toISOString());

        // A failure here becomes a 500, which makes Meta retry the delivery.
        return c.json(await receiveComments(comments, config));
      })
  );
}
