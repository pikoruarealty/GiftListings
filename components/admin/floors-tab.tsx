'use client';

/**
 * A commercial building floor by floor: the table visitors see and large searches are matched
 * against, with what a brochure says beside it for a person to pick from.
 */
import { useState } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { copyFloorsAction, deleteFloorAction, saveFloorAction } from '@/data/admin/part-actions';
import type { StoredFloors } from '@/data/admin/reading';
import type { FloorAreaBasis, FloorGroup, PartAnswer } from '@/data/types';
import { formatAreaRange, formatDate, formatInteger } from '@/lib/format';
import { compareFloor, floorRangeLabel, floorRanges, sameFloors, statedFloor } from '@/lib/floors';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';
import { ActionForm, DateField, Field, Pick, Tick } from './form';
import { KIND_OPTIONS } from './options';
import { Block, Fields, Note, Stack, Words } from './page';
import { Records } from './records';

export type AdminFloor = FloorGroup & {
  partAnswer: PartAnswer | null;
  partMinSqft: number | null;
  partAnsweredOn: string | null;
};

const BASIS: Record<FloorAreaBasis, string> = {
  carpet: 'Carpet',
  built_up: 'Built-up',
  super_built_up: 'Super built-up',
  not_stated: 'Kind not stated',
};
const BASIS_OPTIONS = Object.entries(BASIS).map(([value, label]) => ({ value, label }));

const ANSWER: Record<PartAnswer, string> = { agrees: 'Owner agrees', refused: 'Owner does not' };
const ANSWER_OPTIONS = Object.entries(ANSWER).map(([value, label]) => ({ value, label }));

const sqft = (n: number) => `${formatInteger(n)} sq ft`;
const floorsOf = (f: { floorFrom: string; floorTo: string }) =>
  `${f.floorFrom === f.floorTo ? 'Floor' : 'Floors'} ${floorRangeLabel(f.floorFrom, f.floorTo)}`;

const carpet = (f: FloorGroup) => {
  if (f.carpetMinSqft == null) return '–';
  return f.carpetMaxSqft == null || f.carpetMaxSqft === f.carpetMinSqft
    ? sqft(f.carpetMinSqft)
    : `${formatInteger(f.carpetMinSqft)} to ${sqft(f.carpetMaxSqft)}`;
};

const reraLine = (f: FloorGroup) =>
  f.reraArea
    ? `RERA area ${formatAreaRange(f.reraArea.totalMinSqft, f.reraArea.totalMaxSqft, 'sqft')}`
    : null;

/** "4 a floor, whole floor 25,000 sq ft, super built-up". */
const stated = (f: {
  unitsPerFloor: number | null;
  floorSqft?: number | null;
  floorAreaBasis?: FloorAreaBasis | null;
}) =>
  [
    f.unitsPerFloor ? `${f.unitsPerFloor} a floor` : 'units a floor not given',
    f.floorSqft
      ? `whole floor ${sqft(f.floorSqft)}, ${BASIS[f.floorAreaBasis ?? 'not_stated'].toLowerCase()}`
      : null,
  ]
    .filter(Boolean)
    .join(', ');

/** One space covering more than the whole plot is most likely another kind of area, or a slip. */
const overPlot = (f: FloorGroup, plotSqft: number | null) => {
  const size = f.floorSqft ?? (f.unitsPerFloor ?? 0) * (f.carpetMinSqft ?? 0);
  return plotSqft != null && size > plotSqft;
};

function FloorForm({
  projectId,
  floor,
  plans,
  onDone,
}: {
  projectId: string;
  floor?: AdminFloor;
  plans: { id: string; title: string }[];
  onDone: () => void;
}) {
  const [answer, setAnswer] = useState<string>(floor?.partAnswer ?? '');
  return (
    <Stack>
      <Note>
        Leave a figure empty when it is not printed or registered. Give a whole floor&apos;s size
        only as a document states it, with the kind of area.
      </Note>
      <ActionForm
        action={saveFloorAction.bind(null, projectId, floor?.id ?? null)}
        submit={floor ? 'Save floors' : 'Add floors'}
        onDone={onDone}
      >
        <Fields min={200}>
          <Field label="From floor" name="floorFrom" defaultValue={floor?.floorFrom} required />
          <Field label="To floor" name="floorTo" defaultValue={floor?.floorTo} required />
          <Pick
            label="Use"
            name="unitKind"
            options={KIND_OPTIONS}
            defaultValue={floor?.unitKind ?? 'office'}
          />
          <Field
            label="Units a floor (1: the floor is one space)"
            name="unitsPerFloor"
            inputMode="numeric"
            defaultValue={floor?.unitsPerFloor}
          />
          <Field
            label="Smallest unit, sq ft carpet"
            name="carpetMinSqft"
            inputMode="decimal"
            defaultValue={floor?.carpetMinSqft}
          />
          <Field
            label="Largest unit, sq ft carpet"
            name="carpetMaxSqft"
            inputMode="decimal"
            defaultValue={floor?.carpetMaxSqft}
          />
          <Field
            label="Whole floor, sq ft"
            name="floorSqft"
            inputMode="decimal"
            defaultValue={floor?.floorSqft}
          />
          <Pick
            label="Kind of area"
            name="floorAreaBasis"
            options={BASIS_OPTIONS}
            defaultValue={floor?.floorAreaBasis ?? 'not_stated'}
          />
          <Pick
            label="Plan"
            name="floorPlanMediaId"
            blank="No plan"
            options={plans.map((m) => ({ value: m.id, label: m.title }))}
            defaultValue={floor?.floorPlanMediaId}
          />
        </Fields>
        <Note>
          Part of a whole floor: what the owner said when asked. Until then a visitor asking for a
          quarter of the floor or more is told we can ask.
        </Note>
        <Fields min={200}>
          <Pick
            label="Part of the floor"
            name="partAnswer"
            blank="Not asked"
            options={ANSWER_OPTIONS}
            defaultValue={floor?.partAnswer}
            onPick={setAnswer}
          />
          {answer === 'agrees' ? (
            <Field
              label="Smallest part, sq ft"
              name="partMinSqft"
              inputMode="numeric"
              defaultValue={floor?.partMinSqft}
            />
          ) : null}
          {answer ? (
            <DateField
              label="Answered on"
              name="partAnsweredOn"
              defaultValue={floor?.partAnsweredOn}
            />
          ) : null}
        </Fields>
      </ActionForm>
    </Stack>
  );
}

