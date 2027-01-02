import type {
  Configuration,
  Mode,
  OfferMode,
  ProjectSummary,
  UnitKind,
  UnitType,
} from '@/data/types';
import { formatAreaRange, formatInrRange } from '@/lib/format';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';
import { bedsIn, BY_SIZE, HOMES, plainName, unnamed } from '@/lib/units/names';
import { english, type Values } from '@/i18n/key';

/** Wording derived from a project's unit types, for the project page. */

const PLURAL: Record<UnitKind, string> = {
  apartment: 'apartments',
  penthouse: 'penthouses',
  office: 'offices',
  full_floor_plate: 'full floors',
  coworking_managed: 'managed workspaces',
  retail_showroom: 'retail spaces',
  restaurant: 'restaurants',
  hospitality_unit: 'hospitality units',
};

const SHORT: Partial<Record<UnitKind, string>> = {
  retail_showroom: 'Retail',
  coworking_managed: 'Managed',
  hospitality_unit: 'Hospitality',
};

type Unit = Pick<Configuration, 'unitKind' | 'label' | 'bedrooms' | 'offerModes'>;

/** A translator; code with no visitor's language writes English. */
type T = (text: string, values?: Values) => string;

export function joinWords(words: string[], t: T = english): string {
  if (words.length < 2) return words.join('');
  return t('{list} and {last}', { list: words.slice(0, -1).join(', '), last: words.at(-1)! });
}

const TYPE_WORD: Record<UnitKind, string> = {
  apartment: 'Apartments',
  penthouse: 'Penthouses',
  office: 'Offices',
  full_floor_plate: 'Full floors',
  coworking_managed: 'Managed offices',
  retail_showroom: 'Shops',
  restaurant: 'Restaurants',
  hospitality_unit: 'Serviced units',
};

/** Bedrooms as they are said: a "1.5 BHK" is kept as 1, for the filters, and read as 1.5. */
const bedsOf = (unit: Pick<Unit, 'label' | 'bedrooms'>) =>
  unit.bedrooms == null ? null : (bedsIn(unit.label) ?? unit.bedrooms);

/** A published copy may still hold a size as a home's name: it is never shown as one. */
const nameOf = (unit: Pick<Unit, 'unitKind' | 'label'>) =>
  BY_SIZE.test(unit.label) ? plainName(unit.unitKind) : unit.label;

/** The distinct kinds in a list of units, in the order they first appear. */
export function unitTypesOf(units: (UnitType & { label?: string })[]): UnitType[] {
  const seen = new Map<string, UnitType>();
  for (const { unitKind, bedrooms, label = '' } of units) {
    const beds = unitKind === 'apartment' ? bedsOf({ label, bedrooms }) : null;
    seen.set(`${unitKind}:${beds}`, { unitKind, bedrooms: beds });
  }
  return [...seen.values()];
}

/** "2, 3 BHK" or "Shops, Offices": a project's unit types in one short line. */
export function unitTypesText(types: UnitType[], t: T = english): string {
  const beds = types
    .flatMap((t) => (t.unitKind === 'apartment' && t.bedrooms != null ? [t.bedrooms] : []))
    .sort((a, b) => a - b);
  const words = types
    .filter((t) => t.unitKind !== 'apartment' || t.bedrooms == null)
    .map((type) => t(TYPE_WORD[type.unitKind]));
  return [...(beds.length ? [`${beds.join(', ')} BHK`] : []), ...words].join(', ');
}

/** The chip a unit type belongs under: "2 BHK", "Retail", "Office". */
export function unitGroup(unit: Unit, t: T = english): string {
  if (unit.unitKind === 'apartment' && unit.bedrooms != null) return `${bedsOf(unit)} BHK`;
  return t(SHORT[unit.unitKind] ?? UNIT_KIND_LABEL[unit.unitKind]);
}

/** Card title: a bare "2 BHK" gains its kind; descriptive labels are kept. */
export function unitTitle(unit: Unit, t: T = english): string {
  return /^\d+(\.5)? BHK$/.test(unit.label)
    ? `${unit.label} ${t(UNIT_KIND_LABEL[unit.unitKind])}`
    : t(nameOf(unit));
}

