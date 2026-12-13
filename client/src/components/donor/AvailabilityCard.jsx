import { useState } from 'react';
import { Activity } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { Alert, Card, StatusBadge, Toggle, useToast } from '../ui';
import { donorStatus } from '../../utils/donor';
import { formatDate, pluralize } from '../../utils/format';

// The availability switch and the 6-month lock (spec: "Availability toggle and the 6-month rule").
// onUpdated receives the server's { profile, eligibility } after a change.
export default function AvailabilityCard({ profile, eligibility, onUpdated }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const locked = !eligibility.eligibleByDate; // inside the waiting period after a donation
  // Rule 4: switching OFF is always allowed, so only disable the switch when it's already off.
  const disabled = locked && !profile.isAvailable;

  async function handleChange(isAvailable) {
    if (saving) return; // ignore double clicks while the request is running
    setSaving(true);
    try {
      const res = await api.patch('/donor/availability', { isAvailable });
      onUpdated(res.data);
      toast.success(isAvailable ? "You're available. We'll alert you about matching requests." : "You're now marked as not available.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  let description = 'Turn this on to receive matching blood requests.';
  if (disabled) description = 'Locked until your waiting period ends.';
  else if (profile.isAvailable) description = "You'll receive matching blood requests.";

  return (
    <Card title="Availability" icon={Activity} action={<StatusBadge status={donorStatus(profile, eligibility)} />}>
      <Toggle
        id="isAvailable"
        label="Available to donate"
        description={description}
        checked={profile.isAvailable}
        onChange={handleChange}
        disabled={disabled}
      />
      {locked && (
        <Alert variant="warning" title="Waiting period" className="mt-4">
          You can donate again on {formatDate(profile.nextEligibleDate)} ({pluralize(eligibility.daysLeft, 'day')} left).
        </Alert>
      )}
    </Card>
  );
}
