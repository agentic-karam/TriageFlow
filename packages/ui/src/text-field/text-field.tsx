import { type InputHTMLAttributes, useId } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & { label: string; hint?: string; error?: string };

/** A visible label, and the hint and error tied to the input so a screen reader reads them with it. */
export function TextField({ label, hint, error, ...rest }: Props) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");

  return (
    <div className="tf-field">
      <label className="tf-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="tf-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...rest}
      />
      {hint ? (
        <span id={`${id}-hint`} className="tf-hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="tf-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
