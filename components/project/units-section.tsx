'use client';

import { useCurrency } from '@/components/providers/currency-provider';
import { Fragment, useState } from 'react';
import dynamic from 'next/dynamic';
import { LayoutPanelTop, CalendarDays } from 'lucide-react';
import { Area, AreaRange, Rate } from '@/components/ui/area-text';
import { Chip, ChipRow } from '@/components/ui/chip';
import { PRICE_ON_REQUEST, formatDate, pluralise } from '@/lib/format';
import { unitGroup, unitTitle } from '@/lib/project';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import type { Configuration, FloorGroup, MediaItem } from '@/data/types';
import { CallLink, WhatsAppLink } from './contact-links';
import { FloorTable } from './floor-table';
import { LeadButton } from './lead-button';
import { ProjectSection } from './project-section';

const FloorPlanSheet = dynamic(() => import('./floor-plan-sheet'), { ssr: false });

/**
 * Unit types as square cards (a swipe row on phones, a grid on desktop), then the floor table
 * of a commercial building.
 */
export function UnitsSection({
  units,
  floorGroups,
  floorPlans,
  totalUnits,
  projectName,
  sizesAsOf,
  priceAsOf,
}: {
  units: Configuration[];
  floorGroups: FloorGroup[];
  floorPlans: MediaItem[];
  totalUnits: number | null;
  projectName: string;
  sizesAsOf: string | null;
  priceAsOf: string | null;
}) {
  const { range } = useCurrency();
  const [group, setGroup] = useState('All');
  const [open, setOpen] = useState<{ plan: MediaItem; title: string } | null>(null);
  const groups = ['All', ...new Set(units.map(unitGroup))];
  const visible = group === 'All' ? units : units.filter((u) => unitGroup(u) === group);
  const visibleFloors = floorGroups.filter((f) => visible.some((u) => u.unitKind === f.unitKind));
  const hasPlans = [...units, ...floorGroups].some((x) =>
    floorPlans.some((m) => m.id === x.floorPlanMediaId),
  );

  return (
    <ProjectSection
      id="units"
      title={hasPlans ? 'Units and floor plans' : 'Units'}
      tone="plain"
      aside={totalUnits ? pluralise(totalUnits, 'unit') : null}
    >
      {sizesAsOf || priceAsOf ? (
        <p className="text-label-md text-on-surface-variant">
          {[
            sizesAsOf ? `Sizes as of ${formatDate(sizesAsOf)}` : null,
            priceAsOf ? `Prices as of ${formatDate(priceAsOf)}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      ) : null}
      {groups.length > 2 ? (
        <ChipRow>
          {groups.map((g) => (
            <Chip key={g} selected={group === g} onClick={() => setGroup(g)}>
              {g}
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      <ul className="relative -mx-lg no-scrollbar flex snap-x snap-mandatory scroll-px-lg gap-md overflow-x-auto px-lg lg:mx-0 lg:grid lg:grid-cols-2 lg:px-0 xl:grid-cols-3">
        {visible.map((unit) => {
          const title = unitTitle(unit);
          const plan = floorPlans.find((m) => m.id === unit.floorPlanMediaId);
          const forSale = unit.offerModes.includes('buy') && unit.priceMinInr != null;
          const others = unit.offerModes.filter((m) => m !== 'buy');
          const otherNames = others.map((m) => OFFER_MODE_LABEL[m]).join(' / ');
          const monthly =
            unit.rentMinInr != null && unit.rentMaxInr != null
              ? { minInr: unit.rentMinInr, maxInr: unit.rentMaxInr }
              : null;
          const sold = unit.offerModes.includes('buy');
          // The band says what the price is for, so no separate Buy / Lease tag is needed.
          const priceLabel = sold ? 'Sale price' : `${otherNames} per month`;
          const price = sold
            ? forSale
              ? range(unit.priceMinInr, unit.priceMaxInr)
              : PRICE_ON_REQUEST
            : monthly
              ? range(monthly.minInr, monthly.maxInr)
              : PRICE_ON_REQUEST;
          const details = [
            forSale && unit.ratePerSqftInr ? (
              <Rate key="rate" ratePerSqftInr={unit.ratePerSqftInr} />
            ) : null,
            sold && others.length
              ? `${otherNames} ${monthly ? `${range(monthly.minInr, monthly.maxInr)} / month` : 'on request'}`
              : null,
          ].filter(Boolean);
          return (
            <li
              key={unit.id}
              className="flex aspect-square w-[280px] shrink-0 snap-start flex-col justify-between gap-sm rounded-lg border border-outline-variant bg-surface-container-lowest p-lg lg:w-auto"
            >
              <div className="flex items-start justify-between gap-sm">
                <h3 className="text-title-lg text-on-surface">{title}</h3>
                {plan ? (
                  <button
                    type="button"
                    onClick={() => setOpen({ plan, title })}
                    aria-label={`Floor plan of ${title}`}
                    title="Floor plan"
                    className="-my-[11px] -mr-md inline-flex size-[44px] shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary-tint"
                  >
                    <LayoutPanelTop className="size-5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <dl className="grid grid-cols-2 divide-x divide-outline-variant">
                <div className={unit.superBuiltUpAreaSqft ? 'pr-sm' : 'col-span-2'}>
                  <dt className="text-label-md text-on-surface-variant">
                    {unit.areaIsCarpet ? 'Carpet' : 'Area'}
                  </dt>
                  <dd className="text-title-sm text-on-surface tabular-nums">
                    <AreaRange min={unit.carpetAreaSqft} max={unit.carpetAreaMaxSqft} />
                  </dd>
                </div>
                {unit.superBuiltUpAreaSqft ? (
                  <div className="pl-md">
                    <dt className="text-label-md text-on-surface-variant">Super built-up</dt>
                    <dd className="text-title-sm text-on-surface tabular-nums">
                      <Area sqft={unit.superBuiltUpAreaSqft} />
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="rounded-md bg-surface-container-low px-md py-sm">
                <p className="text-label-md text-on-surface-variant">{priceLabel}</p>
                <p className="text-title-md text-on-surface tabular-nums">{price}</p>
                {details.length ? (
                  <p className="text-label-md text-on-surface-variant">
                    {details.map((d, i) => (
                      <Fragment key={i}>
                        {i ? ' · ' : null}
                        {d}
                      </Fragment>
                    ))}
                  </p>
                ) : null}
              </div>

              <div className="flex gap-md">
                <WhatsAppLink
                  iconOnly
                  about={title}
                  message={`Hi, I am interested in the ${title} at ${projectName}.`}
                />
                <CallLink iconOnly variant="primary" label={`Call about ${title}`} />
                <LeadButton
                  variant="secondary"
                  configurationId={unit.id}
                  className="flex-1 gap-xs px-xs"
                >
                  <CalendarDays className="size-4" aria-hidden="true" />
                  Book visit<span className="sr-only"> for {title}</span>
                </LeadButton>
              </div>
            </li>
          );
        })}
      </ul>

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
