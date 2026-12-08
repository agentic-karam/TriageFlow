import type { HTMLAttributes } from "react";

type Props = HTMLAttributes<HTMLElement> & { variant?: "solid" | "glass"; as?: "section" | "article" | "div" };

/** Solid by default. Glass is for overlays and hero panels that sit over the light field (brand-theme.md §8). */
export function Card({ variant = "solid", as: Tag = "div", className, ...rest }: Props) {
  return <Tag data-variant={variant} className={["tf-card", className].filter(Boolean).join(" ")} {...rest} />;
}
