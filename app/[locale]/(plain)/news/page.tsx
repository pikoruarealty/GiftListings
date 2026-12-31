import type { Metadata } from 'next';
import { NewsPage } from '@/components/news/news-page';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City news',
    description: 'Headlines about GIFT City, Gandhinagar, each with its source and date.',
    path: '/news',
  });

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <NewsPage part="news" page={(await searchParams).page} />;
}
