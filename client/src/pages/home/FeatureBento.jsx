import { motion } from 'motion/react';
import { BellRing, CalendarClock, CircleCheck, Lock, LockOpen, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { Reveal, EASE_OUT_EXPO } from '../../components/motion';
import { BloodGroupBadge, IconTile } from '../../components/ui';
import SectionHeading from './SectionHeading';

// A "bento box" grid: four feature cards of different sizes, each with a small live illustration.
export default function FeatureBento() {
  return (
    <section aria-labelledby="features-title">
      <SectionHeading
        id="features-title"
        eyebrow="Why HemoMatch"
        title="Built for urgent, safe donations"
        text="Every part of HemoMatch is designed around one moment: someone needs blood, now."
      />
      <div className="mt-14 grid gap-4 md:grid-cols-6">
        <BentoCard className="md:col-span-4" delay={0} icon={ShieldCheck} title="Privacy first" visual={<PrivacyVisual />}
          text="A donor's phone number and email stay hidden until they accept your request. Before that, you only see a first name, blood group and distance." />
        <BentoCard className="md:col-span-2" delay={0.08} icon={MapPin} title="Nearest donors first" visual={<RadarVisual />}
          text="Matching starts at the hospital and works outwards." />
        <BentoCard className="md:col-span-2" delay={0} icon={CalendarClock} title="A safe 6-month gap" visual={<GapRingVisual />}
          text="After donating, a donor is paused until it is safe to give again." />
        <BentoCard className="md:col-span-4" delay={0.08} icon={BellRing} title="Alerts in seconds" visual={<AlertsVisual />}
          text="Compatible donors nearby get an email and an in-app alert the moment a request is posted." />
      </div>
    </section>
  );
}

function BentoCard({ className, delay, icon, title, text, visual }) {
  return (
    <Reveal
      delay={delay}
      className={`group flex flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-soft transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lift ${className}`}
    >
      {/* Illustration area (decorative) */}
      <div aria-hidden="true" className="relative flex h-52 items-center justify-center overflow-hidden bg-linear-to-br from-brand-50 via-white to-gray-50">
        <div className="absolute inset-0 bg-dots opacity-70" />
        <div className="relative flex w-full justify-center px-6">{visual}</div>
      </div>
      <div className="flex flex-1 gap-4 p-6">
        <IconTile icon={icon} size="sm" />
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-gray-600">{text}</p>
        </div>
      </div>
    </Reveal>
  );
}

// A donor card whose contact details are blurred until "accepted" (hover the card to see).
function PrivacyVisual() {
  return (
    <div className="w-full max-w-72 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-lift">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient font-semibold text-white">A</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">Ayesha</p>
          <p className="text-xs text-gray-500">1.8 km away</p>
        </div>
        <BloodGroupBadge group="O-" size="sm" />
      </div>
      <div className="mt-4 space-y-2 text-sm">
        {['03XX XXX XXXX', 'ayesha@example.com'].map((value) => (
          <div key={value} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
            <span className="text-gray-700 blur-[5px] transition duration-500 group-hover:blur-none">{value}</span>
            <Lock size={14} className="text-gray-500 transition duration-300 group-hover:hidden" />
            <LockOpen size={14} className="hidden text-green-600 group-hover:block" />
          </div>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-gray-500 transition-colors group-hover:text-green-700">
        <CircleCheck size={14} /> Shared only after accepting
      </p>
    </div>
  );
}

// A radar sweeping around the hospital, finding donors.
function RadarVisual() {
  const donors = [
    { left: '68%', top: '30%' },
    { left: '26%', top: '62%' },
    { left: '74%', top: '70%' },
  ];
  return (
    <div className="relative h-40 w-40">
      {[0, 1, 2].map((ring) => (
        <span key={ring} className="absolute rounded-full border border-brand-200" style={{ inset: `${ring * 18}%` }} />
      ))}
      <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgb(244_63_94/0.35),transparent_28%)] motion-safe:animate-radar" />
      <span className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-gradient text-white shadow-glow">
        <MapPin size={14} />
      </span>
      {donors.map((d, i) => (
        <span key={i} className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2" style={d}>
          <span className="absolute inset-0 rounded-full bg-brand-500 opacity-60 motion-safe:animate-ping" style={{ animationDelay: `${i * 0.6}s` }} />
          <span className="absolute inset-0 rounded-full bg-brand-600" />
        </span>
      ))}
    </div>
  );
}

// A ring that fills up as the waiting period passes.
function GapRingVisual() {
  const radius = 54;
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="var(--color-brand-100)" strokeWidth="10" />
        <motion.circle
          cx="64" cy="64" r={radius} fill="none" stroke="var(--color-brand-600)" strokeWidth="10" strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 0.67 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: EASE_OUT_EXPO, delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-bold text-gray-900">60</span>
        <span className="text-xs text-gray-500">days left</span>
      </div>
    </div>
  );
}

// Alerts landing one after another.
function AlertsVisual() {
  const alerts = [
    { name: 'Bilal', km: '1.2 km', status: 'Email sent', done: false },
    { name: 'Sana', km: '3.4 km', status: 'Email sent', done: false },
    { name: 'Usman', km: '6.1 km', status: 'Accepted', done: true },
  ];
  return (
    <ul className="w-full max-w-80 space-y-2">
      {alerts.map((a, i) => (
        <motion.li
          key={a.name}
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 + i * 0.25, ease: EASE_OUT_EXPO }}
          className="flex items-center gap-3 rounded-xl border border-gray-200/80 bg-white px-3 py-2.5 shadow-soft"
        >
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${a.done ? 'bg-green-500 text-white' : 'bg-brand-50 text-brand-600'}`}>
            {a.done ? <CircleCheck size={16} /> : <Mail size={16} />}
          </span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-semibold text-gray-900">{a.name}</span>
            <span className="text-gray-500"> · O− · {a.km}</span>
          </span>
          <span className={`text-xs font-semibold ${a.done ? 'text-green-700' : 'text-gray-500'}`}>{a.status}</span>
        </motion.li>
      ))}
    </ul>
  );
}
