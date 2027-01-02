'use client';

import { useState } from 'react';
import { HStack } from '@astryxdesign/core/HStack';
import { saveUnitAction } from '@/data/admin/actions';
import type { AdminProject } from '@/data/admin/projects';
import { formatAreaRange, formatInteger } from '@/lib/format';
import { USE_OF } from '@/lib/inventory';
import { ActionForm, Field, Pick, Tick } from './form';
import { AREA_BASIS_OPTIONS, KIND_OPTIONS } from './options';
import { Fields, Note } from './page';

const span = (min: number, max: number) =>
  `${max > min ? `${formatInteger(min)} – ${formatInteger(max)}` : formatInteger(min)} sq ft`;

/** Add a unit type, or change one. Prices left empty show as "Price on request". */
export function UnitForm({
  projectId,
  unit,
  onDone,
}: {
  projectId: string;
  unit?: AdminProject['configurations'][number];
  onDone?: () => void;
}) {
  const offers = unit?.offerModes ?? ['buy'];
  // Only a home has bedrooms: the box goes for offices, shops and the like, and saving clears it.
  const [kind, setKind] = useState<string>(unit?.unitKind ?? KIND_OPTIONS[0]!.value);
  const home = USE_OF[kind as keyof typeof USE_OF] === 'home';
  const number = (name: string, label: string, value: number | null | undefined) => (
    <Field label={label} name={name} inputMode="decimal" defaultValue={value} />
  );
  return (
    <ActionForm
      action={saveUnitAction.bind(null, projectId, unit?.id ?? null)}
      submit={unit ? 'Save unit type' : 'Add unit type'}
      onDone={onDone}
    >
      {unit?.reraArea ? (
        <Note>
          From GujRERA: carpet{' '}
          {formatAreaRange(unit.carpetAreaSqft, unit.carpetAreaMaxSqft, 'sqft')}, balcony and
          terrace {span(unit.reraArea.balconyMinSqft, unit.reraArea.balconyMaxSqft)}, RERA area{' '}
          {span(unit.reraArea.totalMinSqft, unit.reraArea.totalMaxSqft)}. A brochure’s “carpet +
          balcony + wash” is the figure to compare with the RERA area.
        </Note>
      ) : null}
      <Fields min={220}>
        <Field label="Label (e.g. 2 BHK)" name="label" defaultValue={unit?.label} required />
        <Pick
          label="Kind"
          name="unitKind"
          options={KIND_OPTIONS}
          defaultValue={unit?.unitKind}
          onPick={setKind}
        />
        {home ? number('bedrooms', 'Bedrooms', unit?.bedrooms) : null}
        {number('carpet', 'Carpet, sq ft (smallest)', unit?.carpetAreaSqft)}
        {number('carpetMax', 'Carpet, largest (if a range)', unit?.carpetAreaMaxSqft)}
        <Pick
          label="That size is"
          name="areaBasis"
          options={AREA_BASIS_OPTIONS}
          defaultValue={unit?.areaBasis ?? 'carpet'}
        />
        {number('superBuiltUp', 'Super built-up, sq ft', unit?.superBuiltUpAreaSqft)}
        {number('rate', 'Rate per sq ft, ₹', unit?.ratePerSqftInr)}
        {number('priceMin', 'Price from, ₹', unit?.priceMinInr)}
        {number('priceMax', 'Price up to, ₹', unit?.priceMaxInr)}
        {number('rentMin', 'Rent or lease a month from, ₹', unit?.rentMinInr)}
        {number('rentMax', 'Rent or lease up to, ₹', unit?.rentMaxInr)}
        {number('unitsTotal', 'Units in total', unit?.unitsTotal)}
        {number('unitsAvailable', 'Available (behind the code)', unit?.unitsAvailable)}
        {number('sort', 'Order', unit?.sort)}
      </Fields>
      <HStack gap={6} wrap="wrap">
        {(['buy', 'rent', 'lease'] as const).map((m) => (
          <Tick
            key={m}
            name={`offer-${m}`}
            label={m[0]!.toUpperCase() + m.slice(1)}
            defaultChecked={offers.includes(m)}
          />
        ))}
      </HStack>
    </ActionForm>
  );
}
