import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import AvailabilityCard from '../../components/donor/AvailabilityCard';
import DonationHistoryCard from '../../components/donor/DonationHistoryCard';
import ProfileForm from '../../components/donor/ProfileForm';
import { Alert, BloodGroupBadge, PageHeader, PageSkeleton } from '../../components/ui';

const byNewestDate = (a, b) => new Date(b.date) - new Date(a.date);

export default function DonorProfile() {
  const { updateUser } = useAuth();
  const { data, setData, loading, error } = useFetch('/donor/profile');

  if (loading) return <PageSkeleton />;
  if (error) return <Alert variant="error">{error}</Alert>;

  const { user, profile, eligibility, donations, donationGapDays } = data;

  // Each card sends back fresh data from the server; merge it into what the page shows.
  function mergeIntoPage(changes) {
    setData((prev) => ({ ...prev, ...changes }));
  }

  function handleDonationLogged({ donation, ...changes }) {
    setData((prev) => ({ ...prev, ...changes, donations: [donation, ...prev.donations].sort(byNewestDate) }));
  }

  function handleProfileSaved(changes) {
    mergeIntoPage(changes);
    updateUser(changes.user); // keeps the navbar name up to date
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Donor"
        title="My profile"
        subtitle="Manage your availability, donations and details."
        actions={<BloodGroupBadge group={profile.bloodGroup} size="lg" />}
      />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <AvailabilityCard profile={profile} eligibility={eligibility} onUpdated={mergeIntoPage} />
          <DonationHistoryCard
            donations={donations}
            lastDonationDate={profile.lastDonationDate}
            donationGapDays={donationGapDays}
            onLogged={handleDonationLogged}
          />
        </div>
        <ProfileForm className="lg:col-span-2" user={user} profile={profile} onSaved={handleProfileSaved} />
      </div>
    </div>
  );
}
