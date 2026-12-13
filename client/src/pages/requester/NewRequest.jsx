import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Clock, Hospital, NotebookPen, Send, Siren, UserRound } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import LocationPicker from '../../components/LocationPicker';
import { Alert, Button, Card, Input, PageHeader, RadioGroup, Select, Textarea, useToast } from '../../components/ui';
import { BLOOD_GROUPS, MAX_NEEDED_BY_DAYS, MAX_NOTES_LENGTH, MAX_UNITS } from '../../utils/constants';
import { inputDate, pluralize } from '../../utils/format';

const URGENCY_OPTIONS = [
  { value: 'critical', label: 'Critical', description: 'Needed within hours', icon: Siren },
  { value: 'urgent', label: 'Urgent', description: 'Needed within a day', icon: Clock },
  { value: 'normal', label: 'Normal', description: 'Needed in the coming days', icon: CalendarDays },
];

// What to tell the requester after posting, depending on how many donors were alerted.
function liveMessage(matchedCount) {
  if (matchedCount === null || matchedCount === undefined) return 'Your request is live.';
  if (matchedCount === 0) {
    return 'Your request is live. No compatible donor is available nearby right now; renew it later to search again.';
  }
  return `Your request is live. ${pluralize(matchedCount, 'compatible donor')} nearby ${matchedCount === 1 ? 'was' : 'were'} alerted.`;
}

const EMPTY_FORM = {
  patientName: '',
  bloodGroup: '',
  units: '1',
  urgency: '',
  neededBy: '',
  hospitalName: '',
  hospitalLocation: null,
  notes: '',
};

export default function NewRequest() {
  const toast = useToast();
  const navigate = useNavigate();
  const { data: settings } = useFetch('/settings'); // only used for the "expires after X hours" text

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Updates one field and clears its error (and the summary error above the button).
  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setError('');
  }

  const handleChange = (e) => setField(e.target.name, e.target.value);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Checks the browser can't do for us (the other fields use `required`).
    const missing = {};
    if (!form.urgency) missing.urgency = 'Please choose how urgent the request is.';
    if (!form.hospitalLocation) missing.hospitalLocation = 'Please pin the hospital on the map.';
    if (Object.keys(missing).length) {
      setFieldErrors((prev) => ({ ...prev, ...missing }));
      setError(Object.values(missing)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/requests', { ...form, units: Number(form.units) });
      toast.success(liveMessage(res.data.matchedCount));
      // Go straight to the new request's page: the map and the donors it matched.
      navigate(`/requester/requests/${res.data.request._id}`);
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader eyebrow="New request" title="Post a blood request" subtitle="Compatible, eligible donors near the hospital will be alerted." />

      <Alert variant="info">
        Your request goes live straight away
        {settings ? ` and stays open for ${settings.requestExpiryHours} hours` : ''}. You can renew it from your
        dashboard if you still need blood.
      </Alert>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Patient" icon={UserRound}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input className="sm:col-span-2" label="Patient's name" name="patientName" value={form.patientName}
              onChange={handleChange} required maxLength={80} error={fieldErrors.patientName} />
            <Select label="Blood group needed" name="bloodGroup" options={BLOOD_GROUPS} placeholder="Select a blood group"
              value={form.bloodGroup} onChange={handleChange} required error={fieldErrors.bloodGroup} />
            <Input label="Units (bags) needed" name="units" type="number" inputMode="numeric" value={form.units}
              onChange={handleChange} required min={1} max={MAX_UNITS} step={1}
              hint={`1 to ${MAX_UNITS}`} error={fieldErrors.units} />
          </div>
        </Card>

        <Card title="How urgent is it?" icon={Siren}>
          <div className="space-y-4">
            <RadioGroup name="urgency" legend="Urgency" hideLegend columns={3} options={URGENCY_OPTIONS}
              value={form.urgency} onChange={(value) => setField('urgency', value)} error={fieldErrors.urgency} />
            <Input label="Needed by" name="neededBy" type="date" value={form.neededBy} onChange={handleChange}
              required min={inputDate()} max={inputDate(MAX_NEEDED_BY_DAYS)} error={fieldErrors.neededBy} />
          </div>
        </Card>

        <Card title="Hospital" icon={Hospital}>
          <div className="space-y-4">
            <Input label="Hospital name" name="hospitalName" icon={Hospital} value={form.hospitalName}
              onChange={handleChange} required maxLength={120} placeholder="e.g. Jinnah Hospital, Lahore"
              error={fieldErrors.hospitalName} />
            <LocationPicker
              id="hospitalLocation"
              pin="hospital"
              value={form.hospitalLocation}
              onChange={(location) => setField('hospitalLocation', location)}
              error={fieldErrors.hospitalLocation}
              instructions="Click on the map to pin the hospital, or move the map and press “Pin map centre”. Donors near this pin are alerted."
            />
          </div>
        </Card>

        <Card title="Notes for donors" subtitle="Optional" icon={NotebookPen}>
          <Textarea label="Notes" name="notes" value={form.notes} onChange={handleChange} maxLength={MAX_NOTES_LENGTH}
            hint={`For example the ward, or who to ask for at the hospital. ${form.notes.length}/${MAX_NOTES_LENGTH} characters.`}
            error={fieldErrors.notes} />
        </Card>

        {error && <Alert variant="error">{error}</Alert>}

        <Button type="submit" size="lg" icon={Send} fullWidth loading={submitting}>
          {submitting ? 'Posting…' : 'Post request'}
        </Button>
      </form>
    </div>
  );
}
