import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { Alert, Button, Checkbox, Input, Modal, useToast } from '../ui';
import { formatApproxKm, inputDate, pluralize } from '../../utils/format';

/**
 * "Mark as fulfilled": the requester ticks which accepted donors actually donated.
 * Each ticked donor gets a donation record and their availability pauses (rule 1).
 * onFulfilled receives the updated request.
 */
export default function FulfillDialog({ open, onClose, request, acceptedDonors, onFulfilled }) {
  const toast = useToast();
  const [chosen, setChosen] = useState(() => new Set(acceptedDonors.map((d) => d.donorId))); // all ticked to start
  const [date, setDate] = useState(inputDate());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function toggle(donorId, on) {
    setChosen((prev) => {
      const next = new Set(prev);
      if (on) next.add(donorId);
      else next.delete(donorId);
      return next;
    });
  }

  async function confirm() {
    setError('');
    setSaving(true);
    try {
      const res = await api.post(`/requests/${request._id}/fulfill`, { donorIds: [...chosen], date });
      const n = res.data.confirmedCount;
      toast.success(n ? `Marked as fulfilled. ${pluralize(n, 'donation')} recorded. Thank you!` : 'Marked as fulfilled.');
      onFulfilled(res.data.request);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mark as fulfilled"
      description="Do you have the blood you need? This closes the request for everyone."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={CircleCheck} loading={saving} onClick={confirm}>Confirm</Button>
        </>
      }
    >
      <div className="space-y-4">
        {acceptedDonors.length > 0 ? (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium text-gray-800">Who donated?</legend>
            {acceptedDonors.map((donor) => (
              <Checkbox
                key={donor.donorId}
                id={`donated-${donor.donorId}`}
                label={`${donor.firstName} (${donor.bloodGroup})`}
                description={formatApproxKm(donor.approxKm)}
                checked={chosen.has(donor.donorId)}
                onChange={(on) => toggle(donor.donorId, on)}
              />
            ))}
            <p className="pt-1 text-xs text-gray-500">
              Each donor you tick gets a donation record, and their availability pauses until it's safe to give again.
              If the blood came from somewhere else, untick everyone.
            </p>
          </fieldset>
        ) : (
          <p className="text-sm text-gray-600">No donor has accepted this request, so no donation will be recorded.</p>
        )}

        {acceptedDonors.length > 0 && (
          <Input label="Date of donation" name="donationDate" type="date" value={date} max={inputDate()}
            onChange={(e) => setDate(e.target.value)} required />
        )}

        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Modal>
  );
}
