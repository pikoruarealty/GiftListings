/**
 * What a listing still needs, for the admin's list and checklist. The first group is what
 * publishing requires (lib/rules/publish); the second is what makes a page worth reading.
 */
import { reraProblem, type ReraFacts } from '@/lib/rules/publish';
import type { UnitKind } from '@/data/types';

export interface ChecklistInput extends ReraFacts {
  overview: string;
  units: {
    unitKind: UnitKind;
    bedrooms: number | null;
    priced: boolean;
  }[];
  photos: number;
  brochure: boolean;
  amenities: number;
  onMap: boolean;
  details: number;
}

export interface ChecklistItem {
  key: string;
  /** What is missing, in as few words as a label can carry. */
  short: string;
  label: string;
  done: boolean;
  needed: boolean;
  /** The project tab where it is filled in. */
  tab: string;
}

const HOMES: UnitKind[] = ['apartment', 'penthouse'];

export function checklistOf(p: ChecklistInput): ChecklistItem[] {
  const homes = p.units.filter((u) => HOMES.includes(u.unitKind));
  const item = (
    key: string,
    short: string,
    label: string,
    done: boolean,
    tab: string,
    needed = false,
  ): ChecklistItem => ({ key, short, label, done, tab, needed });

  return [
    item('description', 'Description', 'A description', !!p.overview, 'description', true),
    item('units', 'Unit types', 'At least one unit type', p.units.length > 0, 'units', true),
    item(
      'rera',
      'RERA',
      'A RERA registration, or why none is needed',
      !reraProblem(p),
      'rera',
      true,
    ),
    item('photos', 'Photos', 'Photos', p.photos > 0, 'photos'),
    item('brochure', 'Brochure', 'A brochure, read or attached', p.brochure, 'files'),
    ...(homes.length
      ? [
          item(
            'bedrooms',
            'Bedrooms',
            'Bedrooms on every home',
            homes.every((u) => u.bedrooms != null),
            'units',
          ),
        ]
      : []),
    item(
      'price',
      'Price or rent',
      'A price or rent on every unit type',
      p.units.length > 0 && p.units.every((u) => u.priced),
      'units',
    ),
    item('amenities', 'Amenities', 'Amenities', p.amenities > 0, 'amenities'),
    item('map', 'Map position', 'A place on the map', p.onMap, 'location'),
    item('details', 'Building details', 'Building details such as lifts', p.details > 0, 'details'),
  ];
}

export const progressOf = (items: ChecklistItem[]) => ({
  done: items.filter((i) => i.done).length,
  total: items.length,
});
