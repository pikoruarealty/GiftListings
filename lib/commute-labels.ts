import type { Journey, TravelMode } from '@/data/types';
import { formatDistanceKm } from '@/lib/format';

export const TRAVEL_MODE_LABEL: Record<TravelMode, string> = {
  drive: 'Car',
  walk: 'Walking',
};

const BY: Record<TravelMode, string> = {
  drive: 'by car',
  walk: 'on foot',
};

/** Always "About …": routed on roads, without traffic, never a measured journey. */
export function commuteText(journey: Journey, mode: TravelMode, destination: string): string {
  return `About ${journey.minutes} min, ${formatDistanceKm(journey.distanceKm)} ${BY[mode]} to ${destination}`;
}
