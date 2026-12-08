import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "TriageFlow", description: "A comment autopilot for creators." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
