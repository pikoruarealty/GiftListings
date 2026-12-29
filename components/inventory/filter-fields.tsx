'use client';

import { useAreaUnit } from '@/components/providers/device-provider';
import { SelectField } from '@/components/ui/select-field';
import type { InventoryOptions, InventoryQuery } from '@/data/types';
import { formatArea } from '@/lib/format';
import { STAGE_LABEL } from '@/lib/rules';
import { AREA_STEPS_SQFT } from '@/lib/search-options';
import { useT } from '@/i18n/t';
import { localPlace, localWords } from '@/i18n/words';

const FLOORS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 20, 25, 30, 35];
const num = (value: string) => (value === '' ? undefined : Number(value));

/** Every unit filter, in the same order in the row on desktop and the sheet on phones. */
export function FilterFields({
  query,
  options,
  onChange,
}: {
  query: InventoryQuery;
  options: InventoryOptions;
  onChange: (patch: Partial<InventoryQuery>) => void;
}) {
  const t = useT();
  const [unit] = useAreaUnit();
  const areas = AREA_STEPS_SQFT.map((v) => ({
    value: String(v),
    label: localWords(formatArea(v, unit), t)!,
  }));
  const floors = FLOORS.map((v) => ({
    value: String(v),
    label: v === 0 ? t('Ground') : t('Floor {floor}', { floor: v }),
  }));
  const text = (value: number | undefined) => (value === undefined ? '' : String(value));
  const named = (list: { slug: string; name: string }[]) =>
    list.map((x) => ({ value: x.slug, label: localPlace(x.name, t)! }));

  return (
    <>
      <SelectField
        label={t('Carpet area from')}
        value={text(query.minSqft)}
        onChange={(v) => onChange({ minSqft: num(v) })}
        options={areas}
        anyLabel={t('No minimum')}
      />
      <SelectField
        label={t('Carpet area up to')}
        value={text(query.maxSqft)}
        onChange={(v) => onChange({ maxSqft: num(v) })}
        options={areas}
        anyLabel={t('No maximum')}
      />
      <SelectField
        label={t('Floor from')}
        value={text(query.minFloor)}
        onChange={(v) => onChange({ minFloor: num(v) })}
        options={floors}
        anyLabel={t('Any floor')}
      />
      <SelectField
        label={t('Floor up to')}
        value={text(query.maxFloor)}
        onChange={(v) => onChange({ maxFloor: num(v) })}
        options={floors}
        anyLabel={t('Any floor')}
      />
      <SelectField
        label={t('Project')}
        value={query.projectSlug ?? ''}
        onChange={(v) => onChange({ projectSlug: v || undefined })}
        options={named(options.projects)}
        anyLabel={t('All projects')}
      />
      <SelectField
        label={t('Developer')}
        value={query.developerSlug ?? ''}
        onChange={(v) => onChange({ developerSlug: v || undefined })}
        options={named(options.developers)}
        anyLabel={t('All developers')}
      />
      <SelectField
        label={t('Block')}
        value={query.blockSlug ?? ''}
        onChange={(v) => onChange({ blockSlug: v || undefined })}
        options={named(options.blocks)}
        anyLabel={t('All blocks')}
      />
      <SelectField
        label={t('Stage')}
        value={query.stage ?? ''}
        onChange={(v) => onChange({ stage: (v || undefined) as InventoryQuery['stage'] })}
        options={options.stages.map((s) => ({ value: s, label: t(STAGE_LABEL[s]) }))}
        anyLabel={t('Any stage')}
      />
      <SelectField
        label={t('Completion by')}
        value={text(query.completionBy)}
        onChange={(v) => onChange({ completionBy: num(v) })}
        options={options.completionYears.map((y) => ({ value: String(y), label: String(y) }))}
        anyLabel={t('Any year')}
      />
    </>
  );
}
