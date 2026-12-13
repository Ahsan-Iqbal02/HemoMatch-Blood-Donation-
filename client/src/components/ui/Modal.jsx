import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * A dialog box over the page, built on the browser's own <dialog> element — which gives us
 * keyboard focus trapping and "Esc to close" for free.
 *   <Modal open={open} onClose={() => setOpen(false)} title="Mark as fulfilled"
 *     footer={<Button onClick={save}>Confirm</Button>}>…</Modal>
 */
export default function Modal({ open, onClose, title, description, footer, children }) {
  const ref = useRef(null);
  const titleId = useId();

  // Open/close the real <dialog> when the `open` prop changes.
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose} // fires on Esc too
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-gray-200 bg-white p-0 text-gray-900 shadow-lift backdrop:bg-ink/50 backdrop:backdrop-blur-sm open:animate-modal-in"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-semibold tracking-tight">{title}</h2>
            {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-brand-600">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4">{footer}</div>}
    </dialog>
  );
}
