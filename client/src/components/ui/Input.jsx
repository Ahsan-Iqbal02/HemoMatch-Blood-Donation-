import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import FormField from './FormField';
import { controlClasses, describedBy } from './formStyles';

/**
 * Text input with label, optional left icon, hint and error.
 *   <Input label="Email" name="email" type="email" icon={Mail} value={...} onChange={...} error={errors.email} />
 * Password inputs automatically get a show/hide button.
 */
export default function Input({ id, name, label, hint, error, icon: Icon, type = 'text', className = '', ...rest }) {
  const inputId = id || name;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';

  return (
    <FormField id={inputId} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
        )}
        <input
          id={inputId}
          name={name}
          type={isPassword && showPassword ? 'text' : type}
          className={controlClasses(error, `${Icon ? 'pl-10' : 'pl-3'} ${isPassword ? 'pr-11' : 'pr-3'}`)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, error, hint)}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-500 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-brand-600"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
    </FormField>
  );
}
