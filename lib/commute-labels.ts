import type { Journey, TravelMode } from '@/data/types';
import { formatDistanceKm } from '@/lib/format';
import { english, type Values } from '@/i18n/key';
import { localWords } from '@/i18n/words';

export const TRAVEL_MODE_LABEL: Record<TravelMode, string> = {
  drive: 'Car',
  walk: 'Walking',
};

const BY: Record<TravelMode, string> = {
  drive: 'by car',
  walk: 'on foot',
};

/** Always "About …": routed on roads, without traffic, never a measured journey. */
export function commuteText(
  journey: Journey,
  mode: TravelMode,
  destination: string,
  t: (text: string, values?: Values) => string = english,
): string {
  return t('About {minutes} min, {distance} {by} to {place}', {
    minutes: journey.minutes,
    distance: localWords(formatDistanceKm(journey.distanceKm), t),
    by: t(BY[mode]),
    place: t(destination),
  });
}
