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
  const repo = getBlockRepository();
  const [residential, commercial] = await Promise.all([
    repo.listBlocks('residential'),
    repo.listBlocks('commercial'),
  ]);
  const counted = await Promise.all(
    residential.map(async (b) => {
      const lists = await Promise.all(
        (['residential', 'commercial'] as const).map((mode) => repo.listProjects(b.id, mode)),
      );
      return { ...b, projectCount: new Set(lists.flat().map((p) => p.id)).size };
    }),
  );
  const blocks = counted.filter((b) => b.projectCount > 0);
  const commercialOnly = new Set(
    commercial
      .filter((c) => !residential.some((r) => r.id === c.id && r.projectCount > 0))
      .map((c) => c.id),
  );
  return (
    <SectionBand tone="white">
      <h1 className="text-headline-lg text-on-surface">Blocks and zones</h1>
      <ul className="grid gap-sm sm:grid-cols-2 lg:grid-cols-4">
        {blocks.map((b) => (
          <li key={b.id}>
            <Link
              href={`/blocks/${b.slug}${commercialOnly.has(b.id) ? '?mode=commercial' : ''}`}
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
