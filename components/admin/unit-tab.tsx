'use client';

import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteUnitAction, nameHomesAction, setHomesAction } from '@/data/admin/actions';
import type { NameSuggestion, UnstatedHome } from '@/data/admin/names';
import type { AdminProject } from '@/data/admin/projects';
import { formatAreaRange, formatInrRange, formatInteger, pluralise } from '@/lib/format';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';
import { HOME_CHOICES } from '@/lib/units/names';
import { ActionForm, Pick, Tick } from './form';
import { Block, Note, Stack } from './page';
import { Records } from './records';
import { UnitForm } from './unit-form';

type Unit = AdminProject['configurations'][number];

function Two({ top, under }: { top: React.ReactNode; under?: React.ReactNode }) {
  return (
    <VStack gap={0} className="whitespace-nowrap">
      <Text>{top}</Text>
      {under ? <Text type="supporting">{under}</Text> : null}
    </VStack>
  );
}

const sqft = (n: number) => `${formatInteger(n)} sq ft`;
const span = (min: number, max: number) =>
  max > min ? `${formatInteger(min)} – ${formatInteger(max)}` : formatInteger(min);
const MATCHED: Record<NameSuggestion['on'], string> = {
  flats: 'The brochure prints it for these flat numbers.',
  carpet: 'Carpet areas agree.',
  exact: 'The brochure’s area is the filed carpet area.',
  rera: 'The brochure’s carpet plus balcony and wash is the RERA area.',
  total: 'The brochure’s area is carpet plus balcony.',
  balcony: 'Only the balconies agree; the carpet areas differ. Check the plan.',
};

/** What the brochure says each home known only by size is, to take or leave. */
function Names({ projectId, names }: { projectId: string; names: NameSuggestion[] }) {
  return (
    <Block title="Names from the brochure">
      <Note>
        GujRERA lists homes by size alone. These are matched to the brochure&apos;s plans by their
        sizes. A match that needs a second look starts unticked.
      </Note>
      <ActionForm action={nameHomesAction.bind(null, projectId)} submit="Name the ticked homes">
        {names.map((n) => (
          <Stack key={n.id} gap={2}>
            <Tick
              name={`name-${n.id}`}
              label={`${sqft(n.carpetSqft)} carpet${n.balconySqft ? ` + ${sqft(n.balconySqft)} balcony = ${sqft(n.carpetSqft + n.balconySqft)} RERA area (GujRERA)` : ''}: ${n.name}${n.was ? ` (now “${n.was}”)` : ''}`}
              defaultChecked={!n.doubtful}
            />
            <Note>
              Brochure: {n.plan.label}, {sqft(n.plan.areaSqft)}
              {n.plan.balconySqft ? `, balcony ${sqft(n.plan.balconySqft)}` : ''}
              {n.plan.page ? `, page ${n.plan.page}` : ''}.{' '}
              {n.on === 'carpet' && n.doubtful
                ? 'Carpet areas are close, but the balcony differs or another plan fits as well. Check the plan.'
                : MATCHED[n.on]}
            </Note>
          </Stack>
        ))}
      </ActionForm>
    </Block>
  );
}

const FLATS_SHOWN = 6;
const CHOICES = HOME_CHOICES.map((name) => ({ value: name, label: name }));

/** Homes nothing states the bedrooms of: a person says what each is, against the floor plan. */
function Unstated({ projectId, homes }: { projectId: string; homes: UnstatedHome[] }) {
  return (
    <Block title="Homes with no configuration yet">
      <Note>
        No brochure size matches these, so visitors see them as “Apartment”. Choose what each one
        is; the flat numbers help to find it on the developer&apos;s floor plan.
      </Note>
      <ActionForm action={setHomesAction.bind(null, projectId)} submit="Save the chosen">
        {homes.map((h) => (
          <Stack key={h.id} gap={2}>
            <Pick
              label={`${formatAreaRange(h.carpetSqft, h.carpetMaxSqft, 'sqft')} carpet${h.balconySqft ? ` + ${sqft(h.balconySqft)} balcony = ${sqft(h.carpetSqft + h.balconySqft)} RERA area (GujRERA)` : ''}`}
              name={`home-${h.id}`}
              options={CHOICES}
              blank="Not known"
            />
            <Note>
              {h.units ? `${pluralise(h.units, 'unit')}. ` : ''}
              {h.flats.length
                ? `Flats ${h.flats.slice(0, FLATS_SHOWN).join(', ')}${h.flats.length > FLATS_SHOWN ? ` and ${formatInteger(h.flats.length - FLATS_SHOWN)} more` : ''}.`
                : ''}
            </Note>
          </Stack>
        ))}
      </ActionForm>
    </Block>
  );
}

export function UnitTab({
  projectId,
  units,
  names,
  unstated,
}: {
  projectId: string;
  units: Unit[];
  names: NameSuggestion[];
  unstated: UnstatedHome[];
}) {
  return (
    <Stack>
      <Records
        title={units.length ? pluralise(units.length, 'unit type') : 'Unit types'}
        addLabel="Add unit type"
        empty="No unit types yet. One is needed to publish."
        items={units}
        width={840}
        nameOf={(u) => u.label}
        remove={deleteUnitAction.bind(null, projectId)}
        columns={[
          {
            key: 'label',
            header: 'Type',
            share: 2,
            cell: (u) => (
              <Two
                top={<Text weight="semibold">{u.label}</Text>}
                under={[
                  UNIT_KIND_LABEL[u.unitKind],
                  u.bedrooms ? pluralise(u.bedrooms, 'bedroom') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
            ),
          },
          {
            key: 'size',
            header: 'Size',
            cell: (u) => (
              <Two
                top={formatAreaRange(u.carpetAreaSqft, u.carpetAreaMaxSqft, 'sqft')}
                under={
                  u.reraArea ? (
                    // Short, on their own lines: this column keeps each line whole.
                    <>
                      Carpet
                      <br />+ balcony {span(u.reraArea.balconyMinSqft, u.reraArea.balconyMaxSqft)}
                      <br />
                      RERA area
                      <br />
                      {span(u.reraArea.totalMinSqft, u.reraArea.totalMaxSqft)}
                      <br />
                      From GujRERA
                    </>
                  ) : u.areaBasis === 'carpet' ? (
                    'Carpet'
                  ) : (
                    'Area, kind not stated'
                  )
                }
              />
            ),
          },
          {
            key: 'price',
            header: 'Price',
            cell: (u) => (
              <Two
                top={formatInrRange(u.priceMinInr, u.priceMaxInr)}
                under={u.offerModes.map((m) => OFFER_MODE_LABEL[m]).join(', ')}
              />
            ),
          },
          {
            key: 'monthly',
            header: 'A month',
            cell: (u) => (u.rentMinInr == null ? '–' : formatInrRange(u.rentMinInr, u.rentMaxInr)),
          },
          {
            key: 'count',
            header: 'Units',
            cell: (u) => (u.unitsTotal == null ? '–' : formatInteger(u.unitsTotal)),
          },
        ]}
        form={(unit, close) => <UnitForm projectId={projectId} unit={unit} onDone={close} />}
      />
      {names.length ? <Names projectId={projectId} names={names} /> : null}
      {unstated.length ? <Unstated projectId={projectId} homes={unstated} /> : null}
    </Stack>
  );
}
