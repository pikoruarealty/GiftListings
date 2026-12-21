import type { Metadata } from 'next';
import { getProjectRepository } from '@/data';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { SectionBand, SectionHeading } from '@/components/ui/section-band';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Search projects',
  description:
    'Search residential and commercial projects across GIFT City by name, block or developer.',
  path: '/search',
});

// Phase 1 scaffold. Search box, recent searches and suggestions arrive in Phase 2A.
export default async function SearchPage() {
  const popular = await getProjectRepository().listPopularSearches('residential');
  return (
    <SectionBand tone="white">
      <h1 className="text-headline-lg text-on-surface">Search</h1>
      <SectionHeading title="Popular searches" as="h2" />
      <ChipRow>
        {popular.map((q) => (
          <ChipLink key={q} href={`/listings?q=${encodeURIComponent(q)}`}>
            {q}
          </ChipLink>
        ))}
      </ChipRow>
    </SectionBand>
  );
}
