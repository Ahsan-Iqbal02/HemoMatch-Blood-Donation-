import { useId } from 'react';

/**
 * HemoMatch's signature illustration: a glossy, 3D-looking blood drop drawn in SVG
 * (no image files). Optionally shows text inside, e.g. a blood group.
 *   <GlossyDrop className="w-40" />
 *   <GlossyDrop className="w-24" label="O-" />
 * It is decorative, so screen readers skip it — show important text elsewhere too.
 */
export default function GlossyDrop({ label, className = '' }) {
  // Unique ids so several drops on one page don't share gradients
  const id = useId().replace(/:/g, '');

  return (
    <svg viewBox="0 0 200 260" className={className} aria-hidden="true">
      <defs>
        {/* Body: light at the top-left (where the light hits), deep crimson at the bottom-right */}
        <radialGradient id={`${id}-body`} cx="35%" cy="38%" r="72%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="30%" stopColor="#f43f5e" />
          <stop offset="70%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#881337" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#881337" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft shadow on the "floor" */}
      <ellipse cx="100" cy="252" rx="62" ry="7" fill={`url(#${id}-shadow)`} />
      {/* The drop: a point at the top, a circle at the bottom */}
      <path d="M100 6 C100 6 24 104 24 166 A76 76 0 0 0 176 166 C176 104 100 6 100 6 Z" fill={`url(#${id}-body)`} />
      {/* Highlights that make it look glossy */}
      <ellipse cx="70" cy="146" rx="15" ry="36" transform="rotate(22 70 146)" fill={`url(#${id}-shine)`} opacity="0.8" />
      <circle cx="80" cy="206" r="6" fill="#ffffff" opacity="0.35" />
      <path d="M150 190 A56 56 0 0 1 118 228" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="5" strokeLinecap="round" fill="none" />

      {label && (
        <text x="100" y="182" textAnchor="middle" dominantBaseline="middle" fill="#ffffff"
          fontFamily="Bricolage Grotesque Variable, sans-serif" fontWeight="700" fontSize="48">
          {label}
        </text>
      )}
    </svg>
  );
}
