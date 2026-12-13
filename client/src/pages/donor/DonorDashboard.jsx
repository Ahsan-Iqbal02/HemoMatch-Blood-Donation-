import { Link } from 'react-router-dom';
import { Activity, CalendarClock, CalendarDays, Mail, Phone, UserRound } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import MatchingRequests from '../../components/donor/MatchingRequests';
import Announcements from '../../components/donor/Announcements';
import {
  Alert,
  Badge,
  Button,
  Card,
  GlossyDrop,
  HeroBanner,
  PageSkeleton,
  StatCard,
  StatusBadge,
  useToast,
} from '../../components/ui';
import { useSocketEvent } from '../../context/SocketContext';
import { EVENTS } from '../../utils/constants';
import { donorStatus } from '../../utils/donor';
import { displayBloodGroup, firstName, formatDate, pluralize, spokenBloodGroup } from '../../utils/format';

export default function DonorDashboard() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/donor/dashboard');

  // The requester confirmed my donation: thank the donor and show the new waiting period.
  useSocketEvent(EVENTS.DONATION_RECORDED, ({ hospitalName }) => {
    toast.success(`Your donation at ${hospitalName} was confirmed. Thank you for saving a life!`);
    reload();
  });

  if (loading) return <PageSkeleton />;
  if (error) return <Alert variant="error">{error}</Alert>;

  const { user, profile, eligibility } = data;
  const status = donorStatus(profile, eligibility);

  return (
    <div className="space-y-6">
      <HeroBanner
        eyebrow="Donor dashboard"
        title={`Welcome, ${firstName(user.name)}`}
        subtitle="Thank you for being a blood donor. Here's where things stand."
        actions={<Button variant="light" to="/donor/profile" icon={UserRound}>My profile</Button>}
        visual={
          <div className="w-24 sm:w-32">
            <GlossyDrop label={displayBloodGroup(profile.bloodGroup)} className="w-full drop-shadow-[0_20px_24px_rgb(76_5_25/0.45)]" />
            <span className="sr-only">Blood group {spokenBloodGroup(profile.bloodGroup)}</span>
          </div>
        }
      />

      {status === 'waiting' && (
        <Alert variant="warning" title="Waiting period">
          You can donate again on {formatDate(profile.nextEligibleDate)} ({pluralize(eligibility.daysLeft, 'day')} left).
        </Alert>
      )}
      {status === 'unavailable' && (
        <Alert variant="info">
          You are marked as not available, so you won't receive new blood requests.{' '}
          <Link to="/donor/profile" className="font-semibold underline underline-offset-2">Change your availability</Link>
        </Alert>
      )}

      {/* The blood group is already shown in the banner above. */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Status" value={<StatusBadge status={status} />} icon={Activity} />
        <StatCard label="Last donation" value={formatDate(profile.lastDonationDate)} icon={CalendarDays} />
        <StatCard
          label="Next eligible"
          value={eligibility.eligibleByDate ? 'Now' : formatDate(profile.nextEligibleDate)}
          icon={CalendarClock}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Map + list of open requests nearby that this donor's blood can help */}
        <MatchingRequests status={status} className="lg:col-span-2" />

        <div className="space-y-6">
        <Announcements />
        <Card title="Your details" icon={UserRound}>
          <dl className="space-y-3 text-sm">
            <DetailRow label="City / area" value={user.city || '—'} />
            <DetailRow label="Weight" value={`${profile.weight} kg`} />
            <DetailRow
              label="Shared after you accept"
              value={
                <span className="flex flex-wrap justify-end gap-1.5">
                  {profile.shareEmail && <Badge icon={Mail}>Email</Badge>}
                  {profile.sharePhone && <Badge icon={Phone}>Phone</Badge>}
                </span>
              }
            />
          </dl>
        </Card>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-gray-900">{value}</dd>
    </div>
  );
}
