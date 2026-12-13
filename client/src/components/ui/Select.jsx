import { ChevronDown } from 'lucide-react';
import FormField from './FormField';
import { controlClasses, describedBy } from './formStyles';

/**
 * Dropdown with label, hint and error.
 * options can be strings (['A+', 'B+']) or objects ([{ value: 'critical', label: 'Critical' }]).
 *   <Select label="Blood group" name="bloodGroup" options={BLOOD_GROUPS} placeholder="Select…" value={...} onChange={...} />
 */
export default function Select({ id, name, label, hint, error, options, placeholder, className = '', ...rest }) {
  const selectId = id || name;

  return (
    <FormField id={selectId} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          id={selectId}
          name={name}
          className={controlClasses(error, 'appearance-none pl-3 pr-10')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(selectId, error, hint)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => {
            const { value, label: text } = typeof option === 'string' ? { value: option, label: option } : option;
            return <option key={value} value={value}>{text}</option>;
          })}
        </select>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
      </div>
    </FormField>
  );
}
