import IconTile from './IconTile';

/**
 * White rounded box for grouping content.
 *   <Card>Just content</Card>
 *   <Card title="My requests" subtitle="Last 30 days" icon={ClipboardList} action={<Button size="sm">New</Button>}>…</Card>
 *   <Card as="li">…</Card>          ← renders an <li> instead of a <section> (e.g. inside a list)
 *   <Card padded={false}>…</Card>   ← no inner padding (e.g. for a full-width table)
 *   <Card interactive>…</Card>      ← lifts on hover (for cards you can click or that invite exploring)
 */
export default function Card({
  as: Tag = 'section',
  title,
  subtitle,
  icon,
  action,
  padded = true,
  interactive = false,
  className = '',
  children,
}) {
  const hasHeader = title || subtitle || icon || action;
  const hover = interactive ? 'transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lift' : '';

  return (
    <Tag className={`rounded-2xl border border-gray-200/80 bg-white shadow-soft ${hover} ${className}`}>
      {hasHeader && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {icon && <IconTile icon={icon} size="sm" />}
            <div className="min-w-0">
              {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
              {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className={padded ? 'p-6' : ''}>{children}</div>
    </Tag>
  );
}
