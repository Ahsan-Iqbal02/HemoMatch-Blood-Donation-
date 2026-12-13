import { useEffect, useState } from 'react';
import { Save, SlidersHorizontal } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { Alert, Button, Card, Input, PageHeader, PageSkeleton, useToast } from '../../components/ui';

// The three numbers that drive the app's rules.
export default function AdminSettings() {
  const toast = useToast();
  const { data, loading, error } = useFetch('/settings');
  const [form, setForm] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Fill the form once the current settings arrive.
  useEffect(() => {
    if (data) setForm({ donationGapDays: data.donationGapDays, requestExpiryHours: data.requestExpiryHours, matchRadiusKm: data.matchRadiusKm });
  }, [data]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        donationGapDays: Number(form.donationGapDays),
        requestExpiryHours: Number(form.requestExpiryHours),
        matchRadiusKm: Number(form.matchRadiusKm),
      });
      setFieldErrors({});
      toast.success('Settings saved. They apply from now on.');
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) return error ? <Alert variant="error">{error}</Alert> : <PageSkeleton />;
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow="Admin" title="Settings" subtitle="These rules apply to everyone." />
      <Card title="Rules" icon={SlidersHorizontal}>
        <form onSubmit={save} className="space-y-4">
          <Input label="Donation gap (days)" name="donationGapDays" type="number" min={1} max={365} required
            value={form.donationGapDays} onChange={set('donationGapDays')} error={fieldErrors.donationGapDays}
            hint="How long a donor waits after donating. Default 180 (6 months). Applies to new donations." />
          <Input label="Request expiry (hours)" name="requestExpiryHours" type="number" min={1} max={720} required
            value={form.requestExpiryHours} onChange={set('requestExpiryHours')} error={fieldErrors.requestExpiryHours}
            hint="How long a request stays open unless renewed. Default 48. Applies to new and renewed requests." />
          <Input label="Matching radius (km)" name="matchRadiusKm" type="number" min={1} max={100} step="0.5" required
            value={form.matchRadiusKm} onChange={set('matchRadiusKm')} error={fieldErrors.matchRadiusKm}
            hint="How far from the hospital donors are searched. Default 10." />
          <div className="flex justify-end">
            <Button type="submit" icon={Save} loading={saving}>Save settings</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
