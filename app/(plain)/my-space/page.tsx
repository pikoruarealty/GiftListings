import type { Metadata } from 'next';
import { BackHeader } from '@/components/layout/back-header';
import { MyEnquiries } from '@/components/my-space/my-enquiries';
import { RecentlyViewed } from '@/components/my-space/recently-viewed';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';

export const metadata: Metadata = { title: 'My space', robots: { index: false, follow: false } };

export default function MySpacePage() {
  return (
    <>
      <BackHeader title="My space" backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-2xl px-lg py-lg lg:px-8 lg:py-xl">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">My space</h1>
        <RecentlyViewed />
        <MyEnquiries />
        <section aria-labelledby="preferences-title" className="flex flex-col gap-md">
          <h2 id="preferences-title" className="text-headline-md">
            Preferences
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-md">
            <p className="text-body-md text-on-surface">Area unit</p>
            <AreaUnitToggle />
          </div>
        </section>
      </div>
    </>
  );
}
