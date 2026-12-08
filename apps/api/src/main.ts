import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { healthRoutes } from "./features/health/index.js";

const app = new Hono().route("/", healthRoutes);

// shortcut: PORT is read directly here, move it to the app's env module when the first real variable arrives (ADR-0016)
const port = Number(process.env.PORT ?? 8080);
serve({ fetch: app.fetch, port }, () => console.log(`api listening on :${port}`));
