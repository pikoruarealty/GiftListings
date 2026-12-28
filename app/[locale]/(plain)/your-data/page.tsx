import type { Metadata } from 'next';
import { Link } from '@/i18n/navigation';
import { BackHeader } from '@/components/layout/back-header';
import { YourData } from '@/components/privacy/your-data';
import { PRIVACY, TO_BE_PUBLISHED } from '@/lib/config/privacy';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Your data',
    description: 'See, correct or delete your data, withdraw consent or raise a complaint.',
    path: '/your-data',
  });

export default async function YourDataPage() {
  const t = await getT();
  return (
    <>
      <BackHeader title={t('Your data')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2xl px-5 pt-lg pb-16 *:max-w-[720px] lg:px-8 lg:pt-10 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Your data')}
        </h1>
        <YourData />
        <section aria-labelledby="who" className="flex flex-col gap-xs">
          <h2 id="who" className="text-title-lg text-on-surface">
            {t('Who answers')}
          </h2>
          <p className="text-body-md text-on-surface-variant">
            {PRIVACY.controller}. {t('Privacy and grievance contact:')}{' '}
            {[PRIVACY.contactPerson, PRIVACY.email].filter(Boolean).join(', ') ||
              t(TO_BE_PUBLISHED)}
            .{' '}
            {t(
              'If we do not resolve your complaint, you may take it to the Data Protection Board of India.',
            )}{' '}
            <Link href="/legal/privacy" className="text-primary underline">
              {t('Privacy policy')}
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
