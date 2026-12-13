import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { BellRing, ClipboardPlus, HeartHandshake, UserPlus } from 'lucide-react';
import { Reveal } from '../../components/motion';
import SectionHeading from './SectionHeading';

const STEPS = [
  { icon: UserPlus, title: 'Create an account', text: 'Sign up as a donor, or as someone who needs blood. It takes a minute.' },
  { icon: ClipboardPlus, title: 'Post a request', text: 'Add the blood group, units, hospital and how urgent it is.' },
  { icon: BellRing, title: 'Nearby donors are alerted', text: 'Only donors who are compatible, eligible and close to the hospital hear about it.' },
  { icon: HeartHandshake, title: 'Connect and donate', text: 'When a donor accepts, you see their contact details and arrange the donation.' },
];

// Four steps joined by a line that fills in as you scroll down the page.
export default function HowItWorks() {
  const stepsRef = useRef(null);
  // 0 → 1 as the steps move from the lower part of the screen to the middle
  const { scrollYProgress } = useScroll({ target: stepsRef, offset: ['start 80%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-28">
      <SectionHeading id="how-it-works-title" eyebrow="How it works" title="From request to donation in four steps" />

      <div ref={stepsRef} className="relative mt-14">
        {/* The line (desktop only): a grey track with a red fill that grows */}
        <div aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-7 hidden h-0.5 rounded-full bg-gray-200 lg:block">
          <motion.div style={{ scaleX: progress }} className="h-full origin-left rounded-full bg-brand-gradient" />
        </div>

        <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 0.1} className="relative flex flex-col items-center text-center">
              <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-lift ring-1 ring-gray-200">
                <Icon size={24} aria-hidden="true" />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-white shadow-glow">
                  {i + 1}
                </span>
              </span>
              <h3 className="mt-5 text-lg font-semibold text-gray-900">{title}</h3>
              <p className="mt-2 max-w-[17rem] text-sm leading-relaxed text-gray-600">{text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
