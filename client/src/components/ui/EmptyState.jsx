import { Inbox } from 'lucide-react';
import IconTile from './IconTile';

// Shown when a list has nothing in it yet.
// titleAs sets the heading level: 'h3' inside a Card (default), 'h1' when it is the whole page.
export default function EmptyState({ icon = Inbox, title, text, action, titleAs: Title = 'h3' }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {/* The icon sits on a soft dotted halo */}
      <div className="relative flex h-24 w-24 items-center justify-center">
        <span aria-hidden="true" className="absolute inset-0 rounded-full bg-dots mask-[radial-gradient(circle,black_40%,transparent_70%)]" />
        <IconTile icon={icon} tone="gray" size="lg" />
      </div>
      <Title className="mt-3 text-lg font-semibold text-gray-900">{title}</Title>
      {text && <p className="mt-1 max-w-sm text-sm text-gray-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
