import type { Metadata } from 'next';
import { TabHeader } from '@/components/layout/tab-header';
import { SavedList } from '@/components/saved/saved-list';

export const metadata: Metadata = {
  title: 'Saved projects',
  robots: { index: false, follow: false },
};

export default function SavedPage() {
  return (
    <>
      <TabHeader title="Saved" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-md px-lg py-lg lg:px-8 lg:py-xl">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">Saved</h1>
        <SavedList />
      </div>
    </>
  );
}
