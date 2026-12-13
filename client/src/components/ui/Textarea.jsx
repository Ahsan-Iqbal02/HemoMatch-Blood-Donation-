import FormField from './FormField';
import { controlClasses, describedBy } from './formStyles';

// Multi-line text field, e.g. notes on a blood request.
export default function Textarea({ id, name, label, hint, error, rows = 4, className = '', ...rest }) {
  const textareaId = id || name;

  return (
    <FormField id={textareaId} label={label} hint={hint} error={error} className={className}>
      <textarea
        id={textareaId}
        name={name}
        rows={rows}
        className={controlClasses(error, 'px-3')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(textareaId, error, hint)}
        {...rest}
      />
    </FormField>
  );
}
