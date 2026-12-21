import type { Metadata } from 'next';
import Link from 'next/link';
import { getBlockRepository } from '@/data';
import { SectionBand } from '@/components/ui/section-band';
import { pageMetadata } from '@/lib/seo/metadata';
import { pluralise } from '@/lib/format';

export const metadata: Metadata = pageMetadata({
  title: 'Blocks and zones in GIFT City',
  description:
    'Explore GIFT City by block and zone: how many residential and commercial projects each block has.',
  path: '/blocks',
});

// Phase 1 scaffold. The block and zone map arrives in Phase 2C.
export default async function BlocksPage() {
  const blocks = await getBlockRepository().listBlocks('residential');
  return (
    <SectionBand tone="white">
      <h1 className="text-headline-lg text-on-surface">Blocks and zones</h1>
      <ul className="grid gap-sm lg:grid-cols-4 sm:grid-cols-2">
        {blocks.map((b) => (
          <li key={b.id}>
            <Link
              href={`/blocks/${b.slug}`}
              className="flex min-h-[44px] flex-col rounded-lg border border-outline-variant p-md hover:border-primary"
            >
              <span className="text-title-lg text-on-surface">{b.name}</span>
              <span className="text-body-sm text-on-surface-variant">
                {pluralise(b.projectCount, 'project')}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionBand>
  );
}
