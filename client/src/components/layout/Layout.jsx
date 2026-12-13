import Navbar from './Navbar';
import Footer from './Footer';
import PageTransition from '../motion/PageTransition';

// Wraps every page: navbar on top, the page in the middle (fading between pages), footer at the bottom.
export default function Layout() {
  return (
    // overflow-x-clip: decorative shapes may poke past the edges, but never cause sideways scrolling
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      {/* Soft rose glow and dot grid behind the top of every page */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-160">
        <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_0%,rgb(244_63_94/0.13),transparent)]" />
        <div className="absolute inset-0 bg-dots mask-[linear-gradient(to_bottom,black,transparent_75%)]" />
      </div>

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-lg"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 focus:outline-none sm:px-6 sm:py-10">
        <PageTransition />
      </main>
      <Footer />
    </div>
  );
}
