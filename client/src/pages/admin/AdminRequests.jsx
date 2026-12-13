import { useState } from 'react';
import { ClipboardList, Copy, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { Alert, Badge, BloodGroupBadge, Button, Card, EmptyState, PageHeader, PageSkeleton, StatusBadge, useToast } from '../../components/ui';
import { formatDate, formatDateTime, pluralize } from '../../utils/format';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'expired', label: 'Expired' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'removed', label: 'Removed' },
];

// Review requests: they go live without approval (blood is urgent), so the admin checks them
// afterwards and removes fake or duplicate ones.
export default function AdminRequests() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const { data, setData, loading, error } = useFetch(`/admin/requests${status ? `?status=${status}` : ''}`);

  async function remove(request) {
    if (!window.confirm(`Remove the request for ${request.patientName}? Donors will no longer see it.`)) return;
    try {
      const res = await api.patch(`/admin/requests/${request._id}/remove`);
      setData((prev) => ({ requests: prev.requests.map((r) => (r._id === request._id ? { ...r, ...res.data.request } : r)) }));
      toast.success('Request removed.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admin" title="Review requests" subtitle="Requests go live straight away. Remove any that are fake or duplicates." />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Button key={f.value} size="sm" variant={status === f.value ? 'primary' : 'secondary'} aria-pressed={status === f.value}
            onClick={() => setStatus(f.value)}>
            {f.label}
          </Button>
        ))}
      </div>

      {loading && <PageSkeleton />}
      {error && <Alert variant="error">{error}</Alert>}
      {data && (
        data.requests.length === 0 ? (
          <Card><EmptyState icon={ClipboardList} title="No requests here" /></Card>
        ) : (
          <ul className="space-y-3">
            {data.requests.map((r) => (
              <li key={r._id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <BloodGroupBadge group={r.bloodGroup} />
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-gray-900">{r.patientName} · {pluralize(r.units, 'unit')}</h2>
                        <p className="text-sm text-gray-600">{r.hospitalName} · needed by {formatDate(r.neededBy)}</p>
                        <p className="text-sm text-gray-500">
                          Posted {formatDateTime(r.createdAt)} by {r.requester ? `${r.requester.name} (${r.requester.email})` : 'a deleted user'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.possibleDuplicate && <Badge color="amber" icon={Copy}>Possible duplicate</Badge>}
                      <StatusBadge status={r.urgency} />
                      <StatusBadge status={r.status} />
                    </div>
                  </div>
                  {r.notes && <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">{r.notes}</p>}
                  {['open', 'expired'].includes(r.status) && (
                    <div className="mt-3 flex justify-end">
                      <Button variant="danger" size="sm" icon={Trash2} onClick={() => remove(r)}>Remove</Button>
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
