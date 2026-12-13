import { useState } from 'react';
import { Building2, Phone, Save, User, UserRound } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import LocationPicker from '../LocationPicker';
import ContactSharingFields from './ContactSharingFields';
import { Alert, BloodGroupBadge, Button, Card, Input, useToast } from '../ui';
import { DONOR_MIN_WEIGHT_KG } from '../../utils/constants';
import { ageFromDob, pointToLatLng } from '../../utils/donor';
import { formatDate } from '../../utils/format';

// Edit form for the donor's details. onSaved receives the server's { user, profile, eligibility }.
export default function ProfileForm({ user, profile, onSaved, className = '' }) {
  const toast = useToast();
  const [form, setForm] = useState(() => ({
    name: user.name,
    phone: user.phone,
    city: user.city,
    weight: String(profile.weight),
    location: pointToLatLng(profile.location),
    shareEmail: profile.shareEmail,
    sharePhone: profile.sharePhone,
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Updates one field and clears its error (and the summary error above the button).
  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined, ...(name.startsWith('share') && { share: undefined }) }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.shareEmail && !form.sharePhone) {
      setFieldErrors((prev) => ({ ...prev, share: 'Please share at least one contact method.' }));
      setError('Please share at least one contact method.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/donor/profile', { ...form, weight: Number(form.weight) });
      onSaved(res.data);
      toast.success('Your profile has been saved.');
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const handleChange = (e) => setField(e.target.name, e.target.value);
  const shareError = fieldErrors.share || fieldErrors.sharePhone || fieldErrors.shareEmail;

  return (
    <Card title="Profile details" icon={UserRound} className={className}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Fixed details */}
        <div>
          <dl className="grid gap-4 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-gray-500">Email</dt>
              <dd className="mt-0.5 wrap-break-word font-medium text-gray-900">{user.email}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Blood group</dt>
              <dd className="mt-1"><BloodGroupBadge group={profile.bloodGroup} size="sm" /></dd>
            </div>
            <div>
              <dt className="text-gray-500">Date of birth</dt>
              <dd className="mt-0.5 font-medium text-gray-900">
                {formatDate(profile.dateOfBirth)} (age {ageFromDob(profile.dateOfBirth)})
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-gray-500">To change these, please contact the HemoMatch admin.</p>
        </div>

        {/* Editable details */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" name="name" icon={User} value={form.name} onChange={handleChange}
            required autoComplete="name" error={fieldErrors.name} />
          <Input label="Phone number" name="phone" type="tel" icon={Phone} value={form.phone} onChange={handleChange}
            required autoComplete="tel" hint="For example 03001234567" error={fieldErrors.phone} />
          <Input label="City / area" name="city" icon={Building2} value={form.city} onChange={handleChange}
            required error={fieldErrors.city} />
          <Input label="Weight (kg)" name="weight" type="number" inputMode="decimal" value={form.weight}
            onChange={handleChange} required min={DONOR_MIN_WEIGHT_KG} max={300} step="0.1"
            hint={`At least ${DONOR_MIN_WEIGHT_KG} kg`} error={fieldErrors.weight} />
        </div>

        <section aria-labelledby="profile-location-title">
          <h3 id="profile-location-title" className="mb-1 font-semibold text-gray-900">Your location</h3>
          <LocationPicker value={form.location} onChange={(location) => setField('location', location)}
            error={fieldErrors.location} />
        </section>

        <section aria-labelledby="profile-sharing-title">
          <h3 id="profile-sharing-title" className="font-semibold text-gray-900">Contact sharing</h3>
          <p className="mb-4 text-sm text-gray-500">Shared with a requester only after you accept their request.</p>
          <ContactSharingFields shareEmail={form.shareEmail} sharePhone={form.sharePhone} email={user.email}
            phone={form.phone} onChange={setField} error={shareError} />
        </section>

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex justify-end">
          <Button type="submit" icon={Save} loading={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </form>
    </Card>
  );
}
