import type { Metadata } from 'next';
import { TabHeader } from '@/components/layout/tab-header';
import { SavedList } from '@/components/saved/saved-list';
import { RecentSearches } from '@/components/search/recent-searches';
import { alertChannels } from '@/lib/alerts/config';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('Saved projects'), robots: { index: false, follow: false } };
}

export default async function SavedPage() {
  const t = await getT();
  return (
    <>
      <TabHeader title={t('Saved')} />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-md px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">{t('Saved')}</h1>
        <SavedList />
        <RecentSearches channels={alertChannels()} />
      </div>
    </>
  );
}
