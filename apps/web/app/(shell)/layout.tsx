import type { ReactNode } from "react";
import { AppShell } from "../../src/features/shell";
import { QueryProvider } from "../../src/platform/query/query-provider/query-provider";

export default function ShellLayout({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AppShell>{children}</AppShell>
    </QueryProvider>
  );
}
