import type { TimeOfDay, TravelMode } from '@/data/types';

export const TRAVEL_MODE_LABEL: Record<TravelMode, string> = {
  drive: 'Car',
  two_wheeler: 'Two-wheeler',
  transit: 'Public transport',
  walk: 'Walking',
};

export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  now: 'Now',
  morning_peak: 'Morning peak (8 to 11)',
  evening_peak: 'Evening peak (5 to 9)',
  off_peak: 'Off-peak',
};

const BY: Record<TravelMode, string> = {
  drive: 'by car',
  two_wheeler: 'by two-wheeler',
  transit: 'by public transport',
  walk: 'on foot',
};

/** Always "About …": these are estimates, never measured journeys. */
export function commuteText(minutes: number, mode: TravelMode, destination: string): string {
  return `About ${minutes} min ${BY[mode]} to ${destination}`;
}
