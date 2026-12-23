import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { ActionForm, Area, Field, Pick, Tick } from '@/components/admin/form';
import {
  CONFIDENCE_OPTIONS,
  FILE_OPTIONS,
  STAGE_OPTIONS,
  SUBTYPE_OPTIONS,
  TYPE_OPTIONS,
  ZONE_OPTIONS,
} from '@/components/admin/options';
import { Panel } from '@/components/admin/panel';
import { UnitForm } from '@/components/admin/unit-form';
import {
  addReraAction,
  deleteMediaAction,
  deleteProjectAction,
  deleteReraAction,
  publishAction,
  saveAmenitiesAction,
  saveBasicsAction,
  saveLocationAction,
  saveTextAction,
  setFloorPlanAction,
  uploadAction,
} from '@/data/admin/actions';
import { getProject, listAmenities, listDevelopers } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';
import { specificationsText } from '@/lib/admin-input';
import { floorRangeLabel } from '@/lib/floors';
import { pluralise } from '@/lib/format';

export const metadata = { title: 'Project' };

export default async function ProjectAdminPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const found = await getProject(id);
  if (!found) notFound();
  const [developers, amenities] = await Promise.all([listDevelopers(), listAmenities()]);
  const { project: p, block, configurations, rera, media, floorGroups } = found;
  const published = p.publishStatus === 'published';
  const chosen = new Set(found.amenities.flatMap((a) => (a.amenityId ? [a.amenityId] : [])));
  const plans = media.filter((m) => m.kind === 'floor_plan');
  const metro = found.nearby.find((n) => n.category === 'metro');

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <h1 className="text-headline-lg text-on-surface">{p.name}</h1>
          <p className="text-body-md text-on-surface-variant">
            {published ? 'On the site' : 'Draft'} · {block.name}
            {metro ? ` · ${metro.distanceKm} km to the metro` : ''}
          </p>
          {published ? (
            <Link href={`/projects/${p.slug}`} className="text-label-lg text-primary underline">
              See it on the site
            </Link>
          ) : null}
        </div>
        <ActionForm
          action={publishAction.bind(null, p.id, !published)}
          submit={published ? 'Unpublish' : 'Publish'}
          variant={published ? 'secondary' : 'primary'}
        />
      </div>

      <Panel title="Basics" open>
        <ActionForm action={saveBasicsAction.bind(null, p.id)} submit="Save basics">
          <div className="grid gap-md lg:grid-cols-2">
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
            <Field label="Block number" name="blockNo" defaultValue={block.blockNo} required />
            <Field label="Total units" name="totalUnits" defaultValue={p.totalUnits ?? ''} />
            <Field
              label="Launch date"
              name="launchDate"
              type="date"
              defaultValue={p.launchDate ?? ''}
            />
            <Field
              label="Possession date"
              name="possessionDate"
              type="date"
              defaultValue={p.possessionDate ?? ''}
            />
            <Field
              label="Land area, acres"
              name="landAreaAcres"
              defaultValue={p.landAreaAcres ?? ''}
            />
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Description">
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
          <Field label="Search title (optional)" name="seoTitle" defaultValue={p.seoTitle ?? ''} />
          <Field
            label="Search description (optional)"
            name="seoDescription"
            defaultValue={p.seoDescription ?? ''}
          />
        </ActionForm>
      </Panel>

      <Panel title="Location and zone">
        <ActionForm action={saveLocationAction.bind(null, p.id)} submit="Save location">
          <div className="grid gap-md lg:grid-cols-2">
            <Field label="Address" name="addressText" defaultValue={p.addressText ?? ''} />
            <Field label="Plot" name="footprint" defaultValue={p.footprint ?? ''} />
            <Field label="Latitude" name="lat" defaultValue={p.lat ?? ''} />
            <Field label="Longitude" name="lng" defaultValue={p.lng ?? ''} />
            <Pick label="Zone" name="regZone" options={ZONE_OPTIONS} defaultValue={p.regZone} />
            <Pick
              label="SEZ kind"
              name="sezSubtype"
              blank="None"
              options={SUBTYPE_OPTIONS}
              defaultValue={p.sezSubtype ?? ''}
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
              defaultValue={p.regZoneEvidence ?? ''}
            />
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Unit types" note={pluralise(configurations.length, 'type')}>
        {configurations.map((unit) => (
          <Panel key={unit.id} title={unit.label}>
            <UnitForm projectId={p.id} unit={unit} />
          </Panel>
        ))}
        <Panel title="Add a unit type" open={!configurations.length}>
          <UnitForm projectId={p.id} />
        </Panel>
      </Panel>

      <Panel title="RERA" note={pluralise(rera.length, 'registration')}>
        {rera.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-md">
            <p className="text-body-md break-all text-on-surface">{r.registrationNo}</p>
            <ActionForm
              action={deleteReraAction.bind(null, p.id, r.id)}
              submit="Remove"
              variant="tertiary"
              icon={<Trash2 className="size-4" aria-hidden="true" />}
            />
          </div>
        ))}
        <ActionForm action={addReraAction.bind(null, p.id)} submit="Add registration">
          <div className="grid gap-md lg:grid-cols-2">
            <Field label="Registration number" name="registrationNo" required />
            <Field label="Authority" name="authority" />
            <Field label="Registered on" name="registeredOn" type="date" />
            <Field label="Declared completion" name="completion" type="date" />
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Amenities">
        <ActionForm action={saveAmenitiesAction.bind(null, p.id)} submit="Save amenities">
          <div className="grid grid-cols-2 gap-x-md lg:grid-cols-4">
            {amenities.map((a) => (
              <Tick
                key={a.id}
                name="amenity"
                value={a.id}
                label={a.name}
                defaultChecked={chosen.has(a.id)}
              />
            ))}
          </div>
          <Area
            label="Other amenities, one a line"
            name="custom"
            defaultValue={found.amenities.flatMap((a) => a.customLabel ?? []).join('\n')}
          />
        </ActionForm>
      </Panel>

      <Panel title="Files" note={pluralise(media.length, 'file')}>
        <ul className="divide-y divide-outline-variant">
          {media.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-md py-sm">
              <p className="text-body-md text-on-surface">
                {m.title}
                <span className="block text-label-md text-on-surface-variant">
                  {FILE_OPTIONS.find((o) => o.value === m.kind)?.label ?? m.kind}
                </span>
              </p>
              {m.url?.endsWith('.pdf') ? (
                <Link
                  href={`/admin/projects/${p.id}/brochure/${m.id}`}
                  className="text-label-lg text-primary underline"
                >
                  Pages
                </Link>
              ) : null}
              {m.url && m.accessTier === 'open' ? (
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-label-lg text-primary underline"
                >
                  View
                </a>
              ) : null}
              <ActionForm
                action={deleteMediaAction.bind(null, p.id, m.id)}
                submit="Remove"
                variant="tertiary"
                icon={<Trash2 className="size-4" aria-hidden="true" />}
              />
            </li>
          ))}
        </ul>
        <ActionForm action={uploadAction.bind(null, p.id)} submit="Upload">
          <div className="grid gap-md lg:grid-cols-2">
            <Pick label="What it is" name="kind" options={FILE_OPTIONS} />
            <Field
              label="File (25 MB at most)"
              name="file"
              type="file"
              accept="image/*,application/pdf"
              required
            />
            <Field label="Title (optional)" name="title" />
            <Field label="Order" name="sort" inputMode="numeric" />
            <Pick
              label="Floor plan of"
              name="configurationId"
              blank="Not a unit plan"
              options={configurations.map((c) => ({ value: c.id, label: c.label }))}
            />
          </div>
          <Tick name="artist" label="Artist's impression" />
          <p className="text-label-md text-on-surface-variant">
            A brochure must not carry the developer&apos;s phone or email: remove those pages first.
          </p>
        </ActionForm>
      </Panel>

      {floorGroups.length ? (
        <Panel title="Floor table" note={pluralise(floorGroups.length, 'row')}>
          {floorGroups.map((g) => (
            <ActionForm
              key={g.id}
              action={setFloorPlanAction.bind(null, p.id, g.id)}
              submit="Set plan"
              variant="secondary"
              className="lg:flex-row lg:items-end"
            >
              <Pick
                label={`Floors ${floorRangeLabel(g.floorFrom, g.floorTo)}: ${g.unitsPerFloor} a floor`}
                name="mediaId"
                blank="No plan"
                options={plans.map((m) => ({ value: m.id, label: m.title }))}
                defaultValue={g.floorPlanMediaId ?? ''}
                className="lg:w-[24rem]"
              />
            </ActionForm>
          ))}
        </Panel>
      ) : null}

      {!published ? (
        <Panel title="Delete this draft">
          <ActionForm
            action={deleteProjectAction.bind(null, p.id)}
            submit="Delete"
            variant="secondary"
            icon={<Trash2 className="size-4" aria-hidden="true" />}
          >
            <Tick name="sure" label={`Delete ${p.name} and its files. This cannot be undone.`} />
          </ActionForm>
        </Panel>
      ) : null}
    </>
  );
}
