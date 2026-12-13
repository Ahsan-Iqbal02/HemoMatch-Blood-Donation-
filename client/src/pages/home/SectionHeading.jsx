import { Reveal } from '../../components/motion';

// Centred heading used by the home page sections.
export default function SectionHeading({ id, eyebrow, title, text }) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{eyebrow}</p>
      <h2 id={id} className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 sm:text-5xl">{title}</h2>
      {text && <p className="mt-4 text-lg text-gray-600">{text}</p>}
    </Reveal>
  );
}
