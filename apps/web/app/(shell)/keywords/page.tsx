import type { Metadata } from "next";
import { KeywordRules } from "../../../src/features/keywords";

export const metadata: Metadata = { title: "Keyword replies" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.02em]">Keyword replies</h1>
        <p className="text-ink-secondary">
          When a comment contains your keyword, your message is sent at once. No AI is involved.
        </p>
      </div>
      <KeywordRules />
    </div>
  );
}
