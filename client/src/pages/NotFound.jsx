import { House } from 'lucide-react';
import { Button, GlossyDrop } from '../components/ui';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-10 text-center">
      <div aria-hidden="true" className="w-24 motion-safe:animate-float">
        <GlossyDrop className="w-full drop-shadow-[0_24px_30px_rgb(190_18_60/0.3)]" />
      </div>
      <p aria-hidden="true" className="mt-4 font-display text-8xl font-bold tracking-tighter text-gradient sm:text-9xl">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">Page not found</h1>
      <p className="mt-2 text-gray-600">The page you're looking for doesn't exist or has moved.</p>
      <div className="mt-8">
        <Button to="/" icon={House}>Go home</Button>
      </div>
    </div>
  );
}
