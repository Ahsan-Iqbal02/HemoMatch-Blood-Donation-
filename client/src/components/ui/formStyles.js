// Shared styling helpers for Input, Select and Textarea.

// Classes for the control itself. Horizontal padding is added by each component
// (so an icon can make room on the left without clashing classes).
// - text-base on mobile stops iPhones from zooming in when the field is focused.
// - Focus: a 2px brand border (border + 1px ring) plus a soft glow. The 2px border stays
//   visible even on a field that already has a red error border. outline-hidden keeps an
//   outline for Windows high-contrast mode, where borders and shadows are not drawn.
export function controlClasses(error, extra = '') {
  return [
    'block w-full rounded-xl border bg-white py-3 text-base text-gray-900 shadow-[0_1px_2px_rgb(28_25_23/0.04)] sm:text-sm',
    'placeholder:text-gray-500 transition duration-200 focus:outline-hidden focus:ring-1',
    'focus:shadow-[0_0_0_4px_rgb(225_29_72/0.12)]',
    'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500',
    error
      ? 'border-brand-500 focus:border-brand-700 focus:ring-brand-700'
      : 'border-gray-200 hover:border-gray-300 focus:border-brand-600 focus:ring-brand-600',
    extra,
  ].join(' ');
}

// Links the control to its error or hint text for screen readers.
export function describedBy(id, error, hint) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
