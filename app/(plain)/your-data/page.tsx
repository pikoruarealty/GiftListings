import type { Metadata } from 'next';
import Link from 'next/link';
import { BackHeader } from '@/components/layout/back-header';
import { YourData } from '@/components/privacy/your-data';
import { PRIVACY, TO_BE_PUBLISHED } from '@/lib/config/privacy';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Your data',
  description: 'See, correct or delete your data, withdraw consent or raise a complaint.',
  path: '/your-data',
});

export default function YourDataPage() {
  return (
    <>
      <BackHeader title="Your data" backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-2xl px-lg py-lg lg:px-8 lg:py-xl">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">Your data</h1>
        <YourData />
        <section aria-labelledby="who" className="flex flex-col gap-xs">
          <h2 id="who" className="text-title-lg text-on-surface">
            Who answers
          </h2>
          <p className="text-body-md text-on-surface-variant">
            {PRIVACY.controller}. Privacy and grievance contact:{' '}
            {[PRIVACY.contactPerson, PRIVACY.email].filter(Boolean).join(', ') || TO_BE_PUBLISHED}.
            If we do not resolve your complaint, you may take it to the Data Protection Board of
            India.{' '}
            <Link href="/legal/privacy" className="text-primary underline">
              Privacy policy
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
