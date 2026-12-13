import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ClipboardList, ClipboardPlus, Flag, LayoutDashboard, Settings, Users, LogOut, Menu, ShieldCheck, UserRound, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLiveUpdates } from '../../context/SocketContext';
import { Button, useToast } from '../ui';
import { EASE_OUT_EXPO, SOFT_SPRING } from '../motion/easing';
import { ROLE_LABELS } from '../../utils/constants';
import Logo from './Logo';

// Navbar links for each role. When a phase adds a page, add its link here.
const NAV_LINKS = {
  donor: [
    { to: '/donor', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/donor/profile', label: 'My profile', icon: UserRound },
  ],
  requester: [
    { to: '/requester', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/requester/requests/new', label: 'Post a request', icon: ClipboardPlus },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/requests', label: 'Requests', icon: ClipboardList },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/reports', label: 'Reports', icon: Flag },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Close the mobile menu whenever the page changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // The bar becomes more solid once the page is scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    toast.info('You have been logged out.');
    navigate('/login');
  }

  const links = user ? NAV_LINKS[user.role] : [];

  return (
    <header className="sticky top-0 z-40 px-2 pt-3 sm:px-6 print:hidden">
      <nav
        aria-label="Main"
        className={`mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 rounded-2xl border px-3 transition-all duration-300 sm:px-4 ${
          scrolled || menuOpen
            ? 'border-gray-200/80 bg-white/85 shadow-soft backdrop-blur-xl'
            : 'border-transparent bg-white/50 backdrop-blur-md'
        }`}
      >
        <div className="flex items-center gap-6">
          <Link to="/" aria-label="HemoMatch home" className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600">
            <Logo />
          </Link>
          <div className="hidden items-center gap-1 lg:flex">
            {links.map((link) => <NavItem key={link.to} {...link} pillId="nav-pill-desktop" />)}
          </div>
        </div>

        {user ? (
          <>
            {/* Desktop: user + logout */}
            <div className="hidden items-center gap-4 lg:flex">
              <UserChip user={user} />
              <Button variant="secondary" size="sm" icon={LogOut} onClick={handleLogout}>Log out</Button>
            </div>

            {/* Mobile: menu button */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-xl p-2 text-gray-700 transition hover:bg-gray-900/5 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </>
        ) : (
          // Guests have no menu links, so the buttons fit on every screen size.
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" to="/login">Log in</Button>
            <Button size="sm" to="/register">Register</Button>
          </div>
        )}
      </nav>

      {/* Mobile menu: slides down below the bar */}
      <AnimatePresence>
        {user && menuOpen && (
          <motion.nav
            id="mobile-menu"
            aria-label="Main menu"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
            className="mx-auto mt-2 max-w-6xl space-y-1 rounded-2xl border border-gray-200/80 bg-white/95 p-3 shadow-lift backdrop-blur-xl lg:hidden"
          >
            {/* onClick closes the menu even when the link is the page you're already on. */}
            {links.map((link) => (
              <NavItem key={link.to} {...link} pillId="nav-pill-mobile" onClick={() => setMenuOpen(false)} />
            ))}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
              <UserChip user={user} />
              <Button variant="secondary" size="sm" icon={LogOut} onClick={handleLogout}>Log out</Button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

// A nav link. The active one gets a pill that glides from link to link (shared layoutId).
function NavItem({ to, label, icon: Icon, onClick, pillId }) {
  return (
    <NavLink
      to={to}
      end
      onClick={onClick}
      className={({ isActive }) =>
        `relative flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
          isActive ? 'text-brand-700' : 'text-gray-600 hover:text-gray-900'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={pillId}
              transition={SOFT_SPRING}
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-brand-50 ring-1 ring-brand-100"
            />
          )}
          <Icon size={18} aria-hidden="true" className="relative" />
          <span className="relative">{label}</span>
        </>
      )}
    </NavLink>
  );
}

// Avatar initial + first name + role. A green dot on the avatar = live updates are connected.
function UserChip({ user }) {
  const { connected } = useLiveUpdates();
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gradient font-semibold text-white shadow-glow">
        <span aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
        {connected && (
          <span title="Live updates on" className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-green-500">
            <span className="sr-only">Live updates on</span>
          </span>
        )}
      </span>
      <div className="min-w-0 leading-tight">
        <p className="flex items-center gap-1 truncate text-sm font-semibold text-gray-900">
          {user.name.split(' ')[0]}
          {user.isVerified && <ShieldCheck size={14} className="shrink-0 text-blue-600" aria-label="Verified" />}
        </p>
        <p className="text-xs text-gray-500">{ROLE_LABELS[user.role]}</p>
      </div>
    </div>
  );
}
