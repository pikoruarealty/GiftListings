import type { Metadata } from 'next';
import { SavedPreview } from './saved-preview';

export const metadata: Metadata = {
  title: 'Saved projects',
  robots: { index: false, follow: false },
};

// Phase 1 scaffold. The Saved screen is built in Phase 2C.
export default function SavedPage() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-lg py-xl lg:px-8">
      <h1 className="text-headline-lg text-on-surface">Saved</h1>
      <SavedPreview />
    </div>
  );
}
