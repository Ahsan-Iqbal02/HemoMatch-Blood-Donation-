import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

// Shared by Alert and Toast so both use the same colours and icons.
export const MESSAGE_STYLES = {
  info: { icon: Info, box: 'border-blue-200 bg-blue-50 text-blue-800', iconColor: 'text-blue-600' },
  success: { icon: CircleCheck, box: 'border-green-200 bg-green-50 text-green-800', iconColor: 'text-green-600' },
  warning: { icon: TriangleAlert, box: 'border-amber-200 bg-amber-50 text-amber-900', iconColor: 'text-amber-600' },
  error: { icon: CircleAlert, box: 'border-brand-200 bg-brand-50 text-brand-800', iconColor: 'text-brand-600' },
};

/**
 * Message box that stays on the page.
 *   <Alert variant="error">Incorrect email or password.</Alert>
 *   <Alert variant="warning" title="Waiting period">You can donate again on …</Alert>
 */
export default function Alert({ variant = 'info', title, onClose, className = '', children }) {
  const { icon: Icon, box, iconColor } = MESSAGE_STYLES[variant];

  return (
    <div role={variant === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-2xl border p-4 text-sm ${box} ${className}`}>
      <Icon size={20} className={`shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100" aria-label="Dismiss">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
