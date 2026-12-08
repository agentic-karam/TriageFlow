"use client";

import { Button, Card, CellLoader, Switch, TextField } from "@triageflow/ui";
import { type FormEvent, useState } from "react";
import {
  useCreateKeywordRule,
  useKeywordRules,
  useToggleKeywordRule,
} from "../../application/use-keyword-rules/use-keyword-rules";

/** Keyword replies: when a comment contains the keyword, your message is sent at once, with no AI call (ADR-0021). */
export function KeywordRules() {
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<{ keywords?: string; message?: string }>({});
  const [smartMatch, setSmartMatch] = useState(false);
  const rules = useKeywordRules();
  const toggle = useToggleKeywordRule(setStatus);
  const create = useCreateKeywordRule(setStatus);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const keywords = String(data.get("keywords") ?? "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    const message = String(data.get("message") ?? "").trim();
    const found = {
      ...(keywords.length === 0 ? { keywords: "Enter at least one keyword" } : {}),
      ...(message === "" ? { message: "Enter the message to send" } : {}),
    };

    setErrors(found);

    if (Object.keys(found).length > 0) {
      // Send focus to the first field with a problem so it is read out with its error.
      form.querySelector<HTMLInputElement>(found.keywords ? '[name="keywords"]' : '[name="message"]')?.focus();

      return;
    }

    create.mutate({ keywords, message, smartMatch });
    form.reset();
    setSmartMatch(false);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section aria-labelledby="rules-heading" className="grid content-start gap-3">
        <h2 id="rules-heading" className="text-xl font-semibold tracking-[-0.01em]">
          Your rules
        </h2>
        <p
          role="status"
          aria-live="polite"
          className={
            status
              ? "rounded-md border border-line-strong bg-raised px-3 py-2 text-[13px] text-ink-secondary"
              : "tf-sr-only"
          }
        >
          {status}
        </p>
        {rules.isPending ? <CellLoader label="Loading keyword rules" cells={36} columns={18} /> : null}
        <ul className="grid gap-2">
          {rules.data?.map((rule) => (
            <li key={rule.id}>
              <Card className="grid gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {rule.keywords.map((keyword) => (
                      <span
                        key={keyword}
                        className="rounded-xs border border-line-strong bg-accent-soft px-2 py-0.5 font-mono text-[13px]"
                      >
                        {keyword}
                      </span>
                    ))}
                    {rule.smartMatch ? <span className="px-1 text-[13px] text-muted">+ similar wording</span> : null}
                  </div>
                  <Switch
                    label={`Rule for ${rule.keywords.join(", ")}`}
                    checked={rule.enabled}
                    disabled={rule.id === "pending"}
                    onChange={(enabled) => toggle.mutate({ id: rule.id, enabled })}
                  />
                </div>
                <p className="text-ink-secondary">{rule.messages[0]}</p>
                <p className="text-[13px] text-muted">
                  Matched {rule.matchCount} · Sent {rule.sentCount} · {rule.enabled ? "On" : "Off"}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <Card as="section" aria-labelledby="new-rule-heading" className="grid content-start gap-4">
        <h2 id="new-rule-heading" className="text-xl font-semibold tracking-[-0.01em]">
          New rule
        </h2>
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <TextField
            name="keywords"
            label="Keywords"
            hint="Separate several with commas, such as: link, guide"
            autoComplete="off"
            {...(errors.keywords ? { error: errors.keywords } : {})}
          />
          <TextField
            name="message"
            label="Message to send"
            hint="Sent exactly as written. It is never rewritten."
            autoComplete="off"
            {...(errors.message ? { error: errors.message } : {})}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px]">
              <span className="font-medium">Also match similar wording</span>
              <span className="block text-muted">Uses AI to recognise the same request in other words.</span>
            </span>
            <Switch label="Also match similar wording" checked={smartMatch} onChange={setSmartMatch} />
          </div>
          <Button type="submit" variant="primary">
            Save rule
          </Button>
        </form>
      </Card>
    </div>
  );
}
