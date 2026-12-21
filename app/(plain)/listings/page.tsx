import type { Metadata } from 'next';
import { getProjectRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { ProjectCard } from '@/components/ui/project-card';
import { EmptyState } from '@/components/ui/empty-state';
import { parseMode } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Projects in GIFT City',
  description: 'Residential and commercial projects across GIFT City, Gandhinagar.',
  path: '/listings',
});

// Phase 1 scaffold. Filters, sorting, loading and empty states arrive in Phase 2A.
export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const mode = parseMode(sp.mode);
  const { items } = await getProjectRepository().list({ mode, text: sp.q, pageSize: 24 });
  return (
    <>
      <BackHeader title="Listings" backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-xl lg:px-8">
        <h1 className="hidden text-headline-lg text-on-surface lg:block">Projects in GIFT City</h1>
        {items.length === 0 ? (
          <EmptyState
            title="No projects found"
            description="Try a different search or clear the filters."
          />
        ) : (
          <div className="mt-lg grid gap-md lg:grid-cols-3 sm:grid-cols-2">
            {items.map((p) => (
              <ProjectCard key={p.id} project={p} mode={mode} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
