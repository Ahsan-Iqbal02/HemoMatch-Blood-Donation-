import { motion } from 'motion/react';
import { EASE_OUT_EXPO } from '../motion/easing';

/**
 * The gradient welcome banner at the top of each dashboard (it holds the page's <h1>).
 *   <HeroBanner eyebrow="Donor dashboard" title="Welcome back, Ali" subtitle="…"
 *     actions={<Button variant="light">…</Button>} visual={<GlossyDrop label="O-" className="w-28" />} />
 * Text is white on the dark end of the brand gradient, so it keeps ≥ 4.5:1 contrast.
 */
export default function HeroBanner({ eyebrow, title, subtitle, actions, visual }) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-brand-gradient p-6 text-white shadow-glow sm:p-8">
      {/* Decorative rings and a slow-moving dark glow */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full border border-white/15" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-10 -z-10 h-48 w-48 rounded-full border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 h-64 w-64 rounded-full bg-brand-950/40 blur-3xl motion-safe:animate-blob" />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="min-w-0"
        >
          {eyebrow && <p className="text-sm font-semibold uppercase tracking-wider text-white">{eyebrow}</p>}
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-xl text-white">{subtitle}</p>}
          {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
        </motion.div>

        {visual && (
          // Two layers: the outer one springs in once, the inner one floats forever.
          // (They can't share one element — both animations move `transform`.)
          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 0.9, delay: 0.1 }}
            className="shrink-0 self-center"
          >
            <div className="motion-safe:animate-float">{visual}</div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
