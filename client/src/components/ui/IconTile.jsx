// A lucide icon inside a soft rounded square. Used in cards, stats and empty states.
const TONES = {
  brand: 'bg-linear-to-br from-brand-50 to-brand-100 text-brand-600 ring-1 ring-inset ring-brand-100',
  gray: 'bg-gray-100 text-gray-500 ring-1 ring-inset ring-gray-200',
  solid: 'bg-brand-gradient text-white shadow-glow', // eye-catching, use sparingly
};

const SIZES = {
  sm: { box: 'h-9 w-9 rounded-xl', icon: 18 },
  md: { box: 'h-11 w-11 rounded-xl', icon: 20 },
  lg: { box: 'h-14 w-14 rounded-2xl', icon: 26 },
};

export default function IconTile({ icon: Icon, tone = 'brand', size = 'md' }) {
  const { box, icon } = SIZES[size];
  return (
    <span className={`flex shrink-0 items-center justify-center ${box} ${TONES[tone]}`}>
      <Icon size={icon} aria-hidden="true" />
    </span>
  );
}
