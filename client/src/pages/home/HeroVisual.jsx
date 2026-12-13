import { useId, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { CircleCheck, Siren } from 'lucide-react';
import { GlossyDrop } from '../../components/ui';
import { EASE_OUT_EXPO } from '../../components/motion';

// Blood groups that slowly orbit the drop
const ORBIT = ['A+', 'O−', 'B+', 'AB−', 'O+', 'A−', 'B−', 'AB+'];

// A heartbeat line with a spike on each side of the drop (the drop covers the middle).
const HEARTBEAT = 'M0 64 H40 L52 64 L62 28 L76 100 L88 48 L96 64 H300 L310 64 L320 34 L332 94 L342 54 L350 64 H400';

/**
 * The hero illustration: a glossy floating drop, a heartbeat line that keeps drawing itself,
 * orbiting blood groups and two "live" notification cards telling the HemoMatch story.
 * Purely decorative (aria-hidden): everything it shows is also said in text on the page.
 */
export default function HeroVisual() {
  const gradientId = `ecg-${useId().replace(/:/g, '')}`;
  const ref = useRef(null);
  const inView = useInView(ref);
  const reduceMotion = useReducedMotion();
  // The heartbeat only keeps redrawing while it's on screen, and never for people who asked
  // their device for less motion (they see the line, still).
  const beating = inView && !reduceMotion;

  return (
    <div ref={ref} aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-120">
      {/* Glow and rings */}
      <div className="absolute inset-[14%] rounded-full bg-brand-500/25 blur-3xl motion-safe:animate-blob" />
      <div className="absolute inset-[6%] rounded-full border border-brand-200/80" />
      <div className="absolute inset-[20%] rounded-full border border-dashed border-brand-300/70" />
      <span className="absolute inset-[30%] rounded-full border-2 border-brand-400/50 motion-safe:animate-pulse-ring" />

      {/* Heartbeat line, drawn again and again */}
      <svg viewBox="0 0 400 128" fill="none" className="absolute inset-x-0 top-1/2 w-full -translate-y-1/2">
        <defs>
          <linearGradient id={gradientId} x1="0" x2="1">
            <stop offset="0" stopColor="#f43f5e" stopOpacity="0" />
            <stop offset="0.5" stopColor="#e11d48" />
            <stop offset="1" stopColor="#f43f5e" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={HEARTBEAT}
          stroke={`url(#${gradientId})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={beating ? { pathLength: [0, 1], opacity: 1 } : { pathLength: 1, opacity: 1 }}
          transition={beating ? { duration: 2.2, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.6 } : { duration: 0 }}
        />
      </svg>

      {/* The drop: springs in once, then floats */}
      <motion.div
        className="absolute inset-[23%]"
        initial={{ opacity: 0, scale: 0.6, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0.4, duration: 1.1, delay: 0.2 }}
      >
        <div className="h-full w-full motion-safe:animate-float">
          <GlossyDrop className="h-full w-full drop-shadow-[0_30px_40px_rgb(190_18_60/0.35)]" />
        </div>
      </motion.div>

      {/* Orbiting blood groups: the ring turns, each chip turns back so it stays upright */}
      <div className="absolute inset-0 motion-safe:animate-spin-slow">
        {ORBIT.map((group, i) => {
          const angle = (i / ORBIT.length) * 2 * Math.PI;
          const left = 50 + 44 * Math.cos(angle);
          const top = 50 + 44 * Math.sin(angle);
          return (
            <span key={group} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${top}%` }}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white bg-white text-xs font-bold text-brand-700 shadow-soft motion-safe:animate-spin-slow-reverse">
                {group}
              </span>
            </span>
          );
        })}
      </div>

      {/* The story: a request goes out… */}
      <motion.div
        className="absolute -left-2 top-[9%] sm:-left-8"
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.9, ease: EASE_OUT_EXPO }}
      >
        <div className="motion-safe:animate-float [animation-delay:-3s]">
          <StoryCard icon={Siren} iconClass="bg-brand-gradient text-white" title="Urgent request" text="O− needed · 2 units" />
        </div>
      </motion.div>

      {/* …and a nearby donor says yes */}
      <motion.div
        className="absolute -right-2 bottom-[10%] sm:-right-8"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 1.6, ease: EASE_OUT_EXPO }}
      >
        <div className="motion-safe:animate-float [animation-delay:-1s]">
          <StoryCard icon={CircleCheck} iconClass="bg-green-500 text-white" title="Donor accepted" text="2.4 km away" />
        </div>
      </motion.div>
    </div>
  );
}

function StoryCard({ icon: Icon, iconClass, title, text }) {
  return (
    <div className="flex w-56 items-center gap-3 rounded-2xl border border-white/80 bg-white/90 p-3 shadow-lift backdrop-blur-md">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
        <Icon size={20} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="block truncate text-xs text-gray-600">{text}</span>
      </span>
    </div>
  );
}
