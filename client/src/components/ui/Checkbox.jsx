/**
 * A checkbox as a clickable card row (turns rose when ticked).
 *   <Checkbox id="d1" label="Ali" description="about 1 km away" checked={on} onChange={setOn} />
 * onChange receives true/false. `label` can be text or JSX.
 */
export default function Checkbox({ id, label, description, checked, onChange, disabled = false }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-brand-200 has-checked:border-brand-400 has-checked:bg-brand-50/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0 accent-brand-600"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-gray-900">{label}</span>
        {description && <span className="block text-sm text-gray-500">{description}</span>}
      </span>
    </label>
  );
}
