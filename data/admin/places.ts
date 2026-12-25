/** Places added near a project, measured by car along the roads. The callers check the admin. */
import 'server-only';
import { journeyTimes } from '@/lib/geo/travel-times';
import type { LatLng } from '../types';
import { listAddedPlaces, setPlaceJourney } from '../db/project-parts';

/** Distance and minutes by car. Throws nothing: 'no-router' and 'no-road' say why there is none. */
export async function driveTo(from: LatLng, to: LatLng) {
  const answer = await journeyTimes([from], to, 'drive');
  if (!answer) return 'no-router' as const;
  return answer[0] ?? ('no-road' as const);
}

/** Measures every added place again after the project has moved. False when any could not be. */
export async function rerouteAddedPlaces(projectId: string, lat: number, lng: number) {
  let all = true;
  for (const place of await listAddedPlaces(projectId)) {
    if (place.lat == null || place.lng == null) continue;
    const journey = await driveTo({ lat, lng }, { lat: place.lat, lng: place.lng });
    if (typeof journey === 'string') all = false;
    else await setPlaceJourney(place.id, journey.distanceKm, journey.minutes);
  }
  return all;
}
