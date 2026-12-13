import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { MESSAGE_STYLES } from './Alert';

const ToastContext = createContext(null);
const TOAST_DURATION_MS = 4000; // keep in sync with --animate-toast-progress in index.css
let nextId = 1;

const PROGRESS_COLORS = { success: 'bg-green-500', error: 'bg-brand-500', info: 'bg-blue-500' };

/**
 * Short pop-up messages that slide in and disappear by themselves.
 * Wrap the app in <ToastProvider>, then in any component:
 *   const toast = useToast();
 *   toast.success('Request posted');   // also toast.error(...) and toast.info(...)
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((variant, message) => {
    const id = nextId++;
    setToasts((current) => [...current, { id, variant, message }]);
    setTimeout(() => dismiss(id), TOAST_DURATION_MS);
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (message) => show('success', message),
    error: (message) => show('error', message),
    info: (message) => show('info', message),
  }), [show]);

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Always rendered so screen readers announce new toasts. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <ToastItem key={t.id} {...t} onClose={() => dismiss(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ variant, message, onClose }) {
  const { icon: Icon, iconColor } = MESSAGE_STYLES[variant];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.95, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
      className="pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200/80 bg-white/95 shadow-lift backdrop-blur"
    >
      <div className="flex items-start gap-3 p-4 text-sm text-gray-800">
        <Icon size={20} className={`shrink-0 ${iconColor}`} aria-hidden="true" />
        <p className="min-w-0 flex-1">{message}</p>
        <button type="button" onClick={onClose} className="shrink-0 rounded p-0.5 text-gray-500 hover:text-gray-700" aria-label="Dismiss">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {/* Shrinking bar showing how long the toast stays */}
      <div aria-hidden="true" className={`h-0.5 origin-left animate-toast-progress ${PROGRESS_COLORS[variant]}`} />
    </motion.div>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
