// Label + control + hint/error text. Used inside Input, Select and Textarea.
export default function FormField({ id, label, hint, error, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-800">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : (
        hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-500">{hint}</p>
      )}
    </div>
  );
}

// Red error text under a field. Give it an id and point the control's
// aria-describedby at that id so screen readers read the error too.
export function FieldError({ id, children }) {
  return <p id={id} className="mt-1.5 text-sm font-medium text-brand-700">{children}</p>;
}
