import type { Configuration, OfferMode, ProjectSummary, UnitKind } from '@/data/types';
import { PRICE_ON_REQUEST, formatMonthly } from '@/lib/format';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';

/** Wording derived from a project's unit types, for the project page. */

const PLURAL: Record<UnitKind, string> = {
  apartment: 'apartments',
  penthouse: 'penthouses',
  office: 'offices',
  full_floor_plate: 'full floors',
  coworking_managed: 'managed workspaces',
  retail_showroom: 'retail spaces',
  hospitality_unit: 'hospitality units',
};

const SHORT: Partial<Record<UnitKind, string>> = {
  retail_showroom: 'Retail',
  coworking_managed: 'Managed',
  hospitality_unit: 'Hospitality',
};

type Unit = Pick<Configuration, 'unitKind' | 'label' | 'bedrooms' | 'offerModes'>;

function joinWords(words: string[]): string {
  if (words.length < 2) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

/** The chip a unit type belongs under: "2 BHK", "Retail", "Office". */
export function unitGroup(unit: Unit): string {
  if (unit.unitKind === 'apartment' && unit.bedrooms != null) return `${unit.bedrooms} BHK`;
  return SHORT[unit.unitKind] ?? UNIT_KIND_LABEL[unit.unitKind];
}

/** Card title: a bare "2 BHK" gains its kind; descriptive labels are kept. */
export function unitTitle(unit: Unit): string {
  return /^\d+ BHK$/.test(unit.label)
    ? `${unit.label} ${UNIT_KIND_LABEL[unit.unitKind]}`
    : unit.label;
}

export function offerModesOf(units: Unit[]): OfferMode[] {
  const all = new Set(units.flatMap((u) => u.offerModes));
  return (['buy', 'rent', 'lease'] as const).filter((m) => all.has(m));
}

const FOR_WORD: Record<OfferMode, string> = { buy: 'sale', rent: 'rent', lease: 'lease' };

/** "2 and 3 BHK apartments for sale or rent in Block 41, Zone 4" */
export function projectHeadline(units: Unit[], blockName: string): string {
  const kinds = [...new Set(units.map((u) => u.unitKind))];
  const names = kinds.map((kind) => {
    if (kind !== 'apartment') return PLURAL[kind];
    const beds = [
      ...new Set(
        units
          .filter((u) => u.unitKind === kind && u.bedrooms != null)
          .map((u) => u.bedrooms as number),
      ),
    ].sort((a, b) => a - b);
    return beds.length ? `${joinWords(beds.map(String))} BHK ${PLURAL[kind]}` : PLURAL[kind];
  });
  const subject = joinWords(names) || 'Units';
  const offers = offerModesOf(units).map((m) => FOR_WORD[m]);
  const forPart = offers.length ? ` for ${offers.join(' or ')}` : '';
  const text = `${subject}${forPart} in ${blockName}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Smallest and largest of a set of optional numbers, or nulls. */
export function minMax(values: (number | null)[]): { min: number | null; max: number | null } {
  const known = values.filter((v): v is number => v != null);
  return known.length
    ? { min: Math.min(...known), max: Math.max(...known) }
    : { min: null, max: null };
}

/** "Rent ₹28,000 – ₹48,000 / month", one line for each of rent and lease on offer. */
export function monthlyLines(project: Pick<ProjectSummary, 'offerModes' | 'monthly'>): string[] {
  return project.offerModes.flatMap((offer) => {
    if (offer === 'buy') return [];
    const range = project.monthly[offer];
    const amount = range ? formatMonthly(range) : PRICE_ON_REQUEST.toLowerCase();
    return [`${OFFER_MODE_LABEL[offer]} ${amount}`];
  });
}
