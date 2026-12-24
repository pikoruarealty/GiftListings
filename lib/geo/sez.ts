/**
 * The GIFT SEZ line from the city's own master plan; everything else in GIFT City is the
 * Domestic Tariff Area. It is placed to within about 20 m, so it is for drawing on a map: which
 * zone a project is in comes from the project's own record, never from this outline.
 */
import outline from './sez-outline.json';

export const SEZ_OUTLINE = (outline.ring as [number, number][]).map(([lng, lat]) => ({ lat, lng }));

export function insideSez({ lat, lng }: { lat: number; lng: number }): boolean {
  let inside = false;
  SEZ_OUTLINE.forEach((a, i) => {
    const b = SEZ_OUTLINE.at(i - 1)!;
    if (
      a.lat > lat !== b.lat > lat &&
      lng < ((b.lng - a.lng) * (lat - a.lat)) / (b.lat - a.lat) + a.lng
    ) {
      inside = !inside;
    }
  });
  return inside;
}
