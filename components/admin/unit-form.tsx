'use client';

import { Trash2 } from 'lucide-react';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteUnitAction, saveUnitAction } from '@/data/admin/actions';
import type { AdminProject } from '@/data/admin/projects';
import { ActionForm, Field, Pick, Tick } from './form';
import { AREA_BASIS_OPTIONS, KIND_OPTIONS } from './options';
import { Fields } from './page';

/** Add a unit type, or change one. Prices left empty show as "On request". */
export function UnitForm({
  projectId,
  unit,
}: {
  projectId: string;
  unit?: AdminProject['configurations'][number];
}) {
  const offers = unit?.offerModes ?? ['buy'];
  const number = (name: string, label: string, value: number | null | undefined) => (
    <Field label={label} name={name} inputMode="decimal" defaultValue={value} />
  );
  return (
    <VStack gap={2}>
      <ActionForm
        action={saveUnitAction.bind(null, projectId, unit?.id ?? null)}
        submit={unit ? 'Save unit type' : 'Add unit type'}
        clears={!unit}
      >
        <Fields min={200}>
          <Field label="Label (e.g. 2 BHK)" name="label" defaultValue={unit?.label} required />
          <Pick label="Kind" name="unitKind" options={KIND_OPTIONS} defaultValue={unit?.unitKind} />
          {number('bedrooms', 'Bedrooms', unit?.bedrooms)}
          {number('sort', 'Order', unit?.sort)}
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
      {unit ? (
        <ActionForm
          action={deleteUnitAction.bind(null, projectId, unit.id)}
          submit="Remove unit type"
          variant="ghost"
          icon={<Trash2 aria-hidden="true" />}
        />
      ) : null}
    </VStack>
  );
}
