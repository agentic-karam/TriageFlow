"use client";

import { Card, CellLoader, OutcomePill, SegmentedTabs } from "@triageflow/ui";
import { type InboxTab, useComments, useInboxStore } from "../../application/inbox-store/inbox-store";

const TIER = {
  rules: "Rules, no model",
  keyword: "Your keyword rule, no model",
  classifier: "Classifier",
  llm: "Claude",
} as const;
const TABS: { id: InboxTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "replied", label: "Replied" },
  { id: "hidden", label: "Hidden" },
  { id: "hold", label: "Needs you" },
  { id: "none", label: "No action" },
];

/** Every comment and what happened to it, with the reason one press away. */
export function InboxList() {
  const { tab, openId, setTab, toggle } = useInboxStore();
  const comments = useComments();
  const rows = comments.data ?? [];
  const visible = tab === "all" ? rows : rows.filter((row) => row.outcome === tab);

  return (
    <div className="grid gap-4">
      <SegmentedTabs
        label="Filter by outcome"
        tabs={TABS.map((t) => ({
          ...t,
          count: t.id === "all" ? rows.length : rows.filter((row) => row.outcome === t.id).length,
        }))}
        value={tab}
        onChange={setTab}
        panelId="inbox-panel"
      />

      <div role="tabpanel" id="inbox-panel" aria-labelledby={`inbox-panel-tab-${tab}`}>
        {comments.isPending ? <CellLoader label="Loading comments" cells={36} columns={18} /> : null}
        {!comments.isPending && visible.length === 0 ? (
          <Card className="text-ink-secondary">No comments with this outcome yet.</Card>
        ) : null}

        <ul className="grid gap-2">
          {visible.map((row) => (
            <li key={row.id}>
              <Card className="grid gap-2" style={{ padding: 12 }}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-medium">@{row.author}</span>
                  <OutcomePill
                    outcome={row.outcome}
                    {...(row.tier === "keyword" ? { detail: "by your keyword rule" } : {})}
                  />
                  {row.tier === "keyword" ? (
                    <span className="rounded-xs border border-line-strong px-1.5 text-[12px] text-ink-secondary">
                      keyword
                    </span>
                  ) : null}
                  <span className="text-[13px] text-muted">
                    on “{row.post}” · {row.minutesAgo} min ago
                  </span>
                  <button
                    type="button"
                    className="tf-focus ml-auto rounded-sm px-2 py-1 text-[13px] font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
                    aria-expanded={openId === row.id}
                    aria-controls={`why-${row.id}`}
                    onClick={() => toggle(row.id)}
                  >
                    Why<span className="tf-sr-only"> this happened to the comment from {row.author}</span>
                  </button>
                </div>
                <p>{row.text}</p>
                {row.reply ? (
                  <p className="border-l-2 border-line-strong pl-3 text-ink-secondary">
                    <span className="tf-sr-only">Reply sent: </span>
                    {row.reply}
                  </p>
                ) : null}
                <dl
                  id={`why-${row.id}`}
                  hidden={openId !== row.id}
                  className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md bg-accent-soft px-3 py-2 text-[13px]"
                >
                  <dt className="text-muted">Read as</dt>
                  <dd>{row.label}</dd>
                  <dt className="text-muted">Decided by</dt>
                  <dd>{TIER[row.tier]}</dd>
                  <dt className="text-muted">Confidence</dt>
                  <dd className="font-mono">{row.confidence.toFixed(2)}</dd>
                </dl>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
