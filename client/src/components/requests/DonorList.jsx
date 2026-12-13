import { Mail, Phone } from 'lucide-react';
import { Reveal } from '../motion';
import ReportButton from '../ReportButton';
import { BloodGroupBadge, StatusBadge } from '../ui';
import { formatApproxKm } from '../../utils/format';

/**
 * The donors of one request, as the requester sees them (from GET /api/requests/:id):
 * accepted first (with the contact details they chose to share), then waiting, then declined.
 * When a donor answers, their row glides to its new place (`layout`).
 */
export default function DonorList({ donors }) {
  return (
    <ul className="divide-y divide-gray-100">
      {donors.map((donor, i) => (
        <Reveal as="li" layout key={donor.donorId} delay={Math.min(i, 6) * 0.05} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-white ${
                donor.status === 'declined' ? 'bg-gray-400' : 'bg-brand-gradient'
              }`}
            >
              {donor.firstName.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium text-gray-900">
                {donor.firstName}
                <StatusBadge status={donor.donated ? 'donated' : donor.status} />
              </p>
              <p className="text-sm text-gray-500">{formatApproxKm(donor.approxKm)} from the hospital</p>
            </div>
            <BloodGroupBadge group={donor.bloodGroup} size="sm" />
          </div>
          {donor.status === 'accepted' && (
            <div className="flex justify-end">
              <ReportButton targetType="user" targetId={donor.donorId} label={donor.firstName} />
            </div>
          )}

          {/* Contact details: only ever present once the donor has accepted */}
          {donor.contact && (
            <div className="mt-3 flex flex-wrap gap-2 pl-13">
              {donor.contact.phone && (
                <a href={`tel:${donor.contact.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-800 transition hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700">
                  <Phone size={14} aria-hidden="true" /> {donor.contact.phone}
                </a>
              )}
              {donor.contact.email && (
                <a href={`mailto:${donor.contact.email}`}
                  className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-800 transition hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700">
                  <Mail size={14} aria-hidden="true" className="shrink-0" /> <span className="truncate">{donor.contact.email}</span>
                </a>
              )}
            </div>
          )}
        </Reveal>
      ))}
    </ul>
  );
}
