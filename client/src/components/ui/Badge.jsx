import { Droplet } from 'lucide-react';
import { spokenBloodGroup } from '../../utils/format';

const COLORS = {
  red: 'bg-brand-50 text-brand-700 ring-brand-200',
  green: 'bg-green-50 text-green-700 ring-green-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  gray: 'bg-gray-100 text-gray-600 ring-gray-200',
};

// Small coloured label: <Badge color="green" icon={Check}>Verified</Badge>
export default function Badge({ color = 'gray', icon: Icon, className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${COLORS[color]} ${className}`}
    >
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

// Every status used in the app → [badge colour, label]. Add new statuses here.
const STATUS_STYLES = {
  available: ['green', 'Available'],
  unavailable: ['gray', 'Not available'],
  waiting: ['amber', 'Waiting period'],
  open: ['blue', 'Open'],
  fulfilled: ['green', 'Fulfilled'],
  expired: ['gray', 'Expired'],
  removed: ['gray', 'Removed'],
  accepted: ['green', 'Accepted'],
  declined: ['gray', 'Declined'],
  pending: ['gray', 'Waiting for reply'],
  donated: ['green', 'Donated'],
  critical: ['red', 'Critical'],
  urgent: ['amber', 'Urgent'],
  normal: ['blue', 'Normal'],
  verified: ['blue', 'Verified'],
  suspended: ['red', 'Suspended'],
  resolved: ['green', 'Resolved'],
};

// <StatusBadge status="fulfilled" />
export function StatusBadge({ status }) {
  const [color, label] = STATUS_STYLES[status] || ['gray', status];
  return <Badge color={color}>{label}</Badge>;
}

const BLOOD_SIZES = {
  sm: { box: 'px-2 py-0.5 text-xs', icon: 10 },
  md: { box: 'px-2.5 py-1 text-sm', icon: 12 },
  lg: { box: 'px-4 py-2 text-xl', icon: 18 },
};

// Red pill with a drop icon: <BloodGroupBadge group="O-" size="lg" />
export function BloodGroupBadge({ group, size = 'md' }) {
  const { box, icon } = BLOOD_SIZES[size];
  return (
    // Glossy: brand gradient + a thin highlight on top + a soft red glow underneath
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-brand-gradient font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_6px_16px_-8px_rgb(225_29_72/0.8)] ${box}`}
    >
      <Droplet size={icon} fill="currentColor" aria-hidden="true" />
      {/* Sighted users see "A-"; screen readers hear "Blood group A negative". */}
      <span aria-hidden="true">{group}</span>
      <span className="sr-only">Blood group {spokenBloodGroup(group)}</span>
    </span>
  );
}
