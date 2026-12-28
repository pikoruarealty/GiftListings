'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip, ChipRow } from '@/components/ui/chip';
import { PlaceText, WhenText } from '@/components/ui/project-facts';
import { AreaRange } from '@/components/ui/area-text';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import type { Mode } from '@/data/types';
import type { Building } from './building';
import { CityMap } from './city-map';
import { useT } from '@/i18n/t';

const FIRST = 7;

/** Every building on one side of the city, as a list beside the map. Picking a zone narrows both. */
export function BuildingIndex({ buildings, mode }: { buildings: Building[]; mode: Mode }) {
  const t = useT();
  const [zone, setZone] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const zones = [...new Set(buildings.map((b) => b.block.zoneNo))].sort((a, b) => a - b);
  const rows = buildings.filter((b) => zone === null || b.block.zoneNo === zone);
  const pick = (z: number | null) => {
    setZone(z);
    setAll(false);
  };

  return (
    <div>
      {zones.length > 1 ? (
        <ChipRow role="group" aria-label={t('Zone')} className="-mx-5 mb-lg px-5 lg:mb-xl">
          <Chip selected={zone === null} onClick={() => pick(null)}>
            {t('All zones')}
            <span className="font-normal opacity-75">{buildings.length}</span>
          </Chip>
          {zones.map((z) => (
            <Chip key={z} selected={zone === z} onClick={() => pick(z)}>
              {t('Zone {zone}', { zone: z })}
              <span className="font-normal opacity-75">
                {buildings.filter((b) => b.block.zoneNo === z).length}
              </span>
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      <div className="flex flex-col gap-xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="lg:sticky lg:top-[92px] lg:order-last">
          <CityMap key={zone} buildings={rows} mode={mode} />
        </div>
        <div>
          <ul>
            {rows.map((b, i) => (
              // The rest are in the page for search engines and shown on request.
              <li key={b.id} hidden={!all && i >= FIRST} className="first:[&>a]:pt-0">
                <ProjectLink
                  slug={b.slug}
                  mode={mode}
                  className="group flex items-center gap-lg border-b border-outline-variant py-lg text-body-sm text-on-surface-variant"
                >
                  <ProjectImage
                    media={b.photo}
                    alt=""
                    sizes="88px"
                    small
                    className="w-[88px] shrink-0 rounded-md"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-title-lg text-on-surface group-hover:text-primary">
                      {b.name}
                    </span>
                    <span className="block truncate">
                      <PlaceText project={b} mode={mode} />
                    </span>
                    <span className="block truncate sm:hidden">
                      <WhenText project={b} />
                    </span>
                  </span>
                  <span className="shrink-0 text-right max-sm:hidden">
                    <span className="block text-on-surface">
                      <WhenText project={b} />
                    </span>
                    <span className="block tabular-nums">
                      {b.areaMinSqft == null ? null : (
                        <AreaRange min={b.areaMinSqft} max={b.areaMaxSqft} />
                      )}
                    </span>
                  </span>
                </ProjectLink>
              </li>
            ))}
          </ul>
          {!all && rows.length > FIRST ? (
            <Button variant="secondary" className="mt-xl" onClick={() => setAll(true)}>
              <ChevronDown className="size-4" aria-hidden="true" />
              {t('Show all {count}', { count: rows.length })}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
