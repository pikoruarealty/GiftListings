import { Fragment } from 'react';
import { LayoutPanelTop } from 'lucide-react';
import { Area, AreaRange } from '@/components/ui/area-text';
import { ReraSplit, ReraWords } from '@/components/ui/rera-area';
import { floorRanges, sameFloors } from '@/lib/floors';
import { unitGroup } from '@/lib/project';
import { cn } from '@/lib/utils';
import type { FloorAreaBasis, FloorGroup, MediaItem } from '@/data/types';
import { useT } from '@/i18n/t';

const HEAD = 'py-sm pr-sm text-left align-bottom text-body-sm font-normal text-on-surface-variant';
const CELL = 'py-sm pr-sm align-middle';

/** The kind of area a printed floor size is, never left to be taken for carpet. */
const FLOOR_SIZE: Record<FloorAreaBasis, string> = {
  carpet: 'Whole floor, carpet',
  built_up: 'Whole floor, built-up',
  super_built_up: 'Whole floor, super built-up',
  not_stated: 'Whole floor, area kind not stated',
};

/**
 * A commercial building floor by floor: which floors, what use, how many units on each and their
 * carpet areas. Floors that say the same share a line. The plan column appears only when some row
 * has a drawing.
 */
export function FloorTable({
  groups,
  plans,
  onOpenPlan,
}: {
  groups: FloorGroup[];
  plans: MediaItem[];
  onOpenPlan: (plan: MediaItem, title: string) => void;
}) {
  const t = useT();
  const planOf = (g: FloorGroup) => plans.find((m) => m.id === g.floorPlanMediaId);
  const hasPlans = groups.some(planOf);
  const hasRera = groups.some((g) => g.reraArea);
  // A register gives units and carpet areas; a floor's own size comes from a document.
  const printed = groups.some((g) => g.floorSqft || g.carpetMinSqft == null);

  return (
    <div className="mt-lg flex flex-col gap-sm">
      <h3 id="floor-table" className="text-title-lg text-on-surface">
        {t('Floor by floor')}
      </h3>
      <table aria-labelledby="floor-table" className="w-full text-body-md text-on-surface">
        <thead>
          <tr className="border-b border-outline">
            <th scope="col" className={HEAD}>
              {t('Floors')}
            </th>
            <th scope="col" className={HEAD}>
              {t('Use')}
            </th>
            <th scope="col" className={cn(HEAD, 'text-right')}>
              {t('Units per floor')}
            </th>
            <th scope="col" className={cn(HEAD, 'pl-sm')}>
              {hasRera ? <ReraWords /> : t('Carpet area')}
            </th>
            {hasPlans ? (
              <th scope="col" className="w-[44px]">
                <span className="sr-only">{t('Floor plan')}</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {sameFloors(groups).map((line) => {
            const g = line[0]!;
            const ranges = floorRanges(line);
            const floors = ranges.join(', ');
            const plan = planOf(g);
            // On a phone the two figures take a line of their own, under the row's full width.
            const split = g.carpetMinSqft != null && g.reraArea ? g.reraArea : null;
            return (
              <Fragment key={g.id}>
                <tr className={cn('h-[44px]', split && 'max-sm:!border-b-0')}>
                  <th scope="row" className={cn(CELL, 'text-left font-semibold tabular-nums')}>
                    {/* A list of floors wraps between ranges, never inside one. */}
                    {ranges.map((range, i) => (
                      <Fragment key={range}>
                        {i ? ' ' : null}
                        <span className="whitespace-nowrap">
                          {range}
                          {i < ranges.length - 1 ? ',' : null}
                        </span>
                      </Fragment>
                    ))}
                  </th>
                  {/* The same short names as the chips above. */}
                  <td className={CELL}>
                    {unitGroup(
                      { unitKind: g.unitKind, bedrooms: null, label: '', offerModes: [] },
                      t,
                    )}
                  </td>
                  <td className={cn(CELL, 'text-right tabular-nums')}>{g.unitsPerFloor ?? '—'}</td>
                  <td className={cn(CELL, 'pl-sm tabular-nums')}>
                    {g.carpetMinSqft != null && g.reraArea ? (
                      <>
                        <AreaRange min={g.reraArea.totalMinSqft} max={g.reraArea.totalMaxSqft} />
                        <span className="hidden text-body-sm text-on-surface-variant sm:block">
                          <ReraSplit
                            area={g.reraArea}
                            carpetMin={g.carpetMinSqft}
                            carpetMax={g.carpetMaxSqft}
                          />
                        </span>
                      </>
                    ) : g.carpetMinSqft != null ? (
                      <>
                        <AreaRange min={g.carpetMinSqft} max={g.carpetMaxSqft} />
                        {/* Under a column that is not all carpet, say which this is. */}
                        {hasRera ? ` ${t('carpet')}` : ''}
                      </>
                    ) : g.floorSqft ? null : (
                      '—'
                    )}
                    {g.floorSqft ? (
                      <span className="block text-body-sm text-on-surface-variant">
                        {t(FLOOR_SIZE[g.floorAreaBasis ?? 'not_stated'])}{' '}
                        <Area sqft={g.floorSqft} />
                      </span>
                    ) : null}
                  </td>
                  {hasPlans ? (
                    <td className="relative">
                      {plan ? (
                        <button
                          type="button"
                          onClick={() => onOpenPlan(plan, `${t('Floors')} ${floors}`)}
                          aria-label={`${t('Floor plan')}, ${t('Floors')} ${floors}`}
                          title={t('Floor plan')}
                          className="inline-flex size-[44px] items-center justify-center rounded-full text-on-surface hover:text-primary"
                        >
                          <LayoutPanelTop className="size-5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
                {split ? (
                  <tr className="sm:hidden">
                    <td
                      colSpan={hasPlans ? 5 : 4}
                      className="pb-sm text-body-sm text-on-surface-variant"
                    >
                      <ReraSplit
                        area={split}
                        carpetMin={g.carpetMinSqft!}
                        carpetMax={g.carpetMaxSqft}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <p className="text-body-sm text-on-surface-variant">
        {t(
          printed
            ? "Floors as registered with GujRERA or as the developer's brochure prints them."
            : 'Unit counts and carpet areas as registered with GujRERA.',
        )}
      </p>
    </div>
  );
}
