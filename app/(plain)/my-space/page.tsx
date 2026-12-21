import type { Metadata } from 'next';
import { BackHeader } from '@/components/layout/back-header';

export const metadata: Metadata = { title: 'My space', robots: { index: false, follow: false } };

// Phase 1 scaffold. Recently viewed, My enquiries (by verified phone) and Preferences: Phase 2C.
export default function MySpacePage() {
  return (
    <>
      <BackHeader title="My space" backHref="/menu" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-xl lg:px-8">
        <h1 className="hidden text-headline-lg text-on-surface lg:block">My space</h1>
        <p className="text-body-md text-on-surface-variant">
          Recently viewed, enquiries and preferences live here.
        </p>
      </div>
    </>
  );
}
