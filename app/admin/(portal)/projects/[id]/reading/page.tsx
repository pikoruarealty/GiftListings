import { notFound } from 'next/navigation';
import { ActionForm, Tick } from '@/components/admin/form';
import { Block, Page, Words } from '@/components/admin/page';
import { applyReadingAction } from '@/data/admin/actions';
import { getProject } from '@/data/admin/projects';
import { latestReading } from '@/data/admin/reading';
import { requireAdmin } from '@/data/auth/session';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';

export const metadata = { title: 'What the brochure says' };

export default async function ReadingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [found, reading] = await Promise.all([getProject(id), latestReading(id)]);
  if (!found) notFound();

  return (
    <Page
      title="What the brochure says"
      lead={
        reading
          ? `Read by ${reading.model}. It can be wrong: check each part against the brochure and GujRERA before using it. Unit types are added beside the ones already there.`
          : 'Nothing has been read yet. Use "Read with AI" on the brochure\'s pages.'
      }
      back={{ href: `/admin/projects/${id}`, label: found.project.name }}
    >
      {reading ? (
        <ActionForm action={applyReadingAction.bind(null, id)} submit="Copy the ticked parts">
          {reading.overview ? (
            <Block>
              <Tick name="overview" label="Use this overview" />
              <Words>{reading.overview}</Words>
            </Block>
          ) : null}
          {reading.highlights.length ? (
            <Block>
              <Tick name="highlights" label="Use this list of highlights" />
              <Words>{reading.highlights.join(' · ')}</Words>
            </Block>
          ) : null}
          {reading.amenities.length ? (
            <Block>
              <Tick name="amenities" label="Use this list of amenities" />
              <Words>{reading.amenities.join(' · ')}</Words>
            </Block>
          ) : null}
          {reading.specifications.length ? (
            <Block>
              <Tick name="specifications" label="Use this specification" />
              {reading.specifications.map((g) => (
                <Words key={g.title}>
                  {g.title}: {g.lines.join('; ')}
                </Words>
              ))}
            </Block>
          ) : null}
          {reading.units.length ? (
            <Block title="Unit types">
              {reading.units.map((u, i) => (
                <Tick
                  key={`${u.label}-${i}`}
                  name={`unit-${i}`}
                  label={`${u.label}: ${UNIT_KIND_LABEL[u.unitKind]}, ${u.carpetSqft} sq ft carpet${u.superBuiltUpSqft ? `, ${u.superBuiltUpSqft} super built-up` : ''}`}
                />
              ))}
            </Block>
          ) : null}
        </ActionForm>
      ) : null}
    </Page>
  );
}
