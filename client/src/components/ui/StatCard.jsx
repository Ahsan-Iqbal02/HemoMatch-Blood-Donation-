import IconTile from './IconTile';
import CountUp from '../motion/CountUp';

// A single number or fact on a dashboard: <StatCard label="Active requests" value={3} icon={Activity} />
// Numbers count up from 0 the first time the card is seen. The big-number style is only for
// text/number values — a badge or other element passed as `value` keeps its own look.
export default function StatCard({ label, value, icon, hint }) {
  const isText = typeof value === 'number' || typeof value === 'string';

  return (
    <div className="group rounded-2xl border border-gray-200/80 bg-white p-5 shadow-soft transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        {icon && <IconTile icon={icon} size="sm" />}
      </div>
      <div className={isText ? 'mt-3 font-display text-3xl font-semibold tracking-tight text-gray-900' : 'mt-4'}>
        {typeof value === 'number' ? <CountUp value={value} /> : value}
      </div>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
