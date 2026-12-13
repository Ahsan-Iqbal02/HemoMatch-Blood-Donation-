import { Suspense, useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { PageSkeleton } from '../ui/Skeleton';
import { EASE_OUT_EXPO } from './easing';

/**
 * Each new page glides in (fade + slide up). Used once, in Layout, in place of <Outlet />.
 *
 * Why only an ENTRANCE animation? Fading the old page OUT would keep it on screen for a moment
 * after the URL changed. During that moment it would still react to app state — e.g. a page that
 * redirects (<Navigate>) would redirect again and again. Entrance-only is snappy and always safe.
 */
export default function PageTransition() {
  const { pathname } = useLocation();
  const outlet = useOutlet();

  // Start each new page at the top. (Braces matter: an effect may only return a cleanup function.)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    // A new `key` for each page makes React create a fresh element, which replays the animation.
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
    >
      {/* Pages are loaded on demand (see App.jsx); show a skeleton until the code arrives. */}
      <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
    </motion.div>
  );
}
