'use client';

import { useEffect, useRef, useState } from 'react';
import { List, Rows3 } from 'lucide-react';
import { CallLink, WhatsAppLink } from '@/components/project/contact-links';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { LeadGate } from '@/components/lead/lead-gate';
import type { LeadProject } from '@/components/lead/lead-record';
import { openUnits } from '@/components/lead/open-file';
import { Area } from '@/components/ui/area-text';
import { Button } from '@/components/ui/button';
import { ReraSplit, ReraWords } from '@/components/ui/rera-area';
import { Chip, ChipRow } from '@/components/ui/chip';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SelectField } from '@/components/ui/select-field';
import { getOtpService } from '@/data/client';
import type {
  Advisor,
  BookingFilter,
  InventoryBuilding,
  InventoryQuery,
  InventoryUnit,
  UnitList,
} from '@/data/types';
import { useHydrated } from '@/hooks/use-hydrated';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { formatArea, formatInteger } from '@/lib/format';
import { bandOf, heightOf, inMode, USE_OF } from '@/lib/inventory';
import { cn } from '@/lib/utils';
import { bookingWords, BuildingStack, cellStyle, floorsOf, unitKey } from './building-stack';

/** Rows of the list shown at a time: a tower can hold over a thousand. */
const PAGE = 100;

/** One unit's figures, in the shape a row of several would have. */
const reraOf = (carpet: number, balcony: number) => ({
  balconyMinSqft: balcony,
  balconyMaxSqft: balcony,
  totalMinSqft: carpet + balcony,
  totalMaxSqft: carpet + balcony,
});

type Props = {
  project: LeadProject;
  advisor: Advisor;
  /** The side and filters carried over from the search. */
  query: InventoryQuery;
};

/**
 * A project's units, read on the page after a number, consent and code, once per device.
 */
export function UnitViewer({ project, advisor, query }: Props) {
  const t = useT();
  const ready = useHydrated();
  const [verification, setVerification] = useVerification();
  const [contact] = useContact();
  const [list, setList] = useState<UnitList | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const asked = useRef(false);
  const known = !!verification && !!contact;

  useEffect(() => {
    if (!ready || asking || !verification || !contact || asked.current) return;
    asked.current = true;
    void (async () => {
      try {
        if (!(await getOtpService().checkSession(verification))) {
          asked.current = false;
          setVerification(null);
          return;
        }
        const found = await openUnits(project, verification, contact);
        if (found) setList(found);
        else setFailed('This project has no unit list yet.');
      } catch {
        setFailed('The units could not be opened. Reload the page to try again.');
      }
    })();
  }, [ready, asking, verification, contact, project, setVerification]);

  if (!ready) return <div className="min-h-[20rem]" />;
  if (failed) return <p className="text-body-md text-on-surface">{t(failed)}</p>;
  if (list) return <Units list={list} project={project} advisor={advisor} query={query} />;
  if (known && !asking)
    return <p className="text-body-md text-on-surface-variant">{t('Opening…')}</p>;
  return (
    <LeadGate
      submitLabel="Verify and view"
      onStart={() => setAsking(true)}
      open={async (token, given, marketing) => {
        const found = await openUnits(project, token, given, marketing);
        if (found) setList(found);
        else setFailed('This project has no unit list yet.');
      }}
    />
  );
}

