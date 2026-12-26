/**
 * The amenities a search can ask for, by the icon groups in lib/amenity-icons: developers name
 * one thing many ways, so a project has a feature when any of its amenities falls in that group.
 */
import { amenityIconKey, type AmenityIconKey } from '@/lib/amenity-icons';

export const FEATURES = {
  pool: 'Swimming pool',
  gym: 'Gym',
  garden: 'Garden',
  kids: 'Kids play area',
  parking: 'Parking',
  ev: 'EV charging',
  lounge: 'Clubhouse or lounge',
  spa: 'Spa',
  yoga: 'Yoga space',
  racket: 'Tennis or badminton',
  cricket: 'Cricket',
  run: 'Jogging or walking track',
  security: 'Security',
  library: 'Library',
  cafe: 'Cafe',
  dining: 'Dining',
  banquet: 'Banquet hall',
  cinema: 'Mini theatre',
  games: 'Games room',
  work: 'Co-working space',
  meeting: 'Meeting room',
  medical: 'Medical help',
  pet: 'Pet area',
  senior: 'Seniors’ area',
} as const satisfies Partial<Record<AmenityIconKey, string>>;

export type Feature = keyof typeof FEATURES;

export const isFeature = (value: string): value is Feature => Object.hasOwn(FEATURES, value);

/** The features a project's amenity names add up to. */
export function featuresOf(labels: string[]): Set<Feature> {
  return new Set(labels.map(amenityIconKey).filter((key): key is Feature => isFeature(key)));
}
