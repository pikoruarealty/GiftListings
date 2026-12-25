import { notFound } from 'next/navigation';
import { RefreshCw, Trash2 } from 'lucide-react';
import {
  ActionForm,
  Area,
  DateField,
  Field,
  Pick,
  Tick,
  UploadForm,
} from '@/components/admin/form';
import { Checklist } from '@/components/admin/checklist';
import { FaqTab } from '@/components/admin/faq-tab';
import { NearbyTab } from '@/components/admin/nearby-tab';
import {
  CONFIDENCE_OPTIONS,
  FILE_OPTIONS,
  STAGE_OPTIONS,
  SUBTYPE_OPTIONS,
  TYPE_OPTIONS,
  ZONE_OPTIONS,
} from '@/components/admin/options';
import {
  Block,
  Fields,
  Fold,
  Line,
  Note,
  Notice,
  OpenLink,
  Page,
  Rule,
  Stack,
  WithAside,
  Words,
} from '@/components/admin/page';
import { PlanTab } from '@/components/admin/plan-tab';
import { SectionTabs } from '@/components/admin/tabs';
import { TowerTab } from '@/components/admin/tower-tab';
import { UnitForm } from '@/components/admin/unit-form';
import {
  addReraAction,
  deleteMediaAction,
  deleteProjectAction,
  deleteReraAction,
  publishAction,
  refreshReraAction,
  saveAmenitiesAction,
  saveBasicsAction,
  saveExemptionAction,
  saveFactsAction,
  saveLocationAction,
  saveTextAction,
  setFloorPlanAction,
  uploadAction,
} from '@/data/admin/actions';
import {
  getParts,
  getProject,
  listAmenities,
  listDevelopers,
  listForReview,
} from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';
import { specificationsText } from '@/lib/admin-input';
import { factsFor } from '@/lib/config/project-facts';
import { floorRangeLabel } from '@/lib/floors';
import { pluralise } from '@/lib/format';
import { RERA_EXEMPTION_LABEL } from '@/lib/rules/publish';

