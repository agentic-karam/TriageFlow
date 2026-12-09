import { Button, Card, CellLoader, Metric, OutcomePill, TextField } from "@triageflow/ui";
import type { Metadata } from "next";
import { ThemeToggle } from "../../../src/features/theme/index";
import { GalleryControls } from "./gallery-controls";

export const metadata: Metadata = { title: "Design system" };

const OUTCOMES = ["replied", "hidden", "hold", "none", "progress", "failed"] as const;

/** Every component in @triageflow/ui on the real surfaces, for review and for the page-level accessibility check. */
export default function DesignSystemPage() {
  return (
    <main className="shell-main min-h-dvh px-4 py-10 sm:px-8">
      <div className="light-field" aria-hidden="true" />
      <div className="mx-auto grid max-w-[1040px] gap-8">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.02em]">Design system</h1>
            <p className="text-ink-secondary">Graphite Stealth. Every component, on the surfaces it lives on.</p>
          </div>
          <ThemeToggle />
        </header>

        <section aria-labelledby="g-metrics" className="grid gap-3">
          <h2 id="g-metrics" className="text-xl font-semibold tracking-[-0.01em]">
            Metrics
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Metric label="Handled today" value="1,284" hint="97% without you" />
            <Metric label="Replies sent" value="412" hint="38 by keyword, instantly" />
            <Metric label="Cost per 1,000" value="$0.42" hint="71% resolved with no LLM call" />
          </div>
        </section>

        <section aria-labelledby="g-buttons" className="grid gap-3">
          <h2 id="g-buttons" className="text-xl font-semibold tracking-[-0.01em]">
            Buttons and outcomes
          </h2>
          <Card className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Approve reply</Button>
            <Button>Edit</Button>
            <Button variant="ghost">Dismiss</Button>
            <Button variant="danger">Hide comment</Button>
            <Button size="sm">Small</Button>
            <Button variant="primary" size="lg">
              Connect Instagram
            </Button>
            <Button disabled>Disabled</Button>
          </Card>
          <Card className="flex flex-wrap items-center gap-2">
            {OUTCOMES.map((outcome) => (
              <OutcomePill key={outcome} outcome={outcome} />
            ))}
          </Card>
        </section>

        <section aria-labelledby="g-controls" className="grid gap-3">
          <h2 id="g-controls" className="text-xl font-semibold tracking-[-0.01em]">
            Controls
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="grid gap-4">
              <TextField label="Keyword" hint="A word or short phrase, such as LINK" defaultValue="link" />
              <TextField label="Message" error="Enter the message to send" />
            </Card>
            <Card className="grid content-start gap-4">
              <GalleryControls />
            </Card>
          </div>
        </section>

        <section aria-labelledby="g-glass" className="grid gap-3">
          <h2 id="g-glass" className="text-xl font-semibold tracking-[-0.01em]">
            Glass and loading
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card variant="glass" as="section" aria-label="Glass panel">
              <p className="font-medium">Glass panel</p>
              <p className="text-ink-secondary">For overlays and hero panels that sit over the light field.</p>
            </Card>
            <Card>
              <CellLoader label="Loading comments" cells={36} columns={18} />
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
