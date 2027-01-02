import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AlertControls } from '@/components/alerts/alert-controls';
import { BackHeader } from '@/components/layout/back-header';
import { confirmSubscriptionAction, stopSubscriptionAction } from '@/data/newsletter-actions';
import { readSubscription } from '@/data/newsletter/page';
import { getT } from '@/i18n/server';

/** A private page, reached only by the link sent to the person who asked. */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('Your newsletter'), robots: { index: false, follow: false } };
}

export default async function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const subscription = await readSubscription(id);
  if (!subscription) notFound();
  const { confirmed, stopped } = subscription;
  const waiting = !confirmed && !stopped;
  const t = await getT();

  return (
    <>
      <BackHeader title={t('Your newsletter')} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Your newsletter')}
        </h1>
        <AlertControls
          id={id}
          waiting={waiting}
          confirmed={confirmed}
          stopped={stopped}
          confirm={confirmSubscriptionAction}
          stop={stopSubscriptionAction}
          words={{
            state: stopped
              ? t('The newsletter is off.')
              : waiting
                ? t('Confirm it to start the newsletter.')
                : t('You will get the newsletter when there is something new.'),
            confirm: t('Confirm the newsletter'),
            stop: t('Stop the newsletter'),
          }}
        />
      </div>
    </>
  );
}
