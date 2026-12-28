import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { AlertControls } from '@/components/alerts/alert-controls';
import { BackHeader } from '@/components/layout/back-header';
import { ProjectLink } from '@/components/ui/project-link';
import { confirmFollowAction, stopFollowAction } from '@/data/follow-actions';
import { readFollow } from '@/data/follows/page';
import { TOPIC_NAME } from '@/lib/updates/message';
import { getT } from '@/i18n/server';

/** A private page, reached only by the link sent to the person who follows. */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('Your updates'), robots: { index: false, follow: false } };
}

export default async function FollowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const follow = await readFollow(id);
  if (!follow) notFound();
  const t = await getT();

  return (
    <>
      <BackHeader title={t('Your updates')} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Your updates')}
        </h1>
        <p className="mt-sm text-title-lg text-on-surface">
          {follow.published ? (
            <ProjectLink slug={follow.slug} className="text-primary underline">
              {follow.project}
            </ProjectLink>
          ) : (
            follow.project
          )}
        </p>
        <p className="mt-xs text-body-md text-on-surface-variant">
          {follow.topics.map((topic) => t(TOPIC_NAME[topic])).join(', ')}
        </p>
        <AlertControls
          id={id}
          waiting={follow.waiting}
          confirmed={follow.confirmed}
          stopped={follow.stopped}
          confirm={confirmFollowAction}
          stop={stopFollowAction}
          words={{
            state: follow.waiting
              ? t('Confirm it to start the updates.')
              : follow.stopped
                ? t('These updates are off.')
                : t('These updates are on. We write only when there is something new.'),
            confirm: t('Confirm the updates'),
            stop: t('Stop these updates'),
          }}
        />
      </div>
    </>
  );
}
