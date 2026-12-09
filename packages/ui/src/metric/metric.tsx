import { Card } from "../card/card";

/** A headline number. The label is the accessible name of the group; the value is plain text. */
export function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card as="section" aria-label={label} style={{ padding: 20 }}>
      <div className="tf-metric-label">{label}</div>
      <div className="tf-metric-value">{value}</div>
      {hint ? <div className="tf-metric-hint">{hint}</div> : null}
    </Card>
  );
}
