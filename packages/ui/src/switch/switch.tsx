"use client";

type Props = { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean };

/** A switch is a button with `role="switch"`: Space and Enter toggle it, and the label is its name. */
export function Switch({ label, checked, onChange, disabled = false }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="tf-switch"
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
