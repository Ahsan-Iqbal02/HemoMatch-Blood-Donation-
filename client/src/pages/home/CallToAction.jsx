import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button, GlossyDrop } from '../../components/ui';
import { Reveal } from '../../components/motion';

// The big red "join us" card at the end of the home page.
export default function CallToAction() {
  return (
    <Reveal>
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-brand-gradient px-6 py-16 text-center text-white shadow-glow sm:px-12 sm:py-20">
        {/* Decorative: dark moving glows, rings and two floating drops */}
        <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-20 -z-10 h-80 w-80 rounded-full bg-brand-950/40 blur-3xl motion-safe:animate-blob" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-16 -z-10 h-96 w-96 rounded-full bg-brand-900/50 blur-3xl motion-safe:animate-blob [animation-delay:-8s]" />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[38rem] w-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute left-6 top-8 hidden w-16 rotate-[-14deg] opacity-80 motion-safe:animate-float sm:block">
          <GlossyDrop className="w-full" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute bottom-8 right-8 hidden w-10 rotate-12 opacity-70 motion-safe:animate-float [animation-delay:-2s] sm:block">
          <GlossyDrop className="w-full" />
        </div>

        <h2 className="text-4xl font-semibold tracking-tight sm:text-6xl">Ready to save a life?</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-white">
          Join as a donor in under two minutes. You choose when you're available, and your contact details stay
          private until you accept a request.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button size="lg" variant="light" to="/register?role=donor" iconRight={ArrowRight}>Become a donor</Button>
          <Link
            to="/register?role=requester"
            className="rounded-full px-4 py-2 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Need blood? Post a request
          </Link>
        </div>
      </section>
    </Reveal>
  );
}
