import type { Metadata } from 'next';
import { getProjectRepository } from '@/data';
import { pageMetadata } from '@/lib/seo/metadata';
import { ProjectCard } from '@/components/ui/project-card';
import { SectionBand, SectionHeading } from '@/components/ui/section-band';
import { JsonLd } from '@/components/seo/json-ld';
import { siteJsonLd } from '@/lib/seo/jsonld';
import { parseMode } from '@/lib/rules';

export const metadata: Metadata = pageMetadata({
  title: 'GIFT City property listings',
  description: 'Browse residential and commercial projects across GIFT City, Gandhinagar.',
  path: '/',
});

// Phase 1 scaffold: proves layout + data wiring. The real Home is built in Phase 2A.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const mode = parseMode((await searchParams).mode);
  const launches = await getProjectRepository().listNewLaunches(mode, 4);
  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <SectionBand tone="white">
        <h1 className="text-headline-lg text-on-surface">GIFT City properties</h1>
        <p className="text-body-md text-on-surface-variant">
          Browse {mode} projects across GIFT City, Gandhinagar.
        </p>
      </SectionBand>
      <SectionBand>
        <SectionHeading title="New launches" href={`/listings?mode=${mode}`} />
        <div className="grid gap-md lg:grid-cols-3">
          {launches.map((p, i) => (
            <ProjectCard key={p.id} project={p} mode={mode} priority={i === 0} />
          ))}
        </div>
      </SectionBand>
    </>
  );
}
