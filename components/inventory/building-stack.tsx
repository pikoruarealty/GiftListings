'use client';

/**
 * One tower drawn floor by floor, top floor first. Each cell says whether it is booked to a screen
 * reader too, and the list view says it in words.
 */
import { useRef } from 'react';
import { useAreaUnit } from '@/components/providers/device-provider';
import type { InventoryUnit } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { formatArea } from '@/lib/format';
import { heightOf } from '@/lib/inventory';
import { cn } from '@/lib/utils';

export const unitKey = (u: InventoryUnit) => `${u.block}|${u.number}`;

export const bookingWords = (booked: boolean | null) =>
  booked === null ? 'Not stated' : booked ? 'Booked' : 'Not booked';

/** What fits in a cell: the number without its tower. */
const shortNumber = (number: string) => number.split('-').at(-1)!.trim().slice(-5);

/**
 * Booked is filled, not booked is outlined, unstated is dashed. A unit the filters leave out goes
 * quiet, never faint: its number stays readable.
 */
export function cellStyle(booked: boolean | null, kept = true): string {
  if (booked === null) {
    return 'border-2 border-dashed border-field bg-surface-container-lowest text-on-surface-variant';
  }
  if (booked) {
    return kept
      ? 'border-2 border-indigo bg-indigo text-on-primary'
      : 'border-2 border-surface-container-high bg-surface-container-high text-on-surface-variant';
  }
  return kept
    ? 'border-2 border-primary bg-surface-container-lowest font-semibold text-primary'
    : 'border border-control bg-surface-container-lowest text-on-surface-variant';
}

interface Floor {
  floor: string | null;
  units: InventoryUnit[];
}

/** Top floor first; the units whose number states no floor last. */
export function floorsOf(units: InventoryUnit[]): Floor[] {
  const found = new Map<string | null, InventoryUnit[]>();
  for (const unit of units) {
    const held = found.get(unit.floor) ?? [];
    held.push(unit);
    found.set(unit.floor, held);
  }
  return [...found]
    .map(([floor, held]) => ({
      floor,
      units: held.sort((a, b) => a.number.localeCompare(b.number, 'en', { numeric: true })),
    }))
    .sort((a, b) => (heightOf(b.floor) ?? -1) - (heightOf(a.floor) ?? -1));
}

export function BuildingStack({
  units,
  matching,
  selected,
  onSelect,
}: {
  units: InventoryUnit[];
  /** Units the filters keep; the rest stay, quiet. */
  matching: Set<string>;
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  const t = useT();
  const [unit] = useAreaUnit();
  const root = useRef<HTMLDivElement>(null);
  const floors = floorsOf(units);
  // One cell is in the tab order; the arrows move between them.
  const stop = selected && units.some((u) => unitKey(u) === selected) ? selected : null;
  const first = stop ?? (floors[0] ? unitKey(floors[0].units[0]!) : null);

  function move(event: React.KeyboardEvent<HTMLButtonElement>, row: number, column: number) {
    const step: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const by = step[event.key];
    if (!by) return;
    event.preventDefault();
    const nextRow = Math.min(Math.max(row + by[0], 0), floors.length - 1);
    const nextColumn = Math.min(Math.max(column + by[1], 0), floors[nextRow]!.units.length - 1);
    root.current?.querySelector<HTMLButtonElement>(`[data-at="${nextRow}-${nextColumn}"]`)?.focus();
  }

  return (
    <div ref={root} className="relative overflow-x-auto pb-md">
      <ol className="flex min-w-max flex-col gap-xs">
        {floors.map((floor, row) => (
          <li key={floor.floor ?? 'unknown'} className="flex items-start gap-sm">
            <span className="sticky left-0 z-10 flex min-h-[44px] w-[52px] shrink-0 items-center justify-end bg-surface pr-xs text-label-md text-on-surface-variant tabular-nums">
              {floor.floor === null ? (
                <span aria-label={t('Floor not known')}>?</span>
              ) : floor.floor === 'GF' ? (
                <span aria-label={t('Ground')}>G</span>
              ) : (
                <span aria-label={t('Floor {floor}', { floor: floor.floor })}>{floor.floor}</span>
              )}
            </span>
            {/* Unread floors wrap: they are not one floor of the building. */}
            <ul
              className={cn(
                'flex gap-xs',
                floor.floor === null && 'max-w-[min(70vw,48rem)] flex-wrap',
              )}
            >
              {floor.units.map((u, column) => {
                const key = unitKey(u);
                const chosen = key === selected;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      data-at={`${row}-${column}`}
                      tabIndex={key === first ? 0 : -1}
                      onKeyDown={(e) => move(e, row, column)}
                      onClick={() => onSelect(key)}
                      aria-pressed={chosen}
                      aria-label={`${u.number}, ${localWords(formatArea(u.carpetSqft, unit), t)}, ${t(bookingWords(u.booked))}`}
                      className={cn(
                        'flex min-h-[44px] w-[56px] items-center justify-center rounded-sm text-label-md tabular-nums',
                        cellStyle(u.booked, matching.has(key)),
                        chosen && 'outline-[3px] outline-offset-1 outline-on-surface outline-solid',
                      )}
                    >
                      {shortNumber(u.number)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
