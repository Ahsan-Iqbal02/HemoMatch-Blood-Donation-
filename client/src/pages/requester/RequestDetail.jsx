import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Circle, Marker, Popup } from 'react-leaflet';
import { ArrowLeft, CircleCheck, MapPin, ShieldCheck, Users } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useRenewRequest from '../../hooks/useRenewRequest';
import { useSocketEvent } from '../../context/SocketContext';
import MapView from '../../components/maps/MapView';
import { hospitalPin } from '../../components/maps/pins';
import { radiusBounds, SEARCH_AREA_STYLE, toLatLng } from '../../components/maps/geo';
import RequestCard from '../../components/requests/RequestCard';
import DonorList from '../../components/requests/DonorList';
import FulfillDialog from '../../components/requests/FulfillDialog';
import { Alert, BloodGroupBadge, Button, Card, EmptyState, PageHeader, PageSkeleton, useToast } from '../../components/ui';
import { EVENTS, FULFILLABLE_STATUSES } from '../../utils/constants';
import { formatDateTime, pluralize } from '../../utils/format';

// The requester's view of ONE request: the search area, and every donor who matched or answered.
// Donors show first name, blood group and approximate distance; contact details appear only
// once a donor accepts. New answers arrive live (Socket.io).
export default function RequestDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/requests/${id}`);
  // After a renewal, re-fetch everything: newly matched donors appear in the list too.
  const { renew, renewingId } = useRenewRequest(() => reload());
  const [fulfillOpen, setFulfillOpen] = useState(false);

  // A donor answered: show it straight away.
  useSocketEvent(EVENTS.RESPONSE, ({ requestId, donor }) => {
    if (String(requestId) !== id) return;
    if (donor.status === 'accepted') toast.success(`${donor.firstName} accepted your request! Their contact details are below.`);
    else toast.info(`${donor.firstName} can't donate this time.`);
    reload();
  });

  if (loading) return <PageSkeleton />;
  if (error) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" to="/requester" icon={ArrowLeft}>All requests</Button>
        <Alert variant="error">{error}</Alert>
      </div>
    );
  }

  const { request, donors, radiusKm, requestExpiryHours } = data;
  const hospital = toLatLng(request.hospitalLocation);
  const isOpen = request.status === 'open';
  const accepted = donors.filter((d) => d.status === 'accepted');
  const waiting = donors.filter((d) => d.status === 'pending');
  const canFulfill = FULFILLABLE_STATUSES.includes(request.status);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" to="/requester" icon={ArrowLeft}>All requests</Button>

      <PageHeader
        eyebrow="Blood request"
        title={`For ${request.patientName}`}
        subtitle={`Posted ${formatDateTime(request.createdAt)} · ${request.hospitalName}`}
        actions={
          <>
            <BloodGroupBadge group={request.bloodGroup} size="lg" />
            {canFulfill && <Button icon={CircleCheck} onClick={() => setFulfillOpen(true)}>Mark as fulfilled</Button>}
          </>
        }
      />

      {request.status === 'fulfilled' && (
        <Alert variant="success" title="Fulfilled">
          This request is closed. Thank you for letting the donors know it worked out.
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title="Search area" subtitle={`Donors within ${radiusKm} km of the hospital`} icon={MapPin}>
            {/* Zoomed so the whole search circle is visible */}
            <MapView center={hospital} bounds={radiusBounds(hospital, radiusKm)} className="h-72 sm:h-80">
              <Circle center={hospital} radius={radiusKm * 1000} pathOptions={SEARCH_AREA_STYLE} />
              <Marker position={hospital} icon={hospitalPin()} title={request.hospitalName}>
                <Popup>{request.hospitalName}</Popup>
              </Marker>
            </MapView>
          </Card>

          <RequestCard
            request={request}
            expiryHours={requestExpiryHours}
            onRenew={(r) => renew(r, requestExpiryHours)}
            renewing={renewingId === request._id}
            renewDisabled={renewingId !== null}
            showDetailsLink={false}
            headingAs="h2"
          />
        </div>

        <Card
          className="lg:col-span-2"
          title="Donors"
          subtitle={`${accepted.length} accepted${isOpen ? ` · ${waiting.length} waiting for a reply` : ''}`}
          icon={Users}
        >
          <div className="space-y-4">
            <Alert variant="info" title="Privacy">
              A donor's contact details are shared with you only after they accept your request.
            </Alert>

            {donors.length > 0 && <DonorList donors={donors} />}

            {donors.length === 0 && (
              isOpen ? (
                <EmptyState icon={Users} title="No matching donors nearby yet"
                  text="No compatible donor is available within the search area right now. Try renewing the request later." />
              ) : (
                <EmptyState icon={Users} title={`This request is ${request.status}`}
                  text={request.status === 'expired' ? 'Renew it to search for donors again.' : 'No more donors are being searched for.'} />
              )
            )}

            <p className="flex items-center gap-2 border-t border-gray-100 pt-4 text-sm text-gray-600">
              <ShieldCheck size={16} className="shrink-0 text-brand-600" aria-hidden="true" />
              {pluralize(request.notifiedCount ?? 0, 'donor')} emailed about this request so far.
            </p>
          </div>
        </Card>
      </div>

      {/* Mounted only while open, so it always starts from the latest list of accepted donors */}
      {fulfillOpen && (
        <FulfillDialog
          open
          onClose={() => setFulfillOpen(false)}
          request={request}
          acceptedDonors={accepted}
          onFulfilled={() => reload()}
        />
      )}
    </div>
  );
}
