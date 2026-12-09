import type { CSSProperties } from "react";

/** Cell loading (brand-theme.md §5.3). The cells are decoration; the status text is what assistive technology reads. */
export function CellLoader({ label, cells = 24, columns = 12 }: { label: string; cells?: number; columns?: number }) {
  return (
    <div role="status">
      <span className="tf-sr-only">{label}</span>
      <div className="tf-cells" aria-hidden="true" style={{ "--cells-columns": columns } as CSSProperties}>
        {Array.from({ length: cells }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the cells are identical and never reorder
          <i key={i} style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