/** Each floor the brochure states that the table does not already hold, to take or leave. */
function FromBrochure({
  projectId,
  floors,
  reading,
}: {
  projectId: string;
  floors: AdminFloor[];
  reading: StoredFloors;
}) {
  const rows = reading.floors.map((read, i) => ({
    read,
    i,
    ...compareFloor(statedFloor(read), floors),
  }));
  const open = rows.filter((r) => r.state !== 'same');
  return (
    <Block title="What the brochure says">
      <Note>
        Read by {reading.model}. It can be wrong: check each against the brochure page. A ticked
        line is copied into the table; carpet sizes already there are kept unless the number of
        units changes.
      </Note>
      {reading.doubts.map((d) => (
        <Words key={d}>Check: {d}</Words>
      ))}
      {!open.length ? (
        <Words>
          {reading.floors.length
            ? 'The table already says everything the brochure does.'
            : 'The brochure does not say what is on which floor.'}
        </Words>
      ) : (
        <ActionForm action={copyFloorsAction.bind(null, projectId)} submit="Copy the ticked floors">
          {open.map(({ read, i, state, rows: held, canCopy }) => {
            const line = `${floorsOf(read)}, ${UNIT_KIND_LABEL[read.unitKind]}: ${stated(statedFloor(read))}${read.page ? ` (page ${read.page})` : ''}`;
            return (
              <Stack key={i} gap={2}>
                {canCopy ? (
                  <Tick name={`floor-${i}`} label={line} defaultChecked={state !== 'differs'} />
                ) : (
                  <Words>{line}</Words>
                )}
                <Note>
                  {held.length
                    ? `In the table: ${held.map((f) => `${floorsOf(f).toLowerCase()}, ${stated(f)}`).join('; ')}.`
                    : 'Not in the table.'}
                  {canCopy ? '' : ' This one cannot be copied: change the table by hand.'}
                </Note>
              </Stack>
            );
          })}
        </ActionForm>
      )}
    </Block>
  );
}

export function FloorsTab({
  projectId,
  floors,
  plans,
  reading,
  plotSqft,
}: {
  projectId: string;
  floors: AdminFloor[];
  plans: { id: string; title: string }[];
  reading: StoredFloors | null;
  /** The whole plot, to question a floor bigger than it. */
  plotSqft: number | null;
}) {
  const big = floors.filter((f) => overPlot(f, plotSqft));
  return (
    <Stack>
      <Note>
        What is on each floor. Visitors see this table and large searches are matched against it.
        Floors that say the same share a line: open it to change one range. Changes show when the
        project is published.
      </Note>
      {big.map((f) => (
        <Words key={f.id}>
          Check {floorsOf(f).toLowerCase()}: the floor is larger than the whole plot (
          {sqft(Math.round(plotSqft!))}). Ask the developer before anyone is sent there.
        </Words>
      ))}
      <Records
        title="Floor table"
        addLabel="Add floors"
        empty="No floors listed yet"
        items={floors}
        lines={sameFloors}
        nameOf={(f) => `${floorsOf(f).toLowerCase()}, ${UNIT_KIND_LABEL[f.unitKind]}`}
        remove={deleteFloorAction.bind(null, projectId)}
        columns={[
          {
            key: 'floors',
            header: 'Floors',
            share: 2,
            cell: (_, line) => (
              <Text weight="semibold">
                {/* A list of floors wraps between ranges, never inside one. */}
                {floorRanges(line)
                  .map((range) => range.replaceAll(' ', '\u00a0'))
                  .join(', ')}
              </Text>
            ),
          },
          {
            key: 'use',
            header: 'Use',
            width: 120,
            cell: (f) => UNIT_KIND_LABEL[f.unitKind],
          },
          { key: 'units', header: 'A floor', cell: (f) => f.unitsPerFloor ?? '–' },
          {
            key: 'carpet',
            header: 'Carpet, a unit',
            cell: (f) => (reraLine(f) ? `${carpet(f)} (${reraLine(f)})` : carpet(f)),
          },
          {
            key: 'whole',
            header: 'Whole floor',
            cell: (f) =>
              f.floorSqft
                ? `${sqft(f.floorSqft)}, ${BASIS[f.floorAreaBasis ?? 'not_stated'].toLowerCase()}`
                : '–',
          },
          {
            key: 'part',
            header: 'Part of it',
            cell: (f) =>
              f.partAnswer
                ? `${ANSWER[f.partAnswer]}${f.partMinSqft ? `, from ${sqft(f.partMinSqft)}` : ''} (${formatDate(f.partAnsweredOn)})`
                : f.unitsPerFloor === 1
                  ? 'Not asked'
                  : '–',
          },
        ]}
        form={(floor, close) => (
          <FloorForm projectId={projectId} floor={floor} plans={plans} onDone={close} />
        )}
      />
      {reading ? <FromBrochure projectId={projectId} floors={floors} reading={reading} /> : null}
    </Stack>
  );
}
