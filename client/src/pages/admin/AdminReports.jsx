import { CircleCheck, Flag } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { Alert, Button, Card, EmptyState, PageHeader, PageSkeleton, StatusBadge, useToast } from '../../components/ui';
import { ROLE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';

// What a report is about, in words.
function describeTarget(report) {
  if (report.targetType === 'user') {
    return report.targetUser ? `${ROLE_LABELS[report.targetUser.role]} ${report.targetUser.name} (${report.targetUser.email})` : 'a deleted user';
  }
  return report.targetRequest
    ? `Request for ${report.targetRequest.patientName} at ${report.targetRequest.hospitalName} (${report.targetRequest.status})`
    : 'a deleted request';
}

// Reports sent by donors and requesters about a user or a request.
export default function AdminReports() {
  const toast = useToast();
  const { data, setData, loading, error } = useFetch('/admin/reports');

  async function resolve(report) {
    try {
      const res = await api.patch(`/admin/reports/${report._id}/resolve`);
      setData((prev) => ({ reports: prev.reports.map((r) => (r._id === report._id ? { ...r, ...res.data.report } : r)) }));
      toast.success('Report marked as resolved.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (loading) return <PageSkeleton />;
  if (error) return <Alert variant="error">{error}</Alert>;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admin" title="Reports" subtitle="Check each report; suspend users or remove requests from their pages if needed." />
      {data.reports.length === 0 ? (
        <Card><EmptyState icon={Flag} title="No reports" text="Nobody has reported anything yet." /></Card>
      ) : (
        <ul className="space-y-3">
          {data.reports.map((r) => (
            <li key={r._id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-gray-900">{describeTarget(r)}</h2>
                    <p className="text-sm text-gray-500">
                      Reported {formatDateTime(r.createdAt)} by {r.reporter ? `${r.reporter.name} (${ROLE_LABELS[r.reporter.role]})` : 'a deleted user'}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-3 whitespace-pre-line rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{r.reason}</p>
                {r.status === 'open' && (
                  <div className="mt-3 flex justify-end">
                    <Button size="sm" icon={CircleCheck} onClick={() => resolve(r)}>Mark resolved</Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
