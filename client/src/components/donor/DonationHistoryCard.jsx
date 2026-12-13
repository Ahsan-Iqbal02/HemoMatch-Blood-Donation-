import { useState } from 'react';
import { Award, HeartHandshake, Hospital, Plus, X } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import { Alert, Badge, Button, Card, EmptyState, Input, useToast } from '../ui';
import { formatDate, inputDate } from '../../utils/format';

const EMPTY_FORM = () => ({ date: inputDate(), hospitalName: '' });
const TOGGLE_BUTTON_ID = 'log-donation-button';

// The donor's past donations, plus a small form to log a new one.
// onLogged receives the server's { donation, profile, eligibility }.
export default function DonationHistoryCard({ donations, lastDonationDate, donationGapDays, onLogged }) {
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    setError('');
  }

  function closeForm() {
    setFormOpen(false);
    setForm(EMPTY_FORM());
    setFieldErrors({});
    setError('');
    // The form (and whatever was focused in it) disappears, so put keyboard focus back on the button.
    document.getElementById(TOGGLE_BUTTON_ID)?.focus();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.post('/donor/donations', form);
      onLogged(res.data);
      toast.success('Donation logged. Thank you for saving lives!');
      closeForm();
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      title="Donation history"
      icon={HeartHandshake}
      action={
        // Always rendered (only its label changes), so keyboard focus is never lost.
        <Button
          id={TOGGLE_BUTTON_ID}
          variant="secondary"
          size="sm"
          icon={formOpen ? X : Plus}
          aria-expanded={formOpen}
          aria-controls="log-donation-form"
          onClick={() => (formOpen ? closeForm() : setFormOpen(true))}
        >
          {formOpen ? 'Close form' : 'Log a donation'}
        </Button>
      }
    >
      {formOpen && (
        <form id="log-donation-form" onSubmit={handleSubmit}
          className="mb-5 space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
          {/* autoFocus moves the keyboard into the form as soon as it opens */}
          <Input label="Donation date" name="date" type="date" value={form.date} onChange={handleChange}
            max={inputDate()} required autoFocus error={fieldErrors.date} />
          <Input label="Hospital or blood bank" name="hospitalName" icon={Hospital} value={form.hospitalName}
            onChange={handleChange} required maxLength={120} error={fieldErrors.hospitalName} />
          <p className="text-sm text-gray-600">
            A recent donation pauses your availability for {donationGapDays} days, so you have time to recover.
          </p>
          {error && <Alert variant="error">{error}</Alert>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={closeForm}>Cancel</Button>
            <Button type="submit" loading={saving}>Save donation</Button>
          </div>
        </form>
      )}

      {donations.length === 0 ? (
        <EmptyState
          icon={HeartHandshake}
          title="No donations logged yet"
          text={lastDonationDate
            ? `Your last donation was on ${formatDate(lastDonationDate)}. Log new donations here.`
            : 'When you donate blood, log it here to keep track.'}
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          {donations.map((donation) => (
            <li key={donation._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-900">{donation.hospitalName}</p>
                <p className="text-sm text-gray-500">{formatDate(donation.date)}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                {donation.request && <Badge color="blue">HemoMatch request</Badge>}
                <Button variant="ghost" size="sm" icon={Award} to={`/donor/certificate/${donation._id}`}>Certificate</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
