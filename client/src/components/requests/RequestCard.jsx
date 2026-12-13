import { ArrowRight, BellRing, CalendarDays, CalendarPlus, Clock, HeartHandshake, Hospital, RefreshCw } from 'lucide-react';
import { BloodGroupBadge, Button, Card, StatusBadge } from '../ui';
import { RENEWABLE_STATUSES } from '../../utils/constants';
import { formatDate, formatDateTime, pluralize, timeUntil } from '../../utils/format';

/**
 * One blood request (requester's view). Shows a Renew button for open or expired requests.
 * - renewing = this card's renewal is running; renewDisabled = another renewal is running
 * - showDetailsLink = show "View donors" (hide it on the request's own page)
 * - headingAs = the patient-name heading level ('h3' in a list, 'h2' when it's a page section)
 */
export default function RequestCard({
  request, expiryHours, onRenew, renewing, renewDisabled, showDetailsLink = true, headingAs: Heading = 'h3',
}) {
  const isOpen = request.status === 'open';
  const canRenew = RENEWABLE_STATUSES.includes(request.status);

  return (
    // An <article> (the list item around it comes from the page)
    <Card as="article" interactive={showDetailsLink}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BloodGroupBadge group={request.bloodGroup} size="lg" />
          <div className="min-w-0">
            <Heading className="truncate text-base font-semibold text-gray-900">{request.patientName}</Heading>
            <p className="text-sm text-gray-500">{pluralize(request.units, 'unit')} needed</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={request.urgency} />
          <StatusBadge status={request.status} />
        </div>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <Detail icon={Hospital} label="Hospital" value={request.hospitalName} />
        <Detail icon={CalendarDays} label="Needed by" value={formatDate(request.neededBy)} />
        {isOpen && <Detail icon={Clock} label="Expires in" value={timeUntil(request.expiresAt)} />}
        {request.status === 'expired' && <Detail icon={Clock} label="Expired" value={formatDateTime(request.expiresAt)} />}
        <Detail icon={BellRing} label="Donors alerted" value={request.notifiedCount ?? 0} />
        {request.acceptedCount !== undefined && (
          <Detail icon={HeartHandshake} label="Donors accepted" value={request.acceptedCount} />
        )}
        <Detail icon={CalendarPlus} label="Posted" value={formatDateTime(request.createdAt)} />
      </dl>

      {request.notes && (
        <p className="mt-4 whitespace-pre-line wrap-break-word rounded-lg bg-gray-50 p-3 text-sm text-gray-600">{request.notes}</p>
      )}

      {(canRenew || showDetailsLink) && (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
          {canRenew && (
            <Button variant={isOpen ? 'ghost' : 'primary'} size="sm" icon={RefreshCw} loading={renewing}
              disabled={renewDisabled} onClick={() => onRenew(request)}>
              Renew for {expiryHours} hours
            </Button>
          )}
          {showDetailsLink && (
            <Button variant="secondary" size="sm" to={`/requester/requests/${request._id}`} iconRight={ArrowRight}>
              View donors
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

// One label/value pair. Valid <dl> markup: each <div> directly holds one <dt> and one <dd>.
function Detail({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-gray-500">
        <Icon size={16} className="shrink-0" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-0.5 wrap-break-word pl-5.5 font-medium text-gray-900">{value}</dd>
    </div>
  );
}
