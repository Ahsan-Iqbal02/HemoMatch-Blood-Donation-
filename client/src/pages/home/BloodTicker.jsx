import { Droplet } from 'lucide-react';

const ITEMS = ['A+', 'Every drop counts', 'O−', 'Donate blood', 'B+', 'Save a life', 'AB−', 'Find donors nearby', 'O+', 'Be someone’s lifeline'];

// A tilted red band of words scrolling sideways forever. Decorative, so screen readers skip it.
// The list is repeated twice and moved by exactly half its width, so the loop has no visible jump.
export default function BloodTicker() {
  const items = [...ITEMS, ...ITEMS];

  return (
    <div aria-hidden="true" className="relative left-1/2 w-screen -translate-x-1/2 -rotate-1 bg-brand-gradient py-4 shadow-glow">
      <div className="mask-fade-x flex overflow-hidden">
        <div className="flex shrink-0 animate-marquee items-center">
          {items.map((item, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap pr-8 font-display text-2xl font-semibold text-white">
              {item}
              <Droplet size={18} fill="currentColor" className="text-brand-200" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
