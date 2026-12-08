import { CircleMinus, EyeOff, Hand, LoaderCircle, MessageCircleReply, TriangleAlert } from "lucide-react";

export type Outcome = "replied" | "hidden" | "hold" | "none" | "progress" | "failed";

// One colour, one icon and one label per outcome, everywhere (DESIGN.md). Never colour alone.
const OUTCOMES = {
  replied: { label: "Replied", Icon: MessageCircleReply },
  hidden: { label: "Hidden", Icon: EyeOff },
  hold: { label: "Needs you", Icon: Hand },
  none: { label: "No action", Icon: CircleMinus },
  progress: { label: "In progress", Icon: LoaderCircle },
  failed: { label: "Failed", Icon: TriangleAlert },
} as const;

export function OutcomePill({ outcome, detail }: { outcome: Outcome; detail?: string }) {
  const { label, Icon } = OUTCOMES[outcome];

  return (
    <span className="tf-pill" data-outcome={outcome}>
      <Icon size={13} aria-hidden="true" />
      {label}
      {detail ? <span className="tf-sr-only">, {detail}</span> : null}
    </span>
  );
}
