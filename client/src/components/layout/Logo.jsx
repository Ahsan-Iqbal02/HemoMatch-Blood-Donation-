import { Droplet } from 'lucide-react';

// Glossy blood-drop mark + "HemoMatch". Use light on dark backgrounds (the footer).
export default function Logo({ light = false }) {
  return (
    <span className={`flex items-center gap-2 font-display text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-gray-900'}`}>
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">
        <Droplet size={17} fill="currentColor" aria-hidden="true" />
        {/* tiny shine in the corner */}
        <span aria-hidden="true" className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white/60" />
      </span>
      <span>
        Hemo<span className={light ? 'text-brand-400' : 'text-brand-600'}>Match</span>
      </span>
    </span>
  );
}
