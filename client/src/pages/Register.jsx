import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Droplet, HeartHandshake, Hospital, Lock, Mail, MapPin, Phone, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../api/client';
import LocationPicker from '../components/LocationPicker';
import ContactSharingFields from '../components/donor/ContactSharingFields';
import AuthShell from '../components/layout/AuthShell';
import { Alert, Button, Card, Input, PageHeader, RadioGroup, Select, useToast } from '../components/ui';
import { BLOOD_GROUPS, DASHBOARD_PATH, DONOR_MIN_AGE, DONOR_MAX_AGE, DONOR_MIN_WEIGHT_KG } from '../utils/constants';
import { firstName, inputDate, inputDateYearsAgo } from '../utils/format';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  city: '',
  // donor only
  bloodGroup: '',
  dateOfBirth: '',
  weight: '',
  lastDonationDate: '',
  location: null,
  shareEmail: true,
  sharePhone: true,
};

const ROLE_OPTIONS = [
  { value: 'donor', icon: HeartHandshake, label: 'I want to donate', description: 'Get alerts when someone nearby needs your blood group.' },
  { value: 'requester', icon: Hospital, label: 'I need blood', description: 'Post a request and reach compatible donors fast.' },
];

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = ['donor', 'requester'].includes(searchParams.get('role')) ? searchParams.get('role') : '';
  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({}); // { fieldName: message }
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={DASHBOARD_PATH[user.role]} replace />;

  const isDonor = role === 'donor';

  function chooseRole(value) {
    setRole(value);
    setError('');
    setFieldErrors({});
  }

  // Updates one field and clears its error (and the summary error above the button).
  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined, ...(name.startsWith('share') && { share: undefined }) }));
    setError('');
  }

  const handleChange = (e) => setField(e.target.name, e.target.value);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (isDonor && !form.location) {
      setFieldErrors((prev) => ({ ...prev, location: 'Please pin your location on the map.' }));
      setError('Please pin your location on the map.');
      return;
    }
    if (isDonor && !form.shareEmail && !form.sharePhone) {
      setFieldErrors((prev) => ({ ...prev, share: 'Please share at least one contact method.' }));
      setError('Please share at least one contact method.');
      return;
    }

    // Requesters only send the common fields.
    const payload = isDonor
      ? { ...form, role, weight: Number(form.weight) }
      : { role, name: form.name, email: form.email, phone: form.phone, password: form.password, city: form.city };

    setSubmitting(true);
    try {
      const newUser = await register(payload);
      toast.success(`Welcome to HemoMatch, ${firstName(newUser.name)}!`);
      navigate(DASHBOARD_PATH[newUser.role], { replace: true });
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const shareError = fieldErrors.share || fieldErrors.sharePhone || fieldErrors.shareEmail;

  return (
    <AuthShell>
      <div className="space-y-6">
        <PageHeader eyebrow="Join HemoMatch" title="Create your account" subtitle="First, tell us why you're joining." />

        {/* Step 1: choose role */}
        <RadioGroup name="role" legend="Account type" hideLegend options={ROLE_OPTIONS} value={role} onChange={chooseRole} />

        {/* Step 2: the form */}
        {role && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card title="Your details" icon={User}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full name" name="name" icon={User} value={form.name} onChange={handleChange}
                  required autoComplete="name" error={fieldErrors.name} />
                <Input label="Email" name="email" type="email" icon={Mail} value={form.email} onChange={handleChange}
                  required autoComplete="email" error={fieldErrors.email} />
                <Input label="Phone number" name="phone" type="tel" icon={Phone} value={form.phone} onChange={handleChange}
                  required placeholder="03001234567" autoComplete="tel" hint="For example 03001234567"
                  error={fieldErrors.phone} />
                <Input label="Password" name="password" type="password" icon={Lock} value={form.password}
                  onChange={handleChange} required minLength={8} autoComplete="new-password"
                  hint="At least 8 characters" error={fieldErrors.password} />
                <Input className="sm:col-span-2" label="City / area" name="city" icon={Building2} value={form.city}
                  onChange={handleChange} required placeholder="e.g. Johar Town, Lahore" error={fieldErrors.city} />
              </div>
            </Card>

            {isDonor && (
              <>
                <Card title="Donor details" subtitle="Used to check that you can donate safely." icon={Droplet}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select label="Blood group" name="bloodGroup" options={BLOOD_GROUPS} placeholder="Select your blood group"
                      value={form.bloodGroup} onChange={handleChange} required error={fieldErrors.bloodGroup} />
                    <Input label="Date of birth" name="dateOfBirth" type="date" value={form.dateOfBirth}
                      onChange={handleChange} required min={inputDateYearsAgo(DONOR_MAX_AGE + 1)} max={inputDateYearsAgo(DONOR_MIN_AGE)}
                      hint={`Donors must be ${DONOR_MIN_AGE}–${DONOR_MAX_AGE} years old`} error={fieldErrors.dateOfBirth} />
                    <Input label="Weight (kg)" name="weight" type="number" inputMode="decimal" value={form.weight}
                      onChange={handleChange} required min={DONOR_MIN_WEIGHT_KG} max={300} step="0.1"
                      hint={`At least ${DONOR_MIN_WEIGHT_KG} kg`} error={fieldErrors.weight} />
                    <Input label="Last donation date (optional)" name="lastDonationDate" type="date"
                      value={form.lastDonationDate} onChange={handleChange} max={inputDate()}
                      hint="Leave empty if you have never donated" error={fieldErrors.lastDonationDate} />
                  </div>
                </Card>

                <Card title="Your location" subtitle="Used to find requests near you. Requesters only see an approximate distance." icon={MapPin}>
                  <LocationPicker value={form.location} onChange={(location) => setField('location', location)}
                    error={fieldErrors.location} />
                </Card>

                <Card title="Contact sharing" subtitle="Shared with a requester only after you accept their request." icon={ShieldCheck}>
                  <ContactSharingFields shareEmail={form.shareEmail} sharePhone={form.sharePhone} email={form.email}
                    phone={form.phone} onChange={setField} error={shareError} />
                </Card>
              </>
            )}

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" size="lg" fullWidth loading={submitting} iconRight={ArrowRight}>
              {submitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-gray-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link>
        </p>
      </div>
    </AuthShell>
  );
}
