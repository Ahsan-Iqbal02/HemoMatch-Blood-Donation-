import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { GlossyDrop } from '../ui';
import { EASE_OUT_EXPO } from '../motion/easing';

const BENEFITS = [
  'Contact details shared only after a donor accepts',
  'Alerts for compatible requests near you',
  'Free for donors and patients',
];

/**
 * Split-screen layout for Login and Register: a red brand panel on the left (large screens only,
 * it stays in place while the form scrolls) and the page content on the right.
 */
export default function AuthShell({ children }) {
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <motion.aside
        aria-label="Why join HemoMatch"
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        className="relative isolate hidden min-h-[36rem] flex-col justify-between overflow-hidden rounded-[2rem] bg-brand-gradient p-10 text-white shadow-glow lg:sticky lg:top-28 lg:flex"
      >
        {/* Decorative glows and rings */}
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full border border-white/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 h-96 w-96 rounded-full bg-brand-950/40 blur-3xl motion-safe:animate-blob" />

        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-white">HemoMatch</p>
          <p className="mt-4 font-display text-4xl font-semibold leading-tight">Your blood type is someone’s lifeline.</p>
        </div>

        <div aria-hidden="true" className="relative mx-auto w-36">
          <div className="absolute inset-0 rounded-full bg-white/25 blur-2xl" />
          <div className="relative motion-safe:animate-float">
            <GlossyDrop className="w-full drop-shadow-[0_24px_30px_rgb(76_5_25/0.45)]" />
          </div>
        </div>

        <ul className="space-y-3 text-sm">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-center gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                <Check size={14} aria-hidden="true" />
              </span>
              {benefit}
            </li>
          ))}
        </ul>
      </motion.aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
