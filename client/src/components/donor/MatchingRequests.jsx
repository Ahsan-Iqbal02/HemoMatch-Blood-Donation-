import { useRef, useState } from 'react';
import { Circle, Marker, Popup } from 'react-leaflet';
import {
  CalendarDays, Check, CircleCheck, Clock, Hospital, MapPin, Navigation, Radar, Undo2, UserRound, X,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { useSocketEvent } from '../../context/SocketContext';
import MapView from '../maps/MapView';
import ReportButton from '../ReportButton';
import { bloodPin, homePin } from '../maps/pins';
import { radiusBounds, SEARCH_AREA_STYLE, toLatLng as latLng } from '../maps/geo';
import { Reveal } from '../motion';
import { Alert, Badge, BloodGroupBadge, Button, Card, EmptyState, Skeleton, StatusBadge, useToast } from '../ui';
import { EVENTS } from '../../utils/constants';
import { formatDate, formatKm, pluralize, timeUntil } from '../../utils/format';

// Declined requests go to the end of the list (nearest first otherwise).
const declinedLast = (a, b) => (a.myResponse === 'declined') - (b.myResponse === 'declined');

/**
 * "Requests near you" on the donor dashboard: a map with the donor's location, the search
 * radius and a pin per matching request, plus the same requests as a list where the donor
 * can Accept or Decline. Updates live when new requests appear or old ones close.
 * status = the donor's status from the dashboard ('available' | 'unavailable' | 'waiting').
 */
export default function MatchingRequests({ status, className = '' }) {
  const toast = useToast();
  const { data, setData, loading, error, reload } = useFetch('/donor/matches');
  // The request picked on the map/list. `n` counts picks, so picking the SAME one again still
  // makes the map fly back to it (e.g. after the donor panned away).
  const [selection, setSelection] = useState({ id: null, n: 0 });
  const selectedId = selection.id;
  const [answeringId, setAnsweringId] = useState(null);
  const mapRef = useRef(null);

  function select(requestId, { scrollToMap = false } = {}) {
    setSelection((prev) => ({ id: requestId, n: prev.n + 1 }));
    // "Show on map" from the list: bring the map into view too (it may be scrolled away).
    if (scrollToMap) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      mapRef.current?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
    }
  }

  // Live updates
  useSocketEvent(EVENTS.NEW_REQUEST, (alert) => {
    toast.info(`New request near you: ${alert.bloodGroup} needed at ${alert.hospitalName} (${formatKm(alert.distanceKm)} away).`);
    reload();
  });
  useSocketEvent(EVENTS.CLOSED, reload);
  useSocketEvent(EVENTS.DONATION_RECORDED, reload);

  async function answer(request, myResponse) {
    if (answeringId) return;
    setAnsweringId(request._id);
    try {
      await api.put(`/donor/requests/${request._id}/response`, { status: myResponse });
      setData((prev) => ({
        ...prev,
        requests: prev.requests.map((r) => (r._id === request._id ? { ...r, myResponse } : r)),
      }));
      if (myResponse === 'accepted') {
        toast.success("Thank you! The requester can now see the contact details you share, and will be in touch.");
      } else {
        toast.info(request.myResponse === 'accepted' ? 'You withdrew. The requester has been told.' : 'Declined. It moved to the end of your list.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      reload(); // e.g. the request closed meanwhile
    } finally {
      setAnsweringId(null);
    }
  }

  const cardProps = { title: 'Requests near you', icon: Radar, className };

  if (loading) {
    return <Card {...cardProps}><Skeleton className="h-80" /></Card>;
  }
  if (error) {
    return <Card {...cardProps}><Alert variant="error">{error}</Alert></Card>;
  }

  // Rule 5: unavailable or waiting donors get no requests — say why.
  if (!data.eligible) {
    return (
      <Card {...cardProps}>
        {status === 'waiting' ? (
          <EmptyState icon={Clock} title="Resting after your donation"
            text="Requests will appear here again once your waiting period is over." />
        ) : (
          <EmptyState icon={Radar} title="You're not receiving requests"
            text="Turn on your availability to see people near you who need your blood group."
            action={<Button to="/donor/profile" icon={UserRound}>Change availability</Button>} />
        )}
      </Card>
    );
  }

  const { radiusKm } = data;
  const requests = [...data.requests].sort(declinedLast);
  const home = latLng(data.location);
  const selected = requests.find((r) => r._id === selectedId);

  return (
    <Card {...cardProps} subtitle={`Within ${radiusKm} km of you · nearest first`}>
      <div ref={mapRef} className="scroll-mt-28">
        <MapView
          center={home}
          className="h-72 sm:h-80"
          bounds={requests.length ? [home, ...requests.map((r) => latLng(r.hospitalLocation))] : radiusBounds(home, radiusKm)}
          flyTo={selected ? latLng(selected.hospitalLocation) : undefined}
          flyKey={selection.n}
        >
          <Circle center={home} radius={radiusKm * 1000} pathOptions={SEARCH_AREA_STYLE} />
          <Marker position={home} icon={homePin()} title="Your location">
            <Popup>Your location</Popup>
          </Marker>
          {requests.map((r) => (
            <Marker
              key={r._id}
              position={latLng(r.hospitalLocation)}
              icon={bloodPin(r.bloodGroup, { selected: r._id === selectedId, critical: r.urgency === 'critical' })}
              title={`${r.bloodGroup} needed at ${r.hospitalName}`}
              // popupopen fires for a mouse click AND for Enter on a focused pin (keyboard users)
              eventHandlers={{ popupopen: () => select(r._id) }}
            >
              <Popup>
                <p className="font-semibold text-gray-900">{r.hospitalName}</p>
                <p className="text-gray-600">{r.bloodGroup} · {pluralize(r.units, 'unit')} · {formatKm(r.distanceKm)} away</p>
              </Popup>
            </Marker>
          ))}
        </MapView>
      </div>

      {requests.length === 0 ? (
        <EmptyState icon={MapPin} title="No matching requests right now"
          text={`Nobody within ${radiusKm} km needs your blood group at the moment. We'll let you know when someone does.`} />
      ) : (
        <ul className="mt-5 space-y-3">
          {requests.map((r, i) => (
            // `layout` makes cards glide to their new place when the order changes
            <Reveal as="li" layout key={r._id} delay={Math.min(i, 5) * 0.06}>
              <MatchItem
                request={r}
                selected={r._id === selectedId}
                busy={answeringId === r._id}
                disabled={answeringId !== null}
                onShow={() => select(r._id, { scrollToMap: true })}
                onAnswer={(myResponse) => answer(r, myResponse)}
              />
            </Reveal>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MatchItem({ request, selected, busy, disabled, onShow, onAnswer }) {
  const { myResponse } = request;
  const [lng, lat] = request.hospitalLocation.coordinates;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  let look = 'border-gray-200 bg-white hover:border-brand-200';
  if (myResponse === 'accepted') look = 'border-green-300 bg-green-50/50';
  else if (myResponse === 'declined') look = 'border-gray-200 bg-gray-50 opacity-75';
  if (selected) look += ' ring-4 ring-brand-500/10';

  return (
    <article className={`rounded-2xl border p-4 transition duration-300 ${look}`} aria-current={selected ? 'true' : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BloodGroupBadge group={request.bloodGroup} size="lg" />
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900">
              {request.patientFirstName} needs {pluralize(request.units, 'unit')}
            </h3>
            <p className="text-sm text-gray-600">{formatKm(request.distanceKm)} away</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {myResponse === 'accepted' && <Badge color="green" icon={CircleCheck}>You accepted</Badge>}
          {myResponse === 'declined' && <Badge>You declined</Badge>}
          <StatusBadge status={request.urgency} />
        </div>
      </div>

      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <Detail icon={Hospital} label="Hospital" value={request.hospitalName} />
        <Detail icon={CalendarDays} label="Needed by" value={formatDate(request.neededBy)} />
        <Detail icon={Clock} label="Open for" value={timeUntil(request.expiresAt)} />
      </dl>

      {request.notes && (
        <p className="mt-3 whitespace-pre-line wrap-break-word rounded-lg bg-gray-50 p-3 text-sm text-gray-600">{request.notes}</p>
      )}

      {myResponse === 'accepted' && (
        <p className="mt-3 text-sm text-green-800">
          The requester can now see the contact details you share, and will get in touch to arrange the donation.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 pt-4">
        <ReportButton targetType="request" targetId={request._id} label="this request" />
        <Button variant="ghost" size="sm" icon={MapPin} onClick={onShow}>Show on map</Button>

        {!myResponse && (
          <>
            <Button variant="secondary" size="sm" icon={X} disabled={disabled} onClick={() => onAnswer('declined')}>Decline</Button>
            <Button size="sm" icon={Check} loading={busy} disabled={disabled} onClick={() => onAnswer('accepted')}>Accept</Button>
          </>
        )}
        {myResponse === 'accepted' && (
          <>
            <Button variant="secondary" size="sm" icon={Navigation} href={directions}>Get directions</Button>
            <Button variant="ghost" size="sm" icon={Undo2} loading={busy} disabled={disabled} onClick={() => onAnswer('declined')}>Withdraw</Button>
          </>
        )}
        {myResponse === 'declined' && (
          <Button variant="secondary" size="sm" icon={Check} loading={busy} disabled={disabled} onClick={() => onAnswer('accepted')}>Accept instead</Button>
        )}
      </div>
    </article>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-gray-500">
        <Icon size={14} className="shrink-0" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-0.5 wrap-break-word pl-5 font-medium text-gray-900">{value}</dd>
    </div>
  );
}
