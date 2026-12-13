import { CircleCheck, ClipboardList, ClipboardPlus, Clock, Info, ShieldCheck, Siren } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useRenewRequest from '../../hooks/useRenewRequest';
import RequestCard from '../../components/requests/RequestCard';
import { useSocketEvent } from '../../context/SocketContext';
import { Alert, Button, Card, EmptyState, GlossyDrop, HeroBanner, PageSkeleton, StatCard, useToast } from '../../components/ui';
import { Reveal } from '../../components/motion';
import { EVENTS } from '../../utils/constants';
import { firstName } from '../../utils/format';

export default function RequesterDashboard() {
  const toast = useToast();
  const { data, setData, loading, error, reload } = useFetch('/requester/dashboard');

  // A donor answered one of my requests: refresh the counts (and celebrate acceptances).
  useSocketEvent(EVENTS.RESPONSE, ({ donor }) => {
    if (donor.status === 'accepted') toast.success(`${donor.firstName} accepted your request! Open it to see their contact details.`);
    reload();
  });
  // After a renewal, swap the old request for the renewed one in the list.
  const { renew, renewingId } = useRenewRequest((renewed) =>
    setData((prev) => ({ ...prev, requests: prev.requests.map((r) => (r._id === renewed._id ? renewed : r)) }))
  );

  if (loading) return <PageSkeleton />;
  if (error) return <Alert variant="error">{error}</Alert>;

  const { user, requests, requestExpiryHours } = data;
  const countByStatus = (status) => requests.filter((r) => r.status === status).length;
  const handleRenew = (request) => renew(request, requestExpiryHours);

  const tips = [
    { icon: ShieldCheck, text: "You'll see a donor's contact details only after they accept your request." },
    { icon: Clock, text: `Requests expire after ${requestExpiryHours} hours unless you renew them.` },
    { icon: CircleCheck, text: 'Mark a request as fulfilled once you have the blood you need.' },
  ];

  return (
    <div className="space-y-6">
      <HeroBanner
        eyebrow="Requester dashboard"
        title={`Hello, ${firstName(user.name)}`}
        subtitle="Post a request and we'll alert compatible donors near the hospital."
        actions={<Button variant="light" to="/requester/requests/new" icon={ClipboardPlus}>Post a request</Button>}
        visual={<GlossyDrop className="w-20 drop-shadow-[0_20px_24px_rgb(76_5_25/0.45)] sm:w-28" />}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Open requests" value={countByStatus('open')} icon={Siren} />
        <StatCard label="Expired requests" value={countByStatus('expired')} icon={Clock} />
        <StatCard label="Fulfilled requests" value={countByStatus('fulfilled')} icon={CircleCheck} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section aria-labelledby="my-requests-title" className="space-y-4 lg:col-span-2">
          <h2 id="my-requests-title" className="text-lg font-semibold text-gray-900">My blood requests</h2>
          {requests.length === 0 ? (
            <Card>
              <EmptyState
                icon={ClipboardList}
                title="You haven't posted any requests yet"
                text="When you post a request, matched donors and their responses will appear here."
                action={<Button to="/requester/requests/new" icon={ClipboardPlus}>Post a request</Button>}
              />
            </Card>
          ) : (
            <ul className="space-y-4">
              {requests.map((request, i) => (
                // Cards fade up one after another
                <Reveal as="li" key={request._id} delay={Math.min(i, 5) * 0.06}>
                  <RequestCard
                    request={request}
                    expiryHours={requestExpiryHours}
                    onRenew={handleRenew}
                    renewing={renewingId === request._id}
                    renewDisabled={renewingId !== null}
                  />
                </Reveal>
              ))}
            </ul>
          )}
        </section>

        <Card title="Good to know" icon={Info}>
          <ul className="space-y-4 text-sm text-gray-600">
            {tips.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3">
                <Icon size={18} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
