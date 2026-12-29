/** The unit filters as they sit in the address: `/units?mode=commercial&min=500`. */
import type { BookingFilter, InventoryQuery, Stage } from '@/data/types';
import type { RawParams } from './listings-params';

const STAGES: Stage[] = ['upcoming', 'new_launch', 'under_construction', 'ready_to_move'];

const one = (value: RawParams[string]) => (typeof value === 'string' ? value : undefined);
const slug = (value: RawParams[string]) => {
  const text = one(value);
  return text && /^[a-z0-9-]{1,80}$/.test(text) ? text : undefined;
};
const whole = (value: RawParams[string], from: number, to: number) => {
  const text = one(value);
  const n = text && /^\d+$/.test(text) ? Number(text) : NaN;
  return n >= from && n <= to ? n : undefined;
};

export function parseInventoryParams(raw: RawParams): InventoryQuery {
  const status = one(raw.status);
  const stage = one(raw.stage) as Stage | undefined;
  return {
    mode: one(raw.mode) === 'commercial' ? 'commercial' : 'residential',
    status: (status === 'booked' || status === 'all' ? status : 'not_booked') as BookingFilter,
    minSqft: whole(raw.min, 1, 1_000_000),
    maxSqft: whole(raw.max, 1, 1_000_000),
    minFloor: whole(raw.from, 0, 99),
    maxFloor: whole(raw.to, 0, 99),
    projectSlug: slug(raw.project),
    developerSlug: slug(raw.developer),
    blockSlug: slug(raw.block),
    stage: stage && STAGES.includes(stage) ? stage : undefined,
    completionBy: whole(raw.by, 2000, 2100),
  };
}

/** The query as an address; whatever is at its usual value is left out. */
export function inventoryQueryString(query: InventoryQuery): string {
  const pairs: [string, string | number | undefined][] = [
    ['mode', query.mode === 'commercial' ? 'commercial' : undefined],
    ['status', query.status === 'not_booked' ? undefined : query.status],
    ['min', query.minSqft],
    ['max', query.maxSqft],
    ['from', query.minFloor],
    ['to', query.maxFloor],
    ['project', query.projectSlug],
    ['developer', query.developerSlug],
    ['block', query.blockSlug],
    ['stage', query.stage],
    ['by', query.completionBy],
  ];
  return new URLSearchParams(
    pairs.flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]])),
  ).toString();
}

export function inventoryHref(query: InventoryQuery): string {
  const text = inventoryQueryString(query);
  return text ? `/units?${text}` : '/units';
}

/** How many of the filters narrow the list (side and booked-or-not are always set). */
export const narrowing = (q: InventoryQuery): number =>
  [
    q.minSqft ?? q.maxSqft,
    q.minFloor ?? q.maxFloor,
    q.projectSlug,
    q.developerSlug,
    q.blockSlug,
    q.stage,
    q.completionBy,
  ].filter((v) => v !== undefined).length;