/** A tower that the filters leave nothing in still shows, so the count says none. */
function Units({ list, project, advisor, query }: Props & { list: UnitList }) {
  const t = useT();
  const [areaUnit] = useAreaUnit();
  // Only this side's units: a mixed project's offices are not among its homes.
  const buildings = list.buildings
    .map((b) => ({ ...b, units: b.units.filter((u) => inMode(u.unitKind, query.mode)) }))
    .filter((b) => b.units.length);
  const [status, setStatus] = useState<BookingFilter>(query.status);
  const [size, setSize] = useState('');
  const [view, setView] = useState<'floors' | 'list'>('floors');
  const [shown, setShown] = useState(PAGE);
  const [selected, setSelected] = useState<string | null>(null);

  const matches = (u: InventoryUnit) => {
    if (status !== 'all' && u.booked !== (status === 'booked')) return false;
    if (size && String(bandOf(USE_OF[u.unitKind], u.carpetSqft).minSqft) !== size) return false;
    if (query.minSqft && u.carpetSqft < query.minSqft) return false;
    if (query.maxSqft && u.carpetSqft > query.maxSqft) return false;
    if (query.minFloor == null && query.maxFloor == null) return true;
    const height = heightOf(u.floor);
    return (
      height !== null &&
      (query.minFloor == null || height >= query.minFloor) &&
      (query.maxFloor == null || height <= query.maxFloor)
    );
  };
  const count = (b: InventoryBuilding) => b.units.filter(matches).length;

  // Open on the first tower that has something to show.
  const [key, setKey] = useState(() => (buildings.find((b) => count(b) > 0) ?? buildings[0])?.key);
  const building = buildings.find((b) => b.key === key) ?? buildings[0];
  if (!building) {
    return (
      <p className="text-body-md text-on-surface">{t('This project has no unit list yet.')}</p>
    );
  }

  const kept = building.units.filter(matches);
  const hasRera = building.units.some((u) => u.balconySqft);
  const matching = new Set(kept.map(unitKey));
  const chosen = building.units.find((u) => unitKey(u) === selected) ?? null;
  const bands = [
    ...new Map(
      building.units.map((u) => {
        const band = bandOf(USE_OF[u.unitKind], u.carpetSqft);
        return [band.minSqft, band];
      }),
    ).values(),
  ].sort((a, b) => a.minSqft - b.minSqft);
  const area = (sqft: number) => localWords(formatArea(sqft, areaUnit), t)!;
  // Named by block too only where more than one block has such a group.
  const rests = buildings.filter((b) => b.kind === 'rest').length;
  const nameOf = (b: InventoryBuilding) => {
    if (b.kind === 'tower') return t('Tower {name}', { name: b.name });
    if (b.kind === 'block') return b.name;
    const what = b.units.every((u) => USE_OF[u.unitKind] === 'shop')
      ? t('Shops')
      : t('Other units');
    return rests > 1 ? `${what}, ${b.name}` : what;
  };
  const floorWords = (floor: string | null) =>
    floor === null ? t('Floor not known') : floor === 'GF' ? t('Ground') : floor;

  return (
    <div className="flex flex-col gap-lg">
      {buildings.length > 1 ? (
        <ChipRow role="group" aria-label={t('Tower')}>
          {buildings.map((b) => (
            <Chip
              key={b.key}
              selected={b.key === building.key}
              onClick={() => {
                setKey(b.key);
                setSelected(null);
                setShown(PAGE);
              }}
            >
              {nameOf(b)}
              <span className="tabular-nums opacity-80">{formatInteger(count(b))}</span>
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      <div className="flex flex-wrap items-end gap-md">
        <SegmentedControl<BookingFilter>
          label={t('Which units')}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'not_booked', label: t('Not booked') },
            { value: 'booked', label: t('Booked') },
            { value: 'all', label: t('All') },
          ]}
        />
        {bands.length > 1 ? (
          <SelectField
            label={t('Carpet area')}
            value={size}
            onChange={setSize}
            anyLabel={t('Any size')}
            options={bands.map((b) => ({
              value: String(b.minSqft),
              label: b.maxSqft
                ? t('{from} to {to}', { from: area(b.minSqft), to: area(b.maxSqft) })
                : t('{from} and above', { from: area(b.minSqft) }),
            }))}
            className="w-[14rem]"
          />
        ) : null}
        <SegmentedControl<'floors' | 'list'>
          label={t('Show as')}
          value={view}
          onChange={setView}
          className="ml-auto"
          options={[
            { value: 'floors', label: t('Floors') },
            { value: 'list', label: t('List') },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-md">
        <h2 className="text-title-lg text-on-surface" aria-live="polite">
          {t('{count} of {total} units shown in {tower}', {
            count: formatInteger(kept.length),
            total: formatInteger(building.units.length),
            tower: nameOf(building),
          })}
        </h2>
        <ul className="flex flex-wrap items-center gap-lg text-body-sm text-on-surface-variant">
          {[false, true].map((booked) => (
            <li key={String(booked)} className="flex items-center gap-xs">
              <span
                aria-hidden="true"
                className={cn(
                  'size-[18px] rounded-sm',
                  // As the drawing shows them under this filter.
                  cellStyle(booked, status === 'all' || booked === (status === 'booked')),
                )}
              />
              {t(bookingWords(booked))}
            </li>
          ))}
        </ul>
      </div>

      {view === 'floors' ? (
        <>
          <p className="flex items-center gap-xs text-body-sm text-on-surface-variant">
            <Rows3 className="size-4 shrink-0" aria-hidden="true" />
            {t('Tap a unit for its size. Floors and towers are read from unit numbers.')}
          </p>
          <BuildingStack
            units={building.units}
            matching={matching}
            selected={selected}
            onSelect={(next) => setSelected(next === selected ? null : next)}
          />
        </>
      ) : (
        <>
          <div className="relative overflow-x-auto">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{nameOf(building)}</caption>
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant">
                  {['Unit', 'Floor', hasRera ? 'RERA area' : 'Carpet area', 'Booking'].map(
                    (head) => (
                      <th key={head} scope="col" className="py-sm pr-md font-medium">
                        {head === 'RERA area' ? <ReraWords /> : t(head)}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {floorsOf(kept)
                  .flatMap((f) => f.units)
                  .slice(0, shown)
                  .map((u) => (
                    <tr key={unitKey(u)} className="border-b border-outline-variant">
                      <th scope="row" className="py-md pr-md font-semibold text-on-surface">
                        {u.number}
                      </th>
                      <td className="py-md pr-md">{floorWords(u.floor)}</td>
                      <td className="py-md pr-md">
                        {u.balconySqft ? (
                          <>
                            <Area sqft={u.carpetSqft + u.balconySqft} />
                            <span className="block text-on-surface-variant">
                              <ReraSplit
                                area={reraOf(u.carpetSqft, u.balconySqft)}
                                carpetMin={u.carpetSqft}
                                carpetMax={null}
                              />
                            </span>
                          </>
                        ) : (
                          <>
                            <Area sqft={u.carpetSqft} />
                            {hasRera ? ` ${t('carpet')}` : ''}
                          </>
                        )}
                      </td>
                      <td className="py-md">{t(bookingWords(u.booked))}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {kept.length > shown ? (
            <Button
              variant="secondary"
              className="self-start"
              onClick={() => setShown(shown + PAGE)}
            >
              <List className="size-4" aria-hidden="true" />
              {t('Show {count} more', { count: Math.min(PAGE, kept.length - shown) })}
            </Button>
          ) : null}
        </>
      )}

      {/* Stays in reach under a tall building. */}
      <div className="sticky bottom-0 z-20 -mx-5 border-t border-outline-variant bg-surface-container-lowest px-5 py-md lg:mx-0 lg:rounded-lg lg:border lg:px-lg">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div
            // With nothing picked the buttons say enough on a phone.
            className={cn('text-body-md text-on-surface', !chosen && 'max-sm:hidden')}
            aria-live="polite"
          >
            {chosen ? (
              <>
                <span className="font-semibold">
                  {t('Unit {number}', { number: chosen.number })}
                </span>
                {' · '}
                {chosen.balconySqft ? (
                  <>
                    <Area sqft={chosen.carpetSqft + chosen.balconySqft} /> <ReraWords />
                    {' · '}
                    <ReraSplit
                      area={reraOf(chosen.carpetSqft, chosen.balconySqft)}
                      carpetMin={chosen.carpetSqft}
                      carpetMax={null}
                    />
                  </>
                ) : (
                  <>
                    <Area sqft={chosen.carpetSqft} /> {t('carpet')}
                  </>
                )}
                {' · '}
                {chosen.floor === null || chosen.floor === 'GF'
                  ? floorWords(chosen.floor)
                  : t('Floor {floor}', { floor: chosen.floor })}
                {' · '}
                {t(bookingWords(chosen.booked))}
              </>
            ) : (
              t('Ask an advisor what is open to buy or lease.')
            )}
          </div>
          <div className="flex gap-sm">
            <WhatsAppLink
              to={advisor}
              about={chosen?.number}
              message={
                chosen
                  ? t('Hi, I am interested in unit {number} at {name}.', {
                      number: chosen.number,
                      name: project.name,
                    })
                  : t('Hi, I am interested in the units at {name}.', { name: project.name })
              }
            />
            <CallLink to={advisor} project={project.slug} />
          </div>
        </div>
      </div>
    </div>
  );
}
