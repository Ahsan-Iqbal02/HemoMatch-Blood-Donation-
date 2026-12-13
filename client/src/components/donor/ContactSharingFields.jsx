import { FieldError, Toggle } from '../ui';

// The "share my email / phone" switches, used on Register and on the donor profile.
// onChange(fieldName, newValue) is called with 'shareEmail' or 'sharePhone'.
export default function ContactSharingFields({ shareEmail, sharePhone, email, phone, onChange, error }) {
  return (
    <fieldset className="space-y-4" aria-describedby={error ? 'share-error' : undefined}>
      <legend className="sr-only">Contact details to share</legend>
      <Toggle
        id="shareEmail"
        label="Share my email"
        description={email || 'Your email address'}
        checked={shareEmail}
        onChange={(value) => onChange('shareEmail', value)}
      />
      <Toggle
        id="sharePhone"
        label="Share my phone number"
        description={phone || 'Your phone number'}
        checked={sharePhone}
        onChange={(value) => onChange('sharePhone', value)}
      />
      {error && <FieldError id="share-error">{error}</FieldError>}
    </fieldset>
  );
}
