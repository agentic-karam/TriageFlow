import type { Metadata } from "next";
import { Overview } from "../../../src/features/overview";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.02em]">Overview</h1>
        <p className="text-ink-secondary">What your autopilot has done, and the little that is left for you.</p>
      </div>
      <Overview />
    </div>
  );
}
