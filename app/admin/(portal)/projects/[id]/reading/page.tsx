import { notFound } from 'next/navigation';
import { ActionForm, Tick } from '@/components/admin/form';
import { Block, Page, Words } from '@/components/admin/page';
import { applyReadingAction } from '@/data/admin/actions';
import { getProject } from '@/data/admin/projects';
import { homesBeingRead, latestReading } from '@/data/admin/reading';
import { requireAdmin } from '@/data/auth/session';
import { factRows } from '@/lib/config/project-facts';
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
          ? `Read by ${reading.model}. It can be wrong: check each part against the brochure and GujRERA before using it. A unit type already listed at that size is filled in, not added again. A size that is not carpet area is left out where carpet sizes are already listed.`
          : 'Nothing has been read yet. Use "Read with AI" on the brochure\'s pages.'
      }
      back={{ href: `/admin/projects/${id}`, label: found.project.name }}
    >
      {homesBeingRead(id) ? (
        <Words>
          Homes are still being read, which takes several minutes. Reload this page later.
        </Words>
      ) : null}
      {reading ? (
        <ActionForm action={applyReadingAction.bind(null, id)} submit="Copy the ticked parts">
          {reading.projectName || reading.reraNumbers.length ? (
            <Words>
              The brochure says it is {reading.projectName || 'unnamed'}
              {reading.reraNumbers.length ? `, RERA ${reading.reraNumbers.join(', ')}` : ''}. This
              project is {found.project.name}.
            </Words>
          ) : null}
          {reading.doubts?.length ? (
            <Block title="Check these">
              {reading.doubts.map((d) => (
                <Words key={d}>{d}</Words>
              ))}
            </Block>
          ) : null}
          {factRows(reading.facts, found.project.projectType).length ? (
            <Block>
              <Tick name="facts" label="Use these building facts" defaultChecked />
              <Words>
                {factRows(reading.facts, found.project.projectType)
                  .map((f) => `${f.label}: ${f.value}`)
                  .join(' · ')}
              </Words>
            </Block>
          ) : null}
          {reading.overview ? (
            <Block>
              <Tick
                name="overview"
                label="Replace the description with this one"
                defaultChecked={!found.project.overview}
              />
              <Words>{reading.overview}</Words>
            </Block>
          ) : null}
          {reading.highlights.length ? (
            <Block>
              <Tick name="highlights" label="Use this list of highlights" defaultChecked />
              <Words>{reading.highlights.join(' · ')}</Words>
            </Block>
          ) : null}
          {reading.amenities.length ? (
            <Block>
              <Tick name="amenities" label="Use this list of amenities" defaultChecked />
              <Words>{reading.amenities.join(' · ')}</Words>
            </Block>
          ) : null}
          {reading.specifications.length ? (
            <Block>
              <Tick name="specifications" label="Use this specification" defaultChecked />
              {reading.specifications.map((g) => (
                <Words key={g.title}>
                  {g.title}: {g.lines.join('; ')}
                </Words>
              ))}
            </Block>
          ) : null}
          {reading.floors?.length ? (
            <Words>
              It also says what is on which floor. Review that under the project&apos;s Floor table.
            </Words>
          ) : null}
          {reading.units.length ? (
            <Block title="Unit types">
              {reading.units.map((u, i) => (
                <Tick
                  key={`${u.label}-${i}`}
                  defaultChecked
                  name={`unit-${i}`}
                  label={`${u.label}: ${UNIT_KIND_LABEL[u.unitKind]}, ${u.areaSqft}${u.areaMaxSqft ? ` to ${u.areaMaxSqft}` : ''} sq ft${u.areaBasis === 'carpet' ? ' carpet' : ' (not stated as carpet)'}${u.superBuiltUpSqft ? `, ${u.superBuiltUpSqft} super built-up` : ''}${u.reraSqft ? `, ${u.reraSqft} carpet with balcony (RERA)` : ''}${u.flats?.length ? `, flats ${u.flats.join(' ')}` : ''}${u.page ? `, page ${u.page}` : ''}`}
                />
              ))}
            </Block>
          ) : null}
        </ActionForm>
      ) : null}
    </Page>
  );
}
