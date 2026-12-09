"use client";

import { Card, CellLoader, Metric, OutcomePill } from "@triageflow/ui";
import Link from "next/link";
import { useHolds } from "../../../holds";
import { useComments } from "../../../inbox";

const TIERS = [
  { id: "rules", label: "Rules", note: "free" },
  { id: "keyword", label: "Keyword rules", note: "free, instant" },
  { id: "classifier", label: "Classifier", note: "almost free" },
  { id: "llm", label: "Claude", note: "paid" },
] as const;

/** The home page: how much was handled without you, what is happening now, and what needs you. */
export function Overview() {
  const comments = useComments();
  const holds = useHolds();
  const rows = comments.data ?? [];
  const handled = rows.filter((row) => row.outcome !== "hold").length;
  const noModel = rows.filter((row) => row.tier !== "llm").length;
  const share = (count: number) => (rows.length ? Math.round((count / rows.length) * 100) : 0);

  if (comments.isPending) return <CellLoader label="Loading your overview" cells={54} columns={18} />;

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Metric
          label="Handled without you"
          value={`${share(handled)}%`}
          hint={`${handled} of ${rows.length} comments`}
        />
        <Metric
          label="Replies sent"
          value={String(rows.filter((row) => row.outcome === "replied").length)}
          hint={`${rows.filter((row) => row.tier === "keyword").length} by keyword rule, instantly`}
        />
        <Metric
          label="Resolved with no AI call"
          value={`${share(noModel)}%`}
          hint="Rules, keywords and the classifier"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <Card as="section" aria-labelledby="activity-heading" className="grid min-w-0 grid-cols-1 content-start gap-3">
          <h2 id="activity-heading" className="text-xl font-semibold tracking-[-0.01em]">
            Latest activity
          </h2>
          <ul className="grid grid-cols-1">
            {rows.slice(0, 7).map((row) => (
              <li key={row.id} className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
                <OutcomePill outcome={row.outcome} />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium">@{row.author}</span>{" "}
                  <span className="text-ink-secondary">{row.text}</span>
                </span>
                <span className="shrink-0 text-[13px] text-muted">{row.minutesAgo} min</span>
              </li>
            ))}
          </ul>
          <Link
            href="/inbox"
            className="tf-focus w-fit rounded-sm text-[13px] font-medium underline underline-offset-2"
          >
            Open the inbox
          </Link>
        </Card>

        <div className="grid content-start gap-4">
          <Card as="section" aria-labelledby="needs-heading" className="grid gap-2">
            <h2 id="needs-heading" className="text-xl font-semibold tracking-[-0.01em]">
              Needs you
            </h2>
            <p className="text-ink-secondary">
              {holds.data?.length
                ? `${holds.data.length} comments are waiting for your decision.`
                : "Nothing is waiting for you."}
            </p>
            <Link
              href="/needs-you"
              className="tf-focus w-fit rounded-sm text-[13px] font-medium underline underline-offset-2"
            >
              Review them
            </Link>
          </Card>

          <Card as="section" aria-labelledby="tiers-heading" className="grid gap-3">
            <h2 id="tiers-heading" className="text-xl font-semibold tracking-[-0.01em]">
              Who decided
            </h2>
            <ul className="grid gap-2">
              {TIERS.map((tier) => {
                const percent = share(rows.filter((row) => row.tier === tier.id).length);

                return (
                  <li key={tier.id} className="grid gap-1 text-[13px]">
                    <div className="flex justify-between gap-2">
                      <span>
                        {tier.label} <span className="text-muted">({tier.note})</span>
                      </span>
                      <span className="font-mono">{percent}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-accent-soft" aria-hidden="true">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
