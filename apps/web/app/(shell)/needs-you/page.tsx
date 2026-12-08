import type { Metadata } from "next";
import { HoldQueue } from "../../../src/features/holds";

export const metadata: Metadata = { title: "Needs you" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.02em]">Needs you</h1>
        <p className="text-ink-secondary">The few comments that should not be handled without you.</p>
      </div>
      <HoldQueue />
    </div>
  );
}