/** A home's name in a list to pick from: a bare "Apartment" is told apart by its size. */
export function unitChoice(
  unit: Pick<Configuration, 'label'> &
    Partial<Pick<Configuration, 'unitKind' | 'carpetAreaSqft' | 'carpetAreaMaxSqft'>>,
  t: T = english,
): string {
  const name = nameOf({ label: unit.label, unitKind: unit.unitKind ?? 'apartment' });
  if (!/^(apartment|penthouse)$/i.test(name) || !unit.carpetAreaSqft) return name;
  const size = formatAreaRange(unit.carpetAreaSqft, unit.carpetAreaMaxSqft, 'sqft');
  return `${t(name)}, ${size}`;
}

/**
 * What the project page lists (user, 2027-01-02: only the layouts we have): every unit type but a
 * home we know by its size alone, with no configuration and no floor plan. The rest stay stored,
 * for sizes, counts and searches.
 */
export function listedUnits<
  U extends Pick<Configuration, 'unitKind' | 'label' | 'bedrooms' | 'floorPlanMediaId'>,
>(units: U[], planIds: ReadonlySet<string>): { listed: U[]; unlisted: U[] } {
  const known = (u: U) =>
    !HOMES.includes(u.unitKind) ||
    u.bedrooms != null ||
    !unnamed(u.label) ||
    (u.floorPlanMediaId != null && planIds.has(u.floorPlanMediaId));
  return { listed: units.filter(known), unlisted: units.filter((u) => !known(u)) };
}

/** The sizes of what is not listed: each where there are few, else the smallest and largest. */
export function sizesLeft(
  units: Pick<Configuration, 'carpetAreaSqft' | 'carpetAreaMaxSqft'>[],
): { each: number[] } | { min: number; max: number } {
  const sizes = [
    ...new Set(units.flatMap((u) => [u.carpetAreaSqft, u.carpetAreaMaxSqft ?? u.carpetAreaSqft])),
  ].sort((a, b) => a - b);
  const ranged = units.some((u) => u.carpetAreaMaxSqft != null);
  return sizes.length > 3 || ranged ? { min: sizes[0]!, max: sizes.at(-1)! } : { each: sizes };
}

export function offerModesOf(units: Unit[]): OfferMode[] {
  const all = new Set(units.flatMap((u) => u.offerModes));
  return (['buy', 'rent', 'lease'] as const).filter((m) => all.has(m));
}

const FOR_WORD: Record<OfferMode, string> = { buy: 'sale', rent: 'rent', lease: 'lease' };

/** "2 and 3 BHK apartments for sale or rent in Block 41, Zone 4" */
export function projectHeadline(units: Unit[], blockName: string, t: T = english): string {
  const kinds = [...new Set(units.map((u) => u.unitKind))];
  const names = kinds.map((kind) => {
    if (kind !== 'apartment') return t(PLURAL[kind]);
    const beds = [
      ...new Set(
        units.filter((u) => u.unitKind === kind && u.bedrooms != null).map((u) => bedsOf(u)!),
      ),
    ].sort((a, b) => a - b);
    return beds.length
      ? `${joinWords(beds.map(String), t)} BHK ${t(PLURAL[kind])}`
      : t(PLURAL[kind]);
  });
  const subject = joinWords(names, t) || t('Units');
  const offers = offerModesOf(units).map((m) => t(FOR_WORD[m]));
  const list = offers.reduce(
    (all, last) => (all ? t('{list} or {last}', { list: all, last }) : last),
    '',
  );
  const text = offers.length
    ? t('{subject} for {offers} in {place}', { subject, offers: list, place: blockName })
    : t('{subject} in {place}', { subject, place: blockName });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Smallest and largest of a set of optional numbers, or nulls. */
export function minMax(values: (number | null)[]): { min: number | null; max: number | null } {
  const known = values.filter((v): v is number => v != null);
  return known.length
    ? { min: Math.min(...known), max: Math.max(...known) }
    : { min: null, max: null };
}

/**
 * The one monthly line a card shows: rent in Residential, lease in Commercial (the offers each
 * mode has). Null when the project has none. "Rent ₹28,000 – ₹48,000 / month"
 */
export function monthlyLine(
  project: Pick<ProjectSummary, 'offerModes' | 'monthly'>,
  mode: Mode,
  amounts: (minInr: number, maxInr: number) => string = formatInrRange,
  t: T = english,
): string | null {
  const offer = mode === 'residential' ? 'rent' : 'lease';
  if (!project.offerModes.includes(offer)) return null;
  const range = project.monthly[offer];
  const name = t(OFFER_MODE_LABEL[offer]);
  return range
    ? t('{offer} {amount} / month', { offer: name, amount: amounts(range.minInr, range.maxInr) })
    : t('{offer} on request', { offer: name });
}
