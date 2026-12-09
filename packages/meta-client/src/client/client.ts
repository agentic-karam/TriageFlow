import type { Platform } from "@triageflow/contracts";
import { z } from "zod";

// Calls and error codes as documented by Meta, read 2026-12-07 and 2026-12-08 (spec §11.6).
export type MetaClientConfig = {
  /** For example "v26.0". Configuration, never hard-coded in a call. */
  graphVersion: string;
  /** Base URL per platform: graph.facebook.com for Facebook Login, graph.instagram.com for Instagram Login. */
  hosts: Record<Platform, string>;
};

export type MetaErrorKind =
  | "rate_limited"
  | "token_invalid"
  | "not_found"
  | "permission"
  | "blocked"
  | "network"
  | "unknown";

/** A failed Graph call. `retryable` tells the activity's retry policy what to do (spec §8.3). It never contains the token. */
export class MetaError extends Error {
  constructor(
    readonly kind: MetaErrorKind,
    readonly retryable: boolean,
    readonly code: number | undefined,
    detail: string,
  ) {
    super(`Meta ${kind}${code === undefined ? "" : ` (code ${code})`}: ${detail}`);
    this.name = "MetaError";
  }
}

const KINDS: Record<number, [MetaErrorKind, boolean]> = {
  4: ["rate_limited", true],
  17: ["rate_limited", true],
  32: ["rate_limited", true],
  80001: ["rate_limited", true],
  190: ["token_invalid", false],
  100: ["not_found", false],
  200: ["permission", false],
  368: ["blocked", false],
};
const ErrorBody = z.object({ error: z.object({ message: z.string().default(""), code: z.number().optional() }) });
const Created = z.object({ id: z.string() });
const Target = z.object({
  commentId: z.string().regex(/^[\w-]+$/, "not a valid comment id"),
  accessToken: z.string().min(1),
});

type Call = { platform: Platform; commentId: string; accessToken: string };

export function createMetaClient(config: MetaClientConfig) {
  async function call(
    method: "POST" | "DELETE",
    target: Call,
    suffix: string,
    options: { query?: Record<string, string>; body?: unknown } = {},
  ): Promise<unknown> {
    const { commentId, accessToken } = Target.parse(target);
    const url = new URL(`${config.hosts[target.platform]}/${config.graphVersion}/${commentId}${suffix}`);

    for (const [key, value] of Object.entries(options.query ?? {})) url.searchParams.set(key, value);

    let response: Response;

    try {
      response = await fetch(url, {
        method,
        // The token goes in the header, never in the URL, so it cannot end up in a log or a trace (ADR-0016).
        headers: {
          authorization: `Bearer ${accessToken}`,
          ...(options.body ? { "content-type": "application/json" } : {}),
        },
        ...(options.body ? { body: JSON.stringify(options.body) } : {}),
      });
    } catch {
      throw new MetaError("network", true, undefined, "the request did not reach Meta");
    }

    const payload: unknown = await response.json().catch(() => undefined);

    if (response.ok) return payload;

    const parsed = ErrorBody.safeParse(payload);
    const code = parsed.success ? parsed.data.error.code : undefined;
    const [kind, retryable] =
      (code === undefined ? undefined : KINDS[code]) ?? (["unknown", response.status >= 500] as const);

    throw new MetaError(kind, retryable, code, parsed.success ? parsed.data.error.message : `HTTP ${response.status}`);
  }

  return {
    /** Posts a reply under a comment and returns the new comment's id. */
    async reply(input: Call & { message: string }): Promise<{ id: string }> {
      return Created.parse(
        await call("POST", input, input.platform === "instagram" ? "/replies" : "/comments", {
          body: { message: input.message },
        }),
      );
    },

    /** Hides or shows a comment. On Instagram the media owner's own comments stay visible whatever is sent. */
    async setHidden(input: Call & { hidden: boolean }): Promise<void> {
      await call(
        "POST",
        input,
        "",
        input.platform === "instagram"
          ? { query: { hide: String(input.hidden) } }
          : { body: { is_hidden: input.hidden } },
      );
    },

    /** Deletes a comment: used to undo a reply we posted. */
    async remove(input: Call): Promise<void> {
      await call("DELETE", input, "");
    },
  };
}

export type MetaClient = ReturnType<typeof createMetaClient>;
