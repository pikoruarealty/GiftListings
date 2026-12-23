import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ActionForm, Tick } from '@/components/admin/form';
import { applyReadingAction } from '@/data/admin/actions';
import { getProject } from '@/data/admin/projects';
import { latestReading } from '@/data/admin/reading';
import { requireAdmin } from '@/data/auth/session';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';

export const metadata = { title: 'What the brochure says' };

function Part({
  name,
  title,
  children,
}: {
  name: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-xs border-b border-outline-variant pb-md">
      <Tick name={name} label={`Use this ${title}`} />
      <div className="text-body-md text-on-surface">{children}</div>
    </section>
  );
}

export default async function ReadingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [found, reading] = await Promise.all([getProject(id), latestReading(id)]);
  if (!found) notFound();

  return (
    <>
      <Link
        href={`/admin/projects/${id}`}
        className="inline-flex items-center gap-xs text-label-lg text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to {found.project.name}
      </Link>
      <h1 className="text-headline-lg text-on-surface">What the brochure says</h1>
      {!reading ? (
        <p className="text-body-md text-on-surface-variant">
          Nothing has been read yet. Use &quot;Read with AI&quot; on the brochure&apos;s pages.
        </p>
      ) : (
        <>
          <p className="max-w-[40rem] text-body-md text-on-surface-variant">
            Read by {reading.model}. It can be wrong: check each part against the brochure and
            GujRERA before using it. Unit types are added beside the ones already there.
          </p>
          <ActionForm action={applyReadingAction.bind(null, id)} submit="Copy the ticked parts">
            {reading.overview ? (
              <Part name="overview" title="overview">
                {reading.overview}
              </Part>
            ) : null}
            {reading.highlights.length ? (
              <Part name="highlights" title="list of highlights">
                {reading.highlights.join(' · ')}
              </Part>
            ) : null}
            {reading.amenities.length ? (
              <Part name="amenities" title="list of amenities">
                {reading.amenities.join(' · ')}
              </Part>
            ) : null}
            {reading.specifications.length ? (
              <Part name="specifications" title="specification">
                {reading.specifications.map((g) => (
                  <p key={g.title}>
                    <strong>{g.title}:</strong> {g.lines.join('; ')}
                  </p>
                ))}
              </Part>
            ) : null}
            {reading.units.map((u, i) => (
              <Tick
                key={`${u.label}-${i}`}
                name="unit"
                value={i}
                label={`${u.label}: ${UNIT_KIND_LABEL[u.unitKind]}, ${u.carpetSqft} sq ft carpet${u.superBuiltUpSqft ? `, ${u.superBuiltUpSqft} super built-up` : ''}`}
              />
            ))}
          </ActionForm>
        </>
      )}
    </>
  );
}
