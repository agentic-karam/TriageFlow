import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

/** A real `<button>`. `type` defaults to "button" so it never submits a form by accident. */
export function Button({ variant = "secondary", size = "md", type = "button", className, ...rest }: Props) {
  return (
    <button
      type={type}
      data-variant={variant}
      data-size={size}
      className={["tf-button", className].filter(Boolean).join(" ")}
      {...rest}
    />
  );
}
