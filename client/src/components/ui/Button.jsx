import { Link } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';

// Each variant also sets its keyboard focus outline colour: dark gray-900 on light backgrounds,
// white for `light` buttons (they sit on the red gradient, where a dark ring would barely show).
const VARIANTS = {
  primary: 'bg-brand-gradient text-white shadow-glow hover:shadow-[0_16px_36px_-10px_rgb(225_29_72/0.65)] hover:brightness-110 focus-visible:outline-gray-900',
  secondary: 'border border-gray-200 bg-white text-gray-800 shadow-soft hover:border-brand-200 hover:text-brand-700 focus-visible:outline-gray-900',
  danger: 'border border-brand-200 bg-white text-brand-700 hover:border-brand-600 hover:bg-brand-600 hover:text-white focus-visible:outline-gray-900',
  ghost: 'text-gray-600 hover:bg-gray-900/5 hover:text-gray-900 focus-visible:outline-gray-900',
  // For use ON the brand gradient (banners, call-to-action cards)
  light: 'bg-white text-brand-700 shadow-soft hover:bg-brand-50 focus-visible:outline-white',
};

const SIZES = {
  sm: 'h-9 gap-1.5 px-3.5 text-sm',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-13 gap-2 px-7 text-base',
};

const ICON_SIZES = { sm: 16, md: 18, lg: 20 };

/**
 * Button for every action in the app.
 *   <Button onClick={save}>Save</Button>
 *   <Button variant="secondary" icon={LogOut}>Log out</Button>
 *   <Button to="/register" iconRight={ArrowRight}>Register</Button>   ← a router <Link>; the arrow nudges on hover
 *   <Button type="submit" loading={submitting}>Send</Button>
 *   <Button href="https://…">Directions</Button>       ← link to another website, new tab
 * A `to` button that is disabled or loading renders as a disabled <button> so it can't be clicked.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  fullWidth = false,
  to,
  href,
  type = 'button',
  disabled,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'group inline-flex items-center justify-center whitespace-nowrap rounded-full font-semibold',
    // Lifts slightly on hover and presses in on click
    'transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
    // Visible keyboard focus ring (its colour comes from the variant above)
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:pointer-events-none disabled:opacity-60',
    VARIANTS[variant],
    SIZES[size],
    fullWidth ? 'w-full' : '',
    className,
  ].join(' ');

  const iconSize = ICON_SIZES[size];
  const content = (
    <>
      {loading ? (
        <LoaderCircle size={iconSize} className="animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={iconSize} aria-hidden="true" />
      )}
      {children}
      {IconRight && !loading && (
        <IconRight size={iconSize} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />
      )}
    </>
  );

  if (to && !disabled && !loading) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  // `href` = a link to another website (e.g. directions), opened in a new tab.
  if (href && !disabled && !loading) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
        {content}
      </a>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}
