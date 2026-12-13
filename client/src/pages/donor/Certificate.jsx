import { useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { Alert, Button, GlossyDrop, PageSkeleton } from '../../components/ui';
import { displayBloodGroup, formatDate } from '../../utils/format';

// A donation certificate. "Download" opens the browser's print dialog, where it can be saved as PDF;
// the print:* classes hide everything except the certificate when printing.
export default function Certificate() {
  const { id } = useParams();
  const { data, loading, error } = useFetch('/donor/profile');

  if (loading) return <PageSkeleton />;
  if (error) return <Alert variant="error">{error}</Alert>;

  const donation = data.donations.find((d) => d._id === id);
  if (!donation) return <Alert variant="error">Donation not found.</Alert>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" to="/donor/profile" icon={ArrowLeft}>My profile</Button>
        <Button icon={Download} onClick={() => window.print()}>Download / print</Button>
      </div>

      <article className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border-4 border-double border-brand-300 bg-white p-8 text-center shadow-lift sm:p-14 print:shadow-none">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-50" />
        <div className="relative">
          <GlossyDrop label={displayBloodGroup(data.profile.bloodGroup)} className="mx-auto w-20" />
          <p className="mt-4 text-sm font-semibold uppercase tracking-[0.3em] text-brand-700">Certificate of blood donation</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">{data.user.name}</h1>
          <p className="mx-auto mt-4 max-w-lg text-gray-600">
            donated blood (group <strong>{displayBloodGroup(data.profile.bloodGroup)}</strong>) at <strong>{donation.hospitalName}</strong> on{' '}
            <strong>{formatDate(donation.date)}</strong>, helping to save a life. Thank you for your kindness.
          </p>
          <div className="mx-auto mt-10 flex max-w-md items-end justify-between gap-6 text-left text-sm">
            <div>
              <p className="font-display text-lg font-bold text-brand-700">HemoMatch</p>
              <p className="text-gray-500">Every drop counts.</p>
            </div>
            <div className="text-right">
              <p className="font-medium text-gray-900">{formatDate(donation.date)}</p>
              <p className="text-gray-500">Certificate no. {donation._id.slice(-8).toUpperCase()}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
