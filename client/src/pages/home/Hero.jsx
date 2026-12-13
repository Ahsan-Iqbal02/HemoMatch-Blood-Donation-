import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CalendarClock, HeartHandshake, Hospital, MapPin, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui';
import { EASE_OUT_EXPO } from '../../components/motion';
import HeroVisual from './HeroVisual';

const TRUST = [
  { icon: ShieldCheck, text: 'Contacts shared only after a donor accepts' },
  { icon: MapPin, text: 'Nearest donors are alerted first' },
  { icon: CalendarClock, text: 'A safe 6-month gap between donations' },
];

// Fades + slides an element in, one after another (delay in seconds).
const enter = (delay) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: EASE_OUT_EXPO },
});

export default function Hero() {
  return (
    <section className="grid items-center gap-12 pt-2 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pt-8">
      <div>
        <motion.p {...enter(0)} className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-sm font-medium text-brand-700 shadow-soft backdrop-blur">
          {/* little "live" dot */}
          <span aria-hidden="true" className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-brand-500 opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600" />
          </span>
          Free blood donor matching in Lahore
        </motion.p>

        {/* Each line slides up from behind a mask */}
        <motion.h1
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}
          className="mt-6 text-5xl font-bold leading-[0.95] tracking-tight text-gray-900 sm:text-7xl"
        >
          <MaskedLine>Every drop</MaskedLine>
          <MaskedLine className="text-gradient">counts.</MaskedLine>
        </motion.h1>

        <motion.p {...enter(0.35)} className="mt-6 max-w-xl text-lg leading-relaxed text-gray-600">
          HemoMatch connects people who urgently need blood with compatible, eligible donors nearby.
          Fast, free, and private by design.
        </motion.p>

        <motion.div {...enter(0.45)} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" to="/register?role=donor" icon={HeartHandshake} iconRight={ArrowRight}>Become a donor</Button>
          <Button size="lg" variant="secondary" to="/register?role=requester" icon={Hospital}>I need blood</Button>
        </motion.div>

        <motion.p {...enter(0.55)} className="mt-4 text-sm text-gray-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-700 underline-offset-4 hover:underline">Log in</Link>
        </motion.p>

        <motion.ul {...enter(0.65)} className="mt-10 grid gap-3 sm:grid-cols-3">
          {TRUST.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-2 text-sm text-gray-600">
              <Icon size={18} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
              {text}
            </li>
          ))}
        </motion.ul>
      </div>

      <HeroVisual />
    </section>
  );
}

function MaskedLine({ children, className = '' }) {
  return (
    <span className="block overflow-hidden pb-[0.1em]">
      <motion.span
        className={`block ${className}`}
        variants={{ hidden: { y: '105%' }, show: { y: 0, transition: { duration: 0.9, ease: EASE_OUT_EXPO } } }}
      >
        {children}
      </motion.span>
    </span>
  );
}
