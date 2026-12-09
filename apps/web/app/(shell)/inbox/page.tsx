import type { Metadata } from "next";
import { InboxList } from "../../../src/features/inbox";

export const metadata: Metadata = { title: "Inbox" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.02em]">Inbox</h1>
        <p className="text-ink-secondary">Every comment and what happened to it.</p>
      </div>
      <InboxList />
    </div>
  );
}
