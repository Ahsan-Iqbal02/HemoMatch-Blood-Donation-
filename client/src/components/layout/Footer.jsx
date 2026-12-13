import { Link } from 'react-router-dom';
import Logo from './Logo';

const LINKS = [
  { to: '/register?role=donor', label: 'Become a donor' },
  { to: '/register?role=requester', label: 'Request blood' },
  { to: '/login', label: 'Log in' },
];

// Dark footer with a giant, faint wordmark.
export default function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-ink text-gray-400 print:hidden">
      {/* thin glowing line along the top */}
      <div aria-hidden="true" className="h-px bg-linear-to-r from-transparent via-brand-500/70 to-transparent" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-14 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            HemoMatch connects people who urgently need blood with compatible, eligible donors nearby.
            Every drop counts.
          </p>
        </div>

        <nav aria-labelledby="footer-get-started">
          <h2 id="footer-get-started" className="text-sm font-semibold text-white">Get started</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="transition-colors hover:text-white">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold text-white">The project</h2>
          <p className="mt-4 text-sm leading-relaxed">
            Web Development &amp; Design project, Superior University Lahore.
          </p>
        </div>
      </div>

      {/* Giant faint wordmark */}
      {/* 15vw keeps the whole word on screen at any width */}
      <p aria-hidden="true" className="pointer-events-none select-none whitespace-nowrap text-center font-display text-[15vw] font-bold leading-[0.85] tracking-tighter text-white/[0.04]">
        HemoMatch
      </p>

      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs sm:px-6">
          © {new Date().getFullYear()} HemoMatch · Every drop counts.
        </p>
      </div>
    </footer>
  );
}