export const metadata = { title: 'Project' };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default async function ProjectAdminPage({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const found = await getProject(id);
  if (!found) notFound();
  const [developers, amenities, reviewed, parts] = await Promise.all([
    listDevelopers(),
    listAmenities(),
    listForReview(),
    getParts(id),
  ]);
  const review = reviewed.find((r) => r.id === id)!;
  const missing = new Set(review.items.filter((i) => !i.done).map((i) => i.tab));
  const { project: p, block, configurations, rera, media, floorGroups } = found;
  const published = p.publishStatus === 'published';
  const chosen = new Set(found.amenities.flatMap((a) => (a.amenityId ? [a.amenityId] : [])));
  const plans = media.filter((m) => m.kind === 'floor_plan');
  const metro = found.nearby.find((n) => n.category === 'metro');

  const tabs = [
    { value: 'basics', label: 'Basics' },
    { value: 'description', label: 'Description' },
    { value: 'details', label: 'Details' },
    { value: 'location', label: 'Location' },
    { value: 'nearby', label: 'Nearby', count: found.nearby.length },
    { value: 'units', label: 'Units', count: configurations.length },
    { value: 'towers', label: 'Towers', count: parts.towers.length },
    { value: 'rera', label: 'RERA' },
    { value: 'amenities', label: 'Amenities' },
    { value: 'payment', label: 'Payment', count: parts.plans.length },
    { value: 'faqs', label: 'FAQs', count: parts.faqs.length },
    { value: 'files', label: 'Files', count: media.length },
    ...(floorGroups.length ? [{ value: 'floors', label: 'Floor table' }] : []),
  ];
  const tab = tabs.some((t) => t.value === query.tab) ? query.tab! : 'basics';
  // Marked: a tab with something still to add.
  const marked = tabs.map((t) => ({ ...t, missing: missing.has(t.value) }));

  return (
    <Page
      width={1200}
      title={p.name}
      back={{ href: '/admin', label: 'Projects' }}
      status={{
        live: published,
        label: `${published ? 'On the site' : 'Draft'} · ${block.name}${metro ? ` · ${metro.distanceKm} km to the metro` : ''}`,
      }}
      actions={
        <Stack gap={2}>
          {published ? (
            <OpenLink href={`/projects/${p.slug}`} label="See it on the site" newTab />
          ) : null}
          <ActionForm
            action={publishAction.bind(null, p.id, !published)}
            submit={published ? 'Unpublish' : 'Publish'}
            variant={published ? 'secondary' : 'primary'}
          />
        </Stack>
      }
    >
      {review.brochure === 'review' ? (
        <Notice
          title="A brochure has been read for this project"
          text="Check what it found, untick anything wrong, and copy the rest in."
          href={`/admin/projects/${p.id}/reading`}
          label="Review it"
        />
      ) : null}

      <WithAside aside={<Checklist base={`/admin/projects/${p.id}`} items={review.items} />}>
        <SectionTabs base={`/admin/projects/${p.id}`} current={tab} tabs={marked} />

        {tab === 'basics' ? (
          <>
            <Block>
              <ActionForm action={saveBasicsAction.bind(null, p.id)} submit="Save basics">
                <Fields>
                  <Field label="Name" name="name" defaultValue={p.name} required />
                  <Pick
                    label="Developer"
                    name="developerId"
                    defaultValue={p.developerId}
                    options={developers.map((d) => ({ value: d.id, label: d.name }))}
                  />
                  <Pick
                    label="Type"
                    name="projectType"
                    options={TYPE_OPTIONS}
                    defaultValue={p.projectType}
                  />
                  <Pick label="Stage" name="stage" options={STAGE_OPTIONS} defaultValue={p.stage} />
                  <Field
                    label="Block number"
                    name="blockNo"
                    defaultValue={block.blockNo}
                    required
                  />
                  <Field
                    label="Total units"
                    name="totalUnits"
                    defaultValue={p.totalUnits}
                    inputMode="numeric"
                  />
                  <DateField label="Launch date" name="launchDate" defaultValue={p.launchDate} />
                  <DateField
                    label="Possession date"
                    name="possessionDate"
                    defaultValue={p.possessionDate}
                  />
                  <Field
                    label="Land area, acres"
                    name="landAreaAcres"
                    defaultValue={p.landAreaAcres}
                    inputMode="decimal"
                  />
                </Fields>
              </ActionForm>
            </Block>
            {!published ? (
              <Block title="Delete this draft">
                <ActionForm
                  action={deleteProjectAction.bind(null, p.id)}
                  submit="Delete"
                  variant="destructive"
                  icon={<Trash2 aria-hidden="true" />}
                >
                  <Tick
                    name="sure"
                    label={`Delete ${p.name} and its files. This cannot be undone.`}
                  />
                </ActionForm>
              </Block>
            ) : null}
          </>
        ) : null}

        {tab === 'description' ? (
          <Block>
            <ActionForm action={saveTextAction.bind(null, p.id)} submit="Save description">
              <Area label="Overview" name="overview" defaultValue={p.overview} />
              <Area
                label="Highlights, one a line"
                name="highlights"
                defaultValue={p.highlights.join('\n')}
              />
              <Area
                label="Specifications"
                name="specifications"
                rows={10}
                hint="A title line, then its lines. A blank line between groups."
                defaultValue={specificationsText(p.specifications)}
              />
              <Field label="Search title (optional)" name="seoTitle" defaultValue={p.seoTitle} />
              <Field
                label="Search description (optional)"
                name="seoDescription"
                defaultValue={p.seoDescription}
              />
            </ActionForm>
          </Block>
        ) : null}

        {tab === 'details' ? (
          <Block>
            <ActionForm
              action={saveFactsAction.bind(null, p.id, p.projectType)}
              submit="Save details"
            >
              <Fields>
                {factsFor(p.projectType).map((f) => (
                  <Field
                    key={f.key}
                    label={f.label}
                    name={`fact-${f.key}`}
                    defaultValue={p.facts[f.key]}
                  />
                ))}
              </Fields>
            </ActionForm>
          </Block>
        ) : null}

        {tab === 'location' ? (
          <Block>
            <ActionForm action={saveLocationAction.bind(null, p.id)} submit="Save location">
              <Fields>
                <Field label="Address" name="addressText" defaultValue={p.addressText} />
                <Field label="Plot" name="footprint" defaultValue={p.footprint} />
                <Field label="Latitude" name="lat" defaultValue={p.lat} inputMode="decimal" />
                <Field label="Longitude" name="lng" defaultValue={p.lng} inputMode="decimal" />
                <Pick label="Zone" name="regZone" options={ZONE_OPTIONS} defaultValue={p.regZone} />
                <Pick
                  label="SEZ kind"
                  name="sezSubtype"
                  blank="None"
                  options={SUBTYPE_OPTIONS}
                  defaultValue={p.sezSubtype}
                />
                <Pick
                  label="How sure"
                  name="confidence"
                  options={CONFIDENCE_OPTIONS}
                  defaultValue={p.regZoneConfidence}
                />
                <Field
                  label="Where the zone comes from"
                  name="evidence"
                  defaultValue={p.regZoneEvidence}
                />
              </Fields>
            </ActionForm>
          </Block>
        ) : null}

        {tab === 'nearby' ? (
          <NearbyTab
            projectId={p.id}
            onMap={p.lat != null && p.lng != null}
            places={found.nearby}
          />
        ) : null}

        {tab === 'towers' ? <TowerTab projectId={p.id} towers={parts.towers} /> : null}

        {tab === 'payment' ? <PlanTab projectId={p.id} plans={parts.plans} /> : null}

        {tab === 'faqs' ? <FaqTab projectId={p.id} faqs={parts.faqs} /> : null}

        {tab === 'units' ? (
          <>
            {configurations.length ? (
              <Block>
                {configurations.map((unit) => (
                  <Fold key={unit.id} title={unit.label}>
                    <UnitForm projectId={p.id} unit={unit} />
                  </Fold>
                ))}
              </Block>
            ) : null}
            <Block title="Add a unit type">
              <UnitForm projectId={p.id} />
            </Block>
          </>
        ) : null}

        {tab === 'rera' ? (
          <>
            {rera.length ? (
              <Block title={pluralise(rera.length, 'registration')}>
                {rera.map((r) => (
                  <Line
                    key={r.id}
                    title={r.registrationNo}
                    note={r.approvingAuthority ?? undefined}
                  >
                    <ActionForm
                      action={deleteReraAction.bind(null, p.id, r.id)}
                      submit="Remove"
                      variant="ghost"
                      icon={<Trash2 aria-hidden="true" />}
                    />
                  </Line>
                ))}
              </Block>
            ) : null}
            {rera.length ? (
              <Block title="From GujRERA">
                <Note>Fills empty details and dates. Nothing typed by hand is changed.</Note>
                <ActionForm
                  action={refreshReraAction.bind(null, p.id)}
                  submit="Read again"
                  variant="secondary"
                  icon={<RefreshCw aria-hidden="true" />}
                />
              </Block>
            ) : null}
            {rera.length ? null : (
              <Block title="No registration">
                <Note>
                  A project can be published without RERA only if it needs none: a building already
                  completed, or one offered for lease and never for sale. Check before choosing.
                </Note>
                <ActionForm action={saveExemptionAction.bind(null, p.id)} submit="Save reason">
                  <Pick
                    label="Why there is none"
                    name="exemption"
                    blank="It has, or needs, a registration"
                    options={Object.entries(RERA_EXEMPTION_LABEL).map(([value, label]) => ({
                      value,
                      label,
                    }))}
                    defaultValue={p.reraExemption}
                  />
                </ActionForm>
              </Block>
            )}
            <Block title="Add a registration">
              <ActionForm action={addReraAction.bind(null, p.id)} submit="Add registration" clears>
                <Fields>
                  <Field label="Registration number" name="registrationNo" required />
                  <Field label="Authority" name="authority" />
                  <DateField label="Registered on" name="registeredOn" />
                  <DateField label="Declared completion" name="completion" />
                </Fields>
              </ActionForm>
            </Block>
          </>
        ) : null}

        {tab === 'amenities' ? (
          <Block>
            <ActionForm action={saveAmenitiesAction.bind(null, p.id)} submit="Save amenities">
              <Fields min={200}>
                {amenities.map((a) => (
                  <Tick
                    key={a.id}
                    name={`amenity-${a.id}`}
                    label={a.name}
                    defaultChecked={chosen.has(a.id)}
                  />
                ))}
              </Fields>
              <Area
                label="Other amenities, one a line"
                name="custom"
                defaultValue={found.amenities.flatMap((a) => a.customLabel ?? []).join('\n')}
              />
            </ActionForm>
          </Block>
        ) : null}

        {tab === 'files' ? (
          <>
            {media.length ? (
              <Block title={pluralise(media.length, 'file')}>
                {media.map((m, i) => (
                  <Stack key={m.id} gap={3}>
                    {i ? <Rule /> : null}
                    <Line
                      title={m.title}
                      note={FILE_OPTIONS.find((o) => o.value === m.kind)?.label ?? m.kind}
                    >
                      {m.url?.endsWith('.pdf') ? (
                        <OpenLink href={`/admin/projects/${p.id}/brochure/${m.id}`} label="Pages" />
                      ) : null}
                      {m.url && m.accessTier === 'open' ? (
                        <OpenLink href={m.url} label="View" newTab />
                      ) : null}
                      <ActionForm
                        action={deleteMediaAction.bind(null, p.id, m.id)}
                        submit="Remove"
                        variant="ghost"
                        icon={<Trash2 aria-hidden="true" />}
                      />
                    </Line>
                  </Stack>
                ))}
              </Block>
            ) : null}
            <Block title="Add a file">
              <UploadForm action={uploadAction.bind(null, p.id)}>
                <Fields>
                  <Pick label="What it is" name="kind" options={FILE_OPTIONS} />
                  <Pick
                    label="Floor plan of"
                    name="configurationId"
                    blank="Not a unit plan"
                    options={configurations.map((c) => ({ value: c.id, label: c.label }))}
                  />
                  <Field label="Title (optional)" name="title" />
                  <Field label="Order" name="sort" inputMode="numeric" />
                </Fields>
                <Tick name="artist" label="Artist's impression" />
                <Note>
                  A brochure must not carry the developer&apos;s phone or email: remove those pages
                  first.
                </Note>
              </UploadForm>
            </Block>
          </>
        ) : null}

        {tab === 'floors' ? (
          <Block title="Plan of each floor group">
            {plans.length ? null : (
              <Words>Add floor plans under Files first, then choose them here.</Words>
            )}
            {floorGroups.map((g) => (
              <ActionForm
                key={g.id}
                action={setFloorPlanAction.bind(null, p.id, g.id)}
                submit="Set plan"
                variant="secondary"
              >
                <Pick
                  label={`Floors ${floorRangeLabel(g.floorFrom, g.floorTo)}: ${g.unitsPerFloor} a floor`}
                  name="mediaId"
                  blank="No plan"
                  options={plans.map((m) => ({ value: m.id, label: m.title }))}
                  defaultValue={g.floorPlanMediaId}
                />
              </ActionForm>
            ))}
          </Block>
        ) : null}
      </WithAside>
    </Page>
  );
}
