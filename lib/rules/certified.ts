/**
 * The "GCD Certified" stamp: what a listing must have, in one place. It is worked out from the
 * listing itself whenever a page is built: nobody ticks it, developers cannot buy it, and it
 * lapses by itself when a date goes stale. It says the listing is complete and current, not that
 * the building or developer is good.
 */
import type { CriterionResult, IsoDate, OfferMode, RegZoneConfidence, Stage } from '@/data/types';
import { daysBetween } from '@/lib/dates';
import { isPlaceholder } from '@/lib/placeholders';

export const CERTIFIED_NAME = 'GCD Certified';

export const CERTIFIED_MEANING =
  'GCD Certified means this listing is complete and up to date. It is not a rating of the building or a promise about the developer.';

/** How long a dated fact counts as current, in days. */
export const RERA_FRESH_DAYS = 90;
export const PRICE_FRESH_DAYS = 90;
export const MIN_PICTURES = 3;

export const CRITERIA = [
  {
    key: 'rera',
    title: 'RERA registered',
    text: `Registered with RERA, with its record read from GujRERA in the last ${RERA_FRESH_DAYS} days. A completed building that needs no registration also counts.`,
  },
  {
    key: 'carpet',
    title: 'Carpet area for every unit',
    text: 'Every unit type states its carpet area, not only a saleable figure.',
  },
  { key: 'plans', title: 'Floor plans', text: 'Floor plans are on the listing to see.' },
  {
    key: 'brochure',
    title: "Developer's brochure",
    text: "The developer's own brochure can be read on the site.",
  },
  {
    key: 'pictures',
    title: 'Pictures of the building',
    text: `At least ${MIN_PICTURES} pictures of this building; drawings of what is not built yet are marked as such.`,
  },
  {
    key: 'price',
    title: 'Price shown',
    text: `Every unit type shows a price or a monthly amount, not "Price on request", dated within the last ${PRICE_FRESH_DAYS} days.`,
  },
  {
    key: 'location',
    title: 'Location confirmed',
    text: 'On the map, with its SEZ or DTA zone confirmed.',
  },
  {
    key: 'completion',
    title: 'Completion date not missed',
    text: 'Ready to move, or its completion date has not passed.',
  },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]['key'];

export interface CertificationFacts {
  /** When each registration was last read from GujRERA. */
  reraSynced: (string | null)[];
  reraExempt: boolean;
  units: {
    carpetStated: boolean;
    offerModes: OfferMode[];
    /** A sale price is shown, or, where it is not for sale, a monthly amount. */
    priced: boolean;
  }[];
  floorPlans: number;
  hasBrochure: boolean;
  /** Pictures of the building, placeholders not counted. */
  pictures: number;
  priceAsOf: IsoDate | null;
  onMap: boolean;
  zoneConfidence: RegZoneConfidence;
  stage: Stage;
  completionDate: IsoDate | null;
}

/** What the rule needs, read from a project and its rows: the same for the site and the admin. */
export function certificationFacts(
  project: {
    reraExemption?: string | null;
    possessionDate: IsoDate | null;
    lat: number | null;
    lng: number | null;
    regZoneConfidence: RegZoneConfidence;
    stage: Stage;
  },
  registrations: {
    lastSyncedAt: string | Date | null;
    declaredCompletionDate: IsoDate | null;
  }[],
  units: {
    areaBasis?: 'carpet' | 'not_stated';
    offerModes: OfferMode[];
    priceOnRequest: boolean;
    priceMinInr: number | null;
    rentMinInr: number | null;
  }[],
  media: { kind: string; url: string | null }[],
  priceAsOf: IsoDate | null,
): CertificationFacts {
  const declared = registrations
    .flatMap((r) => r.declaredCompletionDate ?? [])
    .sort()
    .at(-1);
  return {
    reraSynced: registrations.map((r) =>
      r.lastSyncedAt instanceof Date ? r.lastSyncedAt.toISOString() : r.lastSyncedAt,
    ),
    reraExempt: !!project.reraExemption,
    units: units.map((u) => ({
      carpetStated: u.areaBasis !== 'not_stated',
      offerModes: u.offerModes,
      priced: u.offerModes.includes('buy')
        ? !u.priceOnRequest && u.priceMinInr != null
        : u.rentMinInr != null,
    })),
    floorPlans: media.filter((m) => m.kind === 'floor_plan').length,
    hasBrochure: media.some((m) => m.kind === 'brochure'),
    pictures: media.filter((m) => m.kind === 'photo' && !isPlaceholder(m.url)).length,
    priceAsOf,
    onMap: project.lat != null && project.lng != null,
    zoneConfidence: project.regZoneConfidence,
    stage: project.stage,
    completionDate: project.possessionDate ?? declared ?? null,
  };
}

export function certification(facts: CertificationFacts, today: IsoDate): CriterionResult[] {
  // A date in the future proves nothing.
  const within = (date: string | null, days: number) => {
    if (!date) return false;
    const age = daysBetween(date, today);
    return age >= 0 && age <= days;
  };
  const oldestRead = facts.reraSynced.every(Boolean)
    ? ([...facts.reraSynced].sort()[0] ?? null)
    : null;
  const { units } = facts;
  const due = facts.completionDate;
  const results: Record<CriterionKey, [boolean, IsoDate | null]> = {
    rera: facts.reraSynced.length
      ? [within(oldestRead, RERA_FRESH_DAYS), oldestRead?.slice(0, 10) ?? null]
      : [facts.reraExempt, null],
    carpet: [units.length > 0 && units.every((u) => u.carpetStated), null],
    plans: [facts.floorPlans > 0, null],
    brochure: [facts.hasBrochure, null],
    pictures: [facts.pictures >= MIN_PICTURES, null],
    price: [
      units.length > 0 && units.every((u) => u.priced) && within(facts.priceAsOf, PRICE_FRESH_DAYS),
      facts.priceAsOf,
    ],
    location: [facts.onMap && facts.zoneConfidence === 'confirmed', null],
    completion: [
      facts.stage === 'ready_to_move' || (!!due && daysBetween(today, due) >= 0),
      facts.stage === 'ready_to_move' ? null : due,
    ],
  };
  return CRITERIA.map(({ key, title }) => ({
    key,
    title,
    met: results[key][0],
    asOf: results[key][1],
  }));
}

export const isCertified = (results: CriterionResult[]) => results.every((r) => r.met);
