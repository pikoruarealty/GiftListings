/**
 * Straight-line commute estimate: distance stretched for road layout, divided by a typical
 * speed, plus a fixed overhead (parking, waiting). No traffic data, so the UI must always call
 * the result an estimate. To be replaced by a routing provider.
 */
import type { CommuteService } from '../repositories/commute-service';
import type { CommuteDestination, CommuteQuery, TimeOfDay, TravelMode } from '../types';
import type { LoadCatalog } from './catalog';

const ROAD_FACTOR = 1.35;
const PROFILE: Record<TravelMode, { kmh: number; overheadMin: number; trafficWeight: number }> = {
  drive: { kmh: 28, overheadMin: 3, trafficWeight: 1 },
  two_wheeler: { kmh: 26, overheadMin: 2, trafficWeight: 0.6 },
  transit: { kmh: 22, overheadMin: 9, trafficWeight: 0.3 },
  walk: { kmh: 4.8, overheadMin: 0, trafficWeight: 0 },
};
const PEAK_EXTRA: Record<Exclude<TimeOfDay, 'now'>, number> = {
  morning_peak: 0.4,
  evening_peak: 0.5,
  off_peak: 0,
};

/** "Now" resolved on Indian Standard Time, wherever the server runs. */
export function resolveTimeOfDay(t: TimeOfDay, now = new Date()): Exclude<TimeOfDay, 'now'> {
  if (t !== 'now') return t;
  const hour = new Date(now.getTime() + 5.5 * 3_600_000).getUTCHours();
  if (hour >= 8 && hour < 11) return 'morning_peak';
  if (hour >= 17 && hour < 21) return 'evening_peak';
  return 'off_peak';
}

function straightKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function estimateMinutes(
  destinations: CommuteDestination[],
  from: { lat: number | null; lng: number | null },
  query: Pick<CommuteQuery, 'destinationId' | 'travelMode' | 'timeOfDay'>,
): number | null {
  const to = destinations.find((d) => d.id === query.destinationId);
  if (!to || from.lat == null || from.lng == null) return null;
  const profile = PROFILE[query.travelMode];
  const km = straightKm({ lat: from.lat, lng: from.lng }, to) * ROAD_FACTOR;
  const traffic = 1 + PEAK_EXTRA[resolveTimeOfDay(query.timeOfDay)] * profile.trafficWeight;
  return Math.max(1, Math.round((km / profile.kmh) * 60 * traffic + profile.overheadMin));
}

export function createCommuteService(load: LoadCatalog): CommuteService {
  return {
    async listDestinations() {
      return (await load()).destinations;
    },
    async estimate(from, destinationId, travelMode, timeOfDay) {
      const { destinations } = await load();
      return estimateMinutes(destinations, from, { destinationId, travelMode, timeOfDay });
    },
  };
}
