# ADR-0020: Frontend performance architecture

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §13.1, §13.5, §13.8
- **Supersedes / superseded by:** none

## Context

The dashboard is live and visually rich: a canvas background that reacts to the cursor, a stream of comment outcomes arriving continuously, charts over weeks of data, and an inbox that can hold tens of thousands of rows. All of that competes for one main thread. If it loses, the interface stutters exactly when the product is busiest. The owner asked for advanced browser performance strategies, Zustand for state, and Server-Sent Events for anything streamed.

## Decision

**The main thread is for input and paint. Everything else moves off it or waits its turn.**

1. **Web Workers for CPU work.** Four workers, each with one job:
   - **Render worker:** draws the light field and cell-loading canvases through `OffscreenCanvas`, so background animation never blocks interaction.
   - **Stream worker:** owns the SSE connection, parses and validates events, coalesces them, and posts one batch per animation frame at most.
   - **Data worker:** aggregates and downsamples series for charts (bucketing by time, largest-triangle downsampling to the pixels available), and computes rollups for the Insights page.
   - **Search worker:** builds and queries the in-memory index behind inbox filtering and the command palette.
   Workers are created lazily, on the first route that needs them. Messages are typed with the shared contracts; large numeric arrays are passed as transferable buffers, not copied.
2. **TanStack Query owns server data; Zustand owns interface and live state.** Every API read and mutation goes through TanStack Query, with optimistic updates on every creator-visible mutation (update the cache at once, roll back on error, reconcile on settle, idempotency key on each). Zustand holds interface state and the high-frequency live slices (activity river, animating counters, connection status), one sliced store per feature with selector subscriptions. Live batches from the stream worker patch the query cache and the Zustand slices in the same tick, and an event that echoes our own optimistic mutation confirms it instead of applying twice.
3. **SSE for everything streamed.** One event stream per workspace carries outcome events, counter updates, and hold-queue changes. The assistant's replies stream over SSE as well. Streams resume with `Last-Event-ID`, send heartbeats, and reconnect with backoff. No WebSockets.
4. **Render on the server first.** React Server Components and streaming with Suspense deliver the shell and first data without client JavaScript for static parts; client components are the interactive islands. Heavy client code (effects, charts, the assistant) is split per route and loaded on demand.
5. **Never render what is not visible.** Long lists are virtualised; off-screen sections use `content-visibility`; canvases and loops pause when hidden or off screen.
6. **Yield to input.** Non-urgent state updates run in transitions; long main-thread tasks are broken up and yield between chunks; nothing on the main thread may run longer than 50 ms.
7. **Measure in the field.** Core Web Vitals (with interaction latency as the headline) and long-frame data are reported from real sessions, and budgets are enforced in CI.

## Options considered

| Option | For | Against |
|---|---|---|
| Workers + batched Zustand + SSE + server-first rendering (chosen) | Keeps input responsive under load; each technique targets a named cost | More moving parts; worker code is harder to debug |
| Everything on the main thread, optimise when slow | Simplest start | The live stream, canvas, and charts collide by design; retrofitting workers later is a rewrite of data flow |
| WebSockets for live data | Two-way | The stream is one-way; SSE reconnects and resumes natively and passes through HTTP infrastructure |
| Zustand alone for server data too | One tool | Rebuilds caching, pagination, retries, and optimistic rollback by hand |
| A heavier state library with built-in sync | Batteries included | More concepts than the app needs |
| Canvas or WebGL charts for everything | Fast at any size | Loses accessibility and theming of SVG charts; downsampling in a worker removes the need at our sizes |

## Consequences

- Data flow has one shape: server → SSE → stream worker → one batched update of the query cache and live store → selective re-render. Components never talk to the event stream directly.
- Optimistic updates make the interface feel instant, at the cost of a rollback path for every mutation; each mutation is tested for success, failure with rollback, and the echoed live event.
- Charts receive at most a few points per horizontal pixel, whatever the date range.
- `OffscreenCanvas` is required for the render worker; where it is unavailable the light field falls back to a static image.
- A shared worker (one connection for all open tabs) is a later optimisation, not part of the first build, because support differs across browsers.
- Worker boundaries are tested with recorded message sequences.

## How we will check it

- Budgets in `web-quality.yml` on Overview and Inbox with the simulator streaming: interaction latency at the 75th percentile under 200 ms; no main-thread task over 50 ms attributable to our code during a 60-second stream at 20 events per second; largest contentful paint under 2.5 s.
- A stress test: 50,000 inbox rows and 100 events per second for one minute, asserting frame rate and memory stay within set limits.
- Bundle-size diff per route; the effects, charts, and assistant chunks must not appear in the Inbox route's initial load.
- Field metrics dashboard for web vitals and long frames, by route.

## Revisit when

Field data shows interaction latency over budget despite these measures, or a worker's messaging overhead exceeds the work it saves.

## References

- web.dev guidance on Core Web Vitals, Interaction to Next Paint, and optimising long tasks.
- MDN: Web Workers, `OffscreenCanvas`, transferable objects, Server-Sent Events, `content-visibility`.
- Next.js documentation: Server Components, streaming, lazy loading.
- Zustand and TanStack Virtual documentation.
