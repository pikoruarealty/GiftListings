import type { Metadata } from 'next';
import { BackHeader } from '@/components/layout/back-header';
import { MyEnquiries } from '@/components/my-space/my-enquiries';
import { RecentlyViewed } from '@/components/my-space/recently-viewed';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('My space'), robots: { index: false, follow: false } };
}

export default async function MySpacePage() {
  const t = await getT();
  return (
    <>
      <BackHeader title={t('My space')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2xl px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-10 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">{t('My space')}</h1>
        <RecentlyViewed />
        <MyEnquiries />
        <section aria-labelledby="preferences-title" className="flex flex-col gap-md">
          <h2 id="preferences-title" className="text-headline-md">
            {t('Preferences')}
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-md">
            <p className="text-body-md text-on-surface">{t('Area unit')}</p>
            <AreaUnitToggle />
          </div>
        </section>
      </div>
    </>
  );
}
