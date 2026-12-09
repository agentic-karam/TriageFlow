"use client";

import { type KeyboardEvent, useRef } from "react";

export type TabItem<T extends string> = { id: T; label: string; count?: number };

type Props<T extends string> = {
  label: string;
  tabs: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  panelId: string;
};

/** The WAI-ARIA tabs pattern: one tab stop, arrow keys move and select, Home and End jump. */
export function SegmentedTabs<T extends string>({ label, tabs, value, onChange, panelId }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];

    if (next === undefined) return;

    event.preventDefault();
    onChange((tabs[next] as TabItem<T>).id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="tf-tabs">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="button"
          role="tab"
          id={`${panelId}-tab-${tab.id}`}
          aria-selected={tab.id === value}
          aria-controls={panelId}
          tabIndex={tab.id === value ? 0 : -1}
          className="tf-tab"
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          {tab.count === undefined ? tab.label : `${tab.label} `}
          {tab.count === undefined ? null : <span className="tf-tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
