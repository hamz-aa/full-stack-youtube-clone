import { useId } from "react";

// Labelled input / textarea with an inline error and optional hint.
export default function Field({
  label,
  error,
  hint,
  multiline = false,
  ...rest
}) {
  const id = useId();
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`]
    .filter(Boolean)
    .join(" ");
  const Tag = multiline ? "textarea" : "input";
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <Tag
        id={id}
        className="input"
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy || undefined}
        {...rest}
      />
      {hint && !error && (
        <span id={`${id}-hint`} className="field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-err`} className="field__error">
          {error}
        </span>
      )}
    </div>
  );
}
