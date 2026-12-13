import { LoaderCircle } from 'lucide-react';

// Shown while a page is loading data.
export default function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-gray-500">
      <LoaderCircle size={22} className="animate-spin text-brand-600" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
