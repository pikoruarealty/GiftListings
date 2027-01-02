'use client';

import { useCurrency } from '@/components/providers/currency-provider';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { CalendarDays, ChevronDown, LayoutPanelTop } from 'lucide-react';
import { Area, AreaRange, Rate } from '@/components/ui/area-text';
import { useAreaUnit } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { Chip, ChipRow } from '@/components/ui/chip';
import {
  PRICE_ON_REQUEST,
  formatArea,
  formatAreaRange,
  formatDate,
  formatInteger,
} from '@/lib/format';
import { joinWords, listedUnits, sizesLeft, unitGroup, unitTitle } from '@/lib/project';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import type { Advisor, Configuration, FloorGroup, MediaItem } from '@/data/types';
import { HOMES } from '@/lib/units/names';
import { WhatsAppLink } from './contact-links';
import { ReraSplit, ReraWords } from '@/components/ui/rera-area';
import { FloorTable } from './floor-table';
import { LeadButton } from './lead-button';
import { ProjectSection } from './project-section';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const FloorPlanSheet = dynamic(() => import('./floor-plan-sheet'), { ssr: false });

const FIRST = 6;

/** Unit types as rows: what it is, what it costs, and a visit. Then a commercial floor table. */
export function UnitsSection({
  units,
  floorGroups,
  floorPlans,
  totalUnits,
  projectName,
  sizesAsOf,
  priceAsOf,
  advisor,
}: {
  advisor: Advisor;
  units: Configuration[];
  floorGroups: FloorGroup[];
  floorPlans: MediaItem[];
  totalUnits: number | null;
  projectName: string;
  sizesAsOf: string | null;
  priceAsOf: string | null;
}) {
  const t = useT();
  const { range } = useCurrency();
  const [group, setGroup] = useState('All');
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<{ plan: MediaItem; title: string } | null>(null);
  const [areaUnit] = useAreaUnit();
  const { listed, unlisted } = listedUnits(units, new Set(floorPlans.map((m) => m.id)));
  const groups = ['All', ...new Set(listed.map((u) => unitGroup(u)))];
  const visible = group === 'All' ? listed : listed.filter((u) => unitGroup(u) === group);
  // All of them under "All": a floor's use need not have a unit type of its own.
  const visibleFloors =
    group === 'All'
      ? floorGroups
      : floorGroups.filter((f) => visible.some((u) => u.unitKind === f.unitKind));
  const hasPlans = [...units, ...floorGroups].some((x) =>
    floorPlans.some((m) => m.id === x.floorPlanMediaId),
  );
  const left = unlisted.length ? sizesLeft(unlisted) : null;
  const leftWords =
    left &&
    ('each' in left
      ? joinWords(
          left.each.map((sqft) => localWords(formatArea(sqft, areaUnit), t) ?? ''),
          t,
        )
      : (localWords(formatAreaRange(left.min, left.max, areaUnit), t) ?? ''));

  return (
    <ProjectSection
      id="units"
      title={t(hasPlans ? 'Units and floor plans' : 'Units')}
      aside={
        totalUnits
          ? t(totalUnits === 1 ? '{count} unit' : '{count} units', {
              count: formatInteger(totalUnits),
            })
          : null
      }
    >
      {sizesAsOf || priceAsOf ? (
        <p className="-mt-sm text-body-sm text-on-surface-variant">
          {[
            sizesAsOf
              ? t('Sizes as of {date}', { date: localWords(formatDate(sizesAsOf), t) ?? '' })
              : null,
            priceAsOf
              ? t('Prices as of {date}', { date: localWords(formatDate(priceAsOf), t) ?? '' })
              : null,
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
      ) : null}
      {groups.length > 2 ? (
        <ChipRow>
          {groups.map((g) => (
            <Chip key={g} selected={group === g} onClick={() => setGroup(g)}>
              {t(g)}
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      <ul className={visible.length ? 'border-t border-outline-variant' : undefined}>
        {(all ? visible : visible.slice(0, FIRST)).map((unit) => {
          const title = unitTitle(unit, t);
          const plan = floorPlans.find((m) => m.id === unit.floorPlanMediaId);
          const forSale = unit.offerModes.includes('buy') && unit.priceMinInr != null;
          const others = unit.offerModes.filter((m) => m !== 'buy');
          const otherNames = others.map((m) => t(OFFER_MODE_LABEL[m])).join(' / ');
          const monthly =
            unit.rentMinInr != null && unit.rentMaxInr != null
              ? { minInr: unit.rentMinInr, maxInr: unit.rentMaxInr }
              : null;
          const sold = unit.offerModes.includes('buy');
          // The band says what the price is for, so no separate Buy / Lease tag is needed.
          const priceLabel = sold ? t('Sale price') : t('{offer} per month', { offer: otherNames });
          const price = sold
            ? forSale
              ? range(unit.priceMinInr, unit.priceMaxInr)
              : t(PRICE_ON_REQUEST)
            : monthly
              ? range(monthly.minInr, monthly.maxInr)
              : t(PRICE_ON_REQUEST);
          // Nothing is priced: say so once, not for each way to take it.
          const unpriced = !forSale && !monthly;
          const size = unit.reraArea
            ? { min: unit.reraArea.totalMinSqft, max: unit.reraArea.totalMaxSqft }
            : { min: unit.carpetAreaSqft, max: unit.carpetAreaMaxSqft };
          const details = [
            forSale && unit.ratePerSqftInr ? (
              <Rate key="rate" ratePerSqftInr={unit.ratePerSqftInr} />
            ) : null,
            sold && others.length && !unpriced
              ? monthly
                ? t('{offer} {amount} / month', {
                    offer: otherNames,
                    amount: range(monthly.minInr, monthly.maxInr),
                  })
                : t('{offer} on request', { offer: otherNames })
              : null,
          ].filter(Boolean);
          return (
            <li
              key={unit.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-lg gap-y-md border-b border-outline-variant py-lg text-body-sm text-on-surface-variant last:border-b-0 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] sm:items-center"
            >
              <div className="min-w-0">
                <h3 className="text-title-lg text-on-surface">{title}</h3>
                <div className="tabular-nums">
                  <AreaRange min={size.min} max={size.max} />
                  {unit.reraArea ? (
                    <>
                      {' '}
                      <ReraWords />
                    </>
                  ) : unit.areaIsCarpet ? (
                    ` ${t('carpet')}`
                  ) : (
                    ''
                  )}
                </div>
                {unit.reraArea ? (
                  <p className="tabular-nums">
                    <ReraSplit
                      area={unit.reraArea}
                      carpetMin={unit.carpetAreaSqft}
                      carpetMax={unit.carpetAreaMaxSqft}
                    />
                  </p>
                ) : null}
                {unit.superBuiltUpAreaSqft ? (
                  <p className="tabular-nums">
                    {t('Super built-up')} <Area sqft={unit.superBuiltUpAreaSqft} />
                  </p>
                ) : null}
              </div>

              <div className="min-w-0 max-sm:text-right">
                {unpriced ? null : <p>{priceLabel}</p>}
                <p className={unpriced ? '' : 'text-title-lg text-on-surface tabular-nums'}>
                  {price}
                </p>
                {details.map((d, i) => (
                  <p key={i} className="tabular-nums">
                    {d}
                  </p>
                ))}
              </div>

              <div className="flex justify-end gap-sm max-sm:col-span-2 max-sm:justify-start">
                {plan ? (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setOpen({ plan, title })}
                    aria-label={t('Floor plan of {name}', { name: title })}
                    title={t('Floor plan')}
                  >
                    <LayoutPanelTop className="size-5" aria-hidden="true" />
                  </Button>
                ) : null}
                <WhatsAppLink
                  to={advisor}
                  iconOnly
                  about={title}
                  message={t('Hi, I am interested in the {unit} at {name}.', {
                    unit: title,
                    name: projectName,
                  })}
                />
                <LeadButton variant="secondary" configurationId={unit.id} className="max-sm:flex-1">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  {t('Book visit')}
                  <span className="sr-only"> {title}</span>
                </LeadButton>
              </div>
            </li>
          );
        })}
      </ul>
      {!all && visible.length > FIRST ? (
        <Button variant="secondary" className="self-start" onClick={() => setAll(true)}>
          <ChevronDown className="size-4" aria-hidden="true" />
          {t('Show all {count}', { count: visible.length })}
        </Button>
      ) : null}

      {leftWords ? (
        <div className="flex flex-col items-start gap-md">
          <p className="text-body-md text-on-surface-variant tabular-nums">
            {listed.some((u) => HOMES.includes(u.unitKind))
              ? t(
                  'Not every unit’s plan is available. There are also homes of {size} carpet. Contact us for more information.',
                  { size: leftWords },
                )
              : t(
                  'Unit plans are not available yet. Homes here are {size} carpet. Contact us for more information.',
                  { size: leftWords },
                )}
          </p>
          <WhatsAppLink
            to={advisor}
            label="Chat with us"
            message={t('Hi, please share the unit plans at {name}.', { name: projectName })}
          />
        </div>
      ) : null}

      {visibleFloors.length ? (
        <FloorTable
          groups={visibleFloors}
          plans={floorPlans}
          onOpenPlan={(plan, title) => setOpen({ plan, title })}
        />
      ) : null}

      {open ? <FloorPlanSheet {...open} isOpen onClose={() => setOpen(null)} /> : null}
    </ProjectSection>
  );
}
