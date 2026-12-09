"use client";

import { SegmentedTabs, Switch } from "@triageflow/ui";
import { useState } from "react";

const TABS = [
  { id: "all", label: "All", count: 128 },
  { id: "replied", label: "Replied", count: 74 },
  { id: "hidden", label: "Hidden", count: 31 },
  { id: "hold", label: "Needs you", count: 4 },
] as const;

export function GalleryControls() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [smart, setSmart] = useState(true);

  return (
    <>
      <SegmentedTabs label="Outcome" tabs={TABS} value={tab} onChange={setTab} panelId="gallery-panel" />
      <div
        role="tabpanel"
        id="gallery-panel"
        aria-labelledby={`gallery-panel-tab-${tab}`}
        className="text-ink-secondary"
      >
        Showing: {TABS.find((t) => t.id === tab)?.label}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span id="smart-label">Smart match</span>
        <Switch label="Smart match" checked={smart} onChange={setSmart} />
      </div>
    </>
  );
}
