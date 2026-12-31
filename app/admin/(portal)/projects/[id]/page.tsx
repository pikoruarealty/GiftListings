import { notFound } from 'next/navigation';
import { RefreshCw, Trash2 } from 'lucide-react';
import { ActionForm, Area, DateField, Field, Pick, Tick } from '@/components/admin/form';
import { Checklist } from '@/components/admin/checklist';
import { ChargesTab } from '@/components/admin/charges-tab';
import { FaqTab } from '@/components/admin/faq-tab';
import { LanguagesTab } from '@/components/admin/languages-tab';
import { projectLanguages } from '@/data/admin/translations';
import { translationOn } from '@/lib/ai/translate';
import { SourceTab } from '@/components/admin/source-tab';
import { NearbyTab } from '@/components/admin/nearby-tab';
import {
  CONFIDENCE_OPTIONS,
  STAGE_OPTIONS,
  SUBTYPE_OPTIONS,
  TYPE_OPTIONS,
  ZONE_OPTIONS,
} from '@/components/admin/options';
import {
  Block,
  Fields,
  Line,
  Note,
  Notice,
  OpenLink,
  Page,
  Stack,
  Waiting,
  WithAside,
  Words,
} from '@/components/admin/page';
import { PlanTab } from '@/components/admin/plan-tab';
import { SectionTabs } from '@/components/admin/tabs';
import { TowerTab } from '@/components/admin/tower-tab';
import { FloorsTab } from '@/components/admin/floors-tab';
import { nameSuggestions, unstatedHomes } from '@/data/admin/names';
import { latestFloors } from '@/data/admin/reading';
import { FilesTab } from '@/components/admin/files-tab';
import { PhotosTab } from '@/components/admin/photos-tab';
import { UnitTab } from '@/components/admin/unit-tab';
import {
  addReraAction,
  deleteProjectAction,
  deleteReraAction,
  fetchReraAction,
  publishAction,
  saveAmenitiesAction,
  saveBasicsAction,
  saveExemptionAction,
  saveFactsAction,
  saveLocationAction,
  saveTextAction,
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
import { todayInIndia } from '@/lib/dates';
import { certification, certificationFacts, CERTIFIED_NAME, CRITERIA } from '@/lib/rules/certified';
import { asOf, projectSources } from '@/lib/rules/sources';
import { factsFor } from '@/lib/config/project-facts';
import { compareFloor, statedFloor } from '@/lib/floors';
import { pluralise } from '@/lib/format';
import { areaToSqft } from '@/lib/units/measurements';
import { RERA_EXEMPTION_LABEL } from '@/lib/rules/publish';
import { RERA_DOCUMENTS } from '@/lib/rera/documents';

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
  const floorReading = p.projectType === 'residential' ? null : await latestFloors(id);
  const names = await nameSuggestions(id);
  const unstated = await unstatedHomes(id);
  // Read and not yet gone through, with something the table does not say.
  const floorsWaiting =
    !!floorReading &&
    !floorReading.reviewed &&
    floorReading.floors.some((f) => compareFloor(statedFloor(f), floorGroups).state !== 'same');
  const published = p.publishStatus === 'published';
  const { pending } = review;
  const chosen = new Set(found.amenities.flatMap((a) => (a.amenityId ? [a.amenityId] : [])));
  const plans = media.filter((m) => m.kind === 'floor_plan');
  const documents = media.filter((m) => m.kind === 'brochure' || m.kind === 'price_sheet');
  const pictures = media.filter((m) => !documents.includes(m));
  const brochure = documents.find((m) => m.kind === 'brochure' && m.url?.endsWith('.pdf'));
  const metro = found.nearby.find((n) => n.category === 'metro');
  // Worked out as the site will: nothing here is ticked by hand.
  const stamp = certification(
    certificationFacts(
      p,
      rera,
      configurations,
      media,
      asOf(projectSources(p.sources, []), 'price'),
    ),
    todayInIndia(),
  );
  const unmet = stamp.filter((c) => !c.met);

  const tabs = [
    { value: 'basics', label: 'Basics' },
    { value: 'description', label: 'Description' },
    { value: 'photos', label: 'Photos', count: pictures.length },
    { value: 'details', label: 'Details' },
    { value: 'location', label: 'Location' },
    { value: 'nearby', label: 'Nearby', count: found.nearby.length },
    { value: 'units', label: 'Units', count: configurations.length },
    { value: 'towers', label: 'Towers', count: parts.towers.length },
    { value: 'rera', label: 'RERA' },
    { value: 'amenities', label: 'Amenities' },
    { value: 'payment', label: 'Payment', count: parts.plans.length },
    { value: 'charges', label: 'Charges', count: p.charges.length },
    { value: 'faqs', label: 'FAQs', count: parts.faqs.length },
    { value: 'files', label: 'Files', count: documents.length },
    ...(floorGroups.length || p.projectType !== 'residential'
      ? [{ value: 'floors', label: 'Floor table', count: floorGroups.length }]
      : []),
    { value: 'sources', label: 'Sources', count: p.sources.length },
    { value: 'languages', label: 'Languages' },
  ];
  const tab = tabs.some((t) => t.value === query.tab) ? query.tab! : 'basics';
  const languages = tab === 'languages' ? await projectLanguages(id) : null;
  // Marked: a tab with something still to add.
  const marked = tabs.map((t) => ({ ...t, missing: missing.has(t.value) }));

  return (
    <Page
      width={1200}
      title={p.name}
      back={{ href: '/admin', label: 'Projects' }}
      status={{
        live: published,
        label: `${!published ? 'Draft' : pending.length ? 'On the site, with changes waiting' : 'On the site'} · ${block.name}${metro ? ` · ${metro.distanceKm} km to the metro` : ''}`,
      }}
      actions={
        <Stack gap={2}>
          {published ? (
            <OpenLink href={`/projects/${p.slug}`} label="See it on the site" newTab />
          ) : null}
          {pending.length ? (
            <ActionForm action={publishAction.bind(null, p.id, true)} submit="Publish changes" />
          ) : null}
          <ActionForm
            action={publishAction.bind(null, p.id, !published)}
            submit={published ? 'Unpublish' : 'Publish'}
            variant={published ? 'secondary' : 'primary'}
          />
        </Stack>
      }
    >
      {pending.length ? <Waiting parts={pending} /> : null}

      {floorsWaiting ? (
        <Notice
          title="Floors have been read from the brochure"
          text="Check them against the table and copy in what is right."
          href={`/admin/projects/${p.id}?tab=floors`}
          label="Review them"
        />
      ) : null}

      {review.brochure === 'review' ? (
        <Notice
          title="A brochure has been read for this project"
          text="Check what it found, untick anything wrong, and copy the rest in."
          href={`/admin/projects/${p.id}/reading`}
          label="Review it"
        />
      ) : null}

      <WithAside
        aside={
          <Stack gap={4}>
            <Checklist base={`/admin/projects/${p.id}`} items={review.items} />
            <Block title={CERTIFIED_NAME}>
              <Words>
                {unmet.length
                  ? `Not yet. It still needs: ${unmet
                      .map((c) => CRITERIA.find((k) => k.key === c.key)!.title.toLowerCase())
                      .join(', ')}.`
                  : 'This listing meets every criterion.'}
              </Words>
            </Block>
          </Stack>
        }
      >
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

        {languages ? (
          <LanguagesTab projectId={p.id} canDraft={translationOn()} {...languages} />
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

        {tab === 'charges' ? <ChargesTab projectId={p.id} charges={p.charges} /> : null}

        {tab === 'faqs' ? <FaqTab projectId={p.id} faqs={parts.faqs} /> : null}

        {tab === 'units' ? (
          <UnitTab projectId={p.id} units={configurations} names={names} unstated={unstated} />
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
            <Block title="From GujRERA">
              <Note>
                Reads the registration and fills what is empty here: basics, location, details, unit
                types, towers and amenities. Nothing already filled is changed. A new number is
                added to this project.
              </Note>
              <ActionForm
                action={fetchReraAction.bind(null, p.id)}
                submit="Fetch from GujRERA"
                variant="secondary"
                icon={<RefreshCw aria-hidden="true" />}
              >
                <Field
                  label="Registration number"
                  name="registrationNo"
                  hint="The full number, or its code such as CAA10420."
                  defaultValue={rera[0]?.registrationNo}
                  required
                />
              </ActionForm>
            </Block>
            {rera.length ? (
              <Block title="Filed with GujRERA">
                <Note>
                  To read from. The files can carry the developer&apos;s phone and email, so do not
                  attach one as it is.
                </Note>
                {rera.map((r) => (
                  <Line key={r.id} title={r.registrationCode ?? r.registrationNo}>
                    {RERA_DOCUMENTS.map((d) => (
                      <OpenLink
                        key={d.kind}
                        href={`/admin/rera-document/${r.id}/${d.kind}`}
                        label={d.label}
                        newTab
                      />
                    ))}
                  </Line>
                ))}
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

        {tab === 'photos' ? (
          <PhotosTab
            projectId={p.id}
            pictures={pictures}
            units={configurations}
            brochureId={brochure?.id}
          />
        ) : null}

        {tab === 'files' ? <FilesTab projectId={p.id} files={documents} /> : null}

        {tab === 'sources' ? <SourceTab projectId={p.id} sources={p.sources} /> : null}

        {tab === 'floors' ? (
          <FloorsTab
            projectId={p.id}
            floors={floorGroups}
            plans={plans.map((m) => ({ id: m.id, title: m.title }))}
            reading={floorReading}
            plotSqft={p.landAreaAcres ? areaToSqft(p.landAreaAcres, 'acre') : null}
          />
        ) : null}
      </WithAside>
    </Page>
  );
}
