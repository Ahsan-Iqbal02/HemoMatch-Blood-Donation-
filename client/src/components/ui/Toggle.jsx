/**
 * On/off switch. onChange receives the new value (true/false).
 *   <Toggle id="available" label="Available to donate" description="…" checked={on} onChange={setOn} />
 * Set disabled to lock it (e.g. during the 6-month waiting period).
 */
export default function Toggle({ id, label, description, checked, onChange, disabled = false }) {
  const descriptionId = description ? `${id}-description` : undefined;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className={`text-sm font-medium ${disabled ? 'text-gray-500' : 'text-gray-900'}`}>
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="wrap-break-word text-sm text-gray-500">{description}</p>
        )}
      </div>

      {/* The OFF track is gray-500 so the switch stands out from the white card (≥ 3:1 contrast).
          The knob uses a springy curve, so it slightly overshoots and settles. */}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={descriptionId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'bg-brand-gradient shadow-[0_6px_14px_-6px_rgb(225_29_72/0.7)]' : 'bg-gray-500'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-300 ease-spring ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}
