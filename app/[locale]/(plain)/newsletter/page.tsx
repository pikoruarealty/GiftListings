import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BackHeader } from '@/components/layout/back-header';
import { SignupForm } from '@/components/newsletter/signup-form';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { getT } from '@/i18n/server';
import { alertChannels } from '@/lib/alerts/config';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City newsletter',
    description: 'GIFT City news and newly listed buildings by email, at most once a fortnight.',
    path: '/newsletter',
  });

export default async function NewsletterPage() {
  // Offered only where email can be sent.
  if (!alertChannels().email) notFound();
  const t = await getT();
  return (
    <>
      <BackHeader title={t('Newsletter')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Newsletter') }]} />
        <div className="flex flex-col gap-xs">
          <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
            {t('GIFT City by email')}
          </h1>
          <p className="text-body-lg text-on-surface-variant">
            {t(
              'News, official announcements, events, articles and newly listed buildings, at most once a fortnight.',
            )}
          </p>
        </div>
        <SignupForm />
      </div>
    </>
  );
}
