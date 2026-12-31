import type { Metadata } from 'next';
import { NewsPage } from '@/components/news/news-page';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City rules and official announcements',
    description: 'Circulars and releases from IFSCA and the government about GIFT City.',
    path: '/news/rules',
  });

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <NewsPage part="rules" page={(await searchParams).page} />;
}
