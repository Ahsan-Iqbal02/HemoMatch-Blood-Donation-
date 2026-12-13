import { Check } from 'lucide-react';
import IconTile from './IconTile';
import { FieldError } from './FormField';

const COLUMNS = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' };

/**
 * Big option cards that work like radio buttons: click, Tab to the group, arrow keys to move.
 *   <RadioGroup name="urgency" legend="Urgency" value={urgency} onChange={setUrgency} columns={3}
 *     options={[{ value: 'critical', label: 'Critical', description: 'Needed within hours', icon: Siren }]} />
 * Real (visually hidden) radio inputs do the keyboard work for us.
 */
export default function RadioGroup({ name, legend, hideLegend = false, options, value, onChange, error, columns = 2 }) {
  const errorId = `${name}-error`;

  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 block text-sm font-medium text-gray-800'}>{legend}</legend>

      <div className={`grid gap-3 ${COLUMNS[columns]}`}>
        {options.map((option) => {
          const selected = value === option.value;
          let look = 'border-gray-200 bg-white hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft';
          if (selected) look = 'border-brand-500 bg-brand-50/60 shadow-soft ring-4 ring-brand-500/10';
          else if (error) look = 'border-brand-300 bg-white';

          return (
            <label
              key={option.value}
              className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-all duration-300 ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600 ${look}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.icon && <IconTile icon={option.icon} tone={selected ? 'solid' : 'brand'} />}
              <span className="min-w-0 pr-6">
                <span className="block font-semibold text-gray-900">{option.label}</span>
                {option.description && <span className="mt-0.5 block text-sm text-gray-500">{option.description}</span>}
              </span>
              {/* Always rendered; it pops in with a springy scale when selected. */}
              <span
                aria-hidden="true"
                className={`absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-brand-gradient text-white transition duration-300 ease-spring ${
                  selected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                }`}
              >
                <Check size={14} strokeWidth={3} />
              </span>
            </label>
          );
        })}
      </div>

      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  );
}
