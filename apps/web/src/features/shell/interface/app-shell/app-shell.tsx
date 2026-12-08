"use client";

import { Hand, Inbox, KeyRound, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type PointerEvent, type ReactNode, useRef } from "react";
import { useHolds } from "../../../holds";
import { ThemeToggle } from "../../../theme";

const NAV = [
  { href: "/overview", label: "Overview", Icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", Icon: Inbox },
  { href: "/needs-you", label: "Needs you", Icon: Hand },
  { href: "/keywords", label: "Keyword replies", Icon: KeyRound },
] as const;

/** The two-tone shell: the darkest surface for navigation, a lighter main area carrying the light field. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const holds = useHolds();
  const field = useRef<HTMLDivElement>(null);

  // The cursor light: decoration only, so it writes two CSS variables and never touches React state.
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();

    field.current?.style.setProperty("--pointer-x", `${event.clientX - bounds.left}px`);
    field.current?.style.setProperty("--pointer-y", `${event.clientY - bounds.top}px`);
  };

  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-[248px_1fr]">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <header className="flex flex-col gap-4 border-b border-line bg-sidebar p-3 md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-2 px-2 pt-1">
          <span className="text-[15px] font-semibold tracking-[-0.01em]">TriageFlow</span>
          <ThemeToggle />
        </div>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-0.5 md:grid">
            {NAV.map(({ href, label, Icon }) => {
              const current = pathname === href;
              const waiting = href === "/needs-you" ? (holds.data?.length ?? 0) : 0;

              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    className={`tf-focus flex min-h-9 items-center gap-2 rounded-sm px-2 text-[13px] font-medium ${current ? "bg-raised text-ink shadow-[0_0_0_1px_var(--line-strong)]" : "text-ink-secondary hover:bg-accent-soft hover:text-ink"}`}
                  >
                    <Icon size={15} aria-hidden="true" />
                    {label}
                    {waiting ? (
                      <span className="ml-auto rounded-full bg-accent-soft px-1.5 font-mono text-[12px] text-hold">
                        {waiting}
                        <span className="tf-sr-only"> waiting</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="rounded-md border border-line-strong px-2 py-1.5 text-[12px] text-ink-secondary md:mt-auto">
          Sample data. No account is connected yet.
        </p>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="shell-main px-4 py-8 outline-none sm:px-8 sm:py-10"
        onPointerMove={onPointerMove}
      >
        <div ref={field} className="light-field" aria-hidden="true" />
        <div className="mx-auto max-w-[1240px]">{children}</div>
      </main>
    </div>
  );
}
