import { Megaphone } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { Card } from '../ui';
import { formatDateTime } from '../../utils/format';

// Blood drive / camp announcements from the admin, on the donor dashboard. Hidden when there are none.
export default function Announcements() {
  const { data } = useFetch('/announcements');
  const items = data?.announcements.slice(0, 3) || [];
  if (!items.length) return null;

  return (
    <Card title="Announcements" subtitle="Blood drives and camps" icon={Megaphone}>
      <ul className="space-y-4">
        {items.map((a) => (
          <li key={a._id} className="border-l-2 border-brand-300 pl-3">
            <p className="font-semibold text-gray-900">{a.title}</p>
            <p className="text-xs text-gray-500">{formatDateTime(a.createdAt)}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{a.body}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
