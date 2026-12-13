import IconTile from './IconTile';

/**
 * Title at the top of every page.
 *   <PageHeader eyebrow="Donor" title="My profile" subtitle="…" actions={<Button>…</Button>} />
 *   <PageHeader title="Welcome back" icon={LogIn} centered />   ← small centred pages
 * eyebrow = the small red label above the title.
 */
export default function PageHeader({ eyebrow, title, subtitle, actions, icon, centered = false }) {
  return (
    <div
      className={
        centered
          ? 'flex flex-col items-center gap-4 text-center'
          : 'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'
      }
    >
      <div className={centered ? 'flex flex-col items-center' : 'min-w-0'}>
        {icon && <div className="mb-4"><IconTile icon={icon} size="lg" tone="solid" /></div>}
        {eyebrow && <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-brand-700">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-gray-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
