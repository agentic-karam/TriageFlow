"use client";

import { Button, Card, CellLoader, OutcomePill } from "@triageflow/ui";
import { useState } from "react";
import { useHolds, useResolveHold } from "../../application/use-holds/use-holds";

/** The "Needs you" queue: what was held, why, and one-press decisions. */
export function HoldQueue() {
  const [status, setStatus] = useState("");
  const holds = useHolds();
  const resolve = useResolveHold(setStatus);

  return (
    <div className="grid gap-4">
      {/* Results of approve and dismiss are announced without moving focus. */}
      <p
        role="status"
        aria-live="polite"
        className={
          status
            ? "rounded-md border border-line-strong bg-raised px-3 py-2 text-[13px] text-ink-secondary"
            : "tf-sr-only"
        }
      >
        {status}
      </p>

      {holds.isPending ? <CellLoader label="Loading the comments that need you" cells={36} columns={18} /> : null}
      {holds.data?.length === 0 ? (
        <Card className="text-ink-secondary">Nothing needs you right now. Everything else is being handled.</Card>
      ) : null}

      <ul className="grid gap-3">
        {holds.data?.map((hold) => (
          <li key={hold.id}>
            <Card as="article" aria-label={`Comment from ${hold.author}`} className="grid gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium">@{hold.author}</span>
                <OutcomePill outcome="hold" />
                <span className="text-[13px] text-muted">
                  on “{hold.post}” · {hold.minutesAgo} min ago
                </span>
              </div>
              <p>{hold.text}</p>
              <p className="text-[13px] text-ink-secondary">
                <span className="font-medium text-ink">Why it is here: </span>
                {hold.reason}
              </p>
              {hold.suggestedReply ? (
                <blockquote className="rounded-md border border-line bg-accent-soft px-3 py-2 text-ink-secondary">
                  <span className="mb-1 block text-[12px] font-medium tracking-[0.01em] text-muted">
                    Suggested reply
                  </span>
                  {hold.suggestedReply}
                </blockquote>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {hold.suggestedReply ? (
                  <Button variant="primary" onClick={() => resolve.mutate({ id: hold.id, decision: "approve" })}>
                    Approve and send<span className="tf-sr-only"> the reply to {hold.author}</span>
                  </Button>
                ) : null}
                <Button onClick={() => resolve.mutate({ id: hold.id, decision: "dismiss" })}>
                  Dismiss<span className="tf-sr-only"> the comment from {hold.author}</span>
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
