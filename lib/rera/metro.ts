/**
 * The city a buyer searches by, from the regulator's district and the project's
 * position (owner direction, 2026-10-09): the METRO area, not the district. Adani
 * Shantigram sits in Gandhinagar district but is sold, and searched, as Ahmedabad.
 *
 * Only a suggestion for an admin to confirm, never a reading: a project within a
 * metro's reach whose district belongs to that metro takes the metro's name; the
 * capital's own centre stays Gandhinagar. Anything else gives nothing, and the city
 * is left for the brochure or the admin.
 */

interface Point {
  lat: number;
  lng: number;
}

interface MetroArea {
  city: string;
  districts: readonly string[];
  centre: Point;
  radiusKm: number;
  /** Cities inside the metro's reach that buyers name for themselves. */
  own: readonly { city: string; centre: Point; radiusKm: number }[];
}

const METRO_AREAS: readonly MetroArea[] = [
  {
    city: 'Ahmedabad',
    districts: ['ahmedabad', 'gandhinagar'],
    centre: { lat: 23.0225, lng: 72.5714 },
    radiusKm: 30,
    own: [
      {
        city: 'Gandhinagar',
        centre: { lat: 23.2156, lng: 72.6369 },
        radiusKm: 8,
      },
    ],
  },
];

const distanceKm = (a: Point, b: Point): number => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

export const metroCityOf = (district: string | null, position: Point | null): string | null => {
  const named = district?.trim().toLowerCase() ?? null;
  for (const metro of METRO_AREAS) {
    if (named !== null && !metro.districts.includes(named)) continue;
    if (position === null) {
      // Without a position only the metro's own district is certain.
      return named === metro.city.toLowerCase() ? metro.city : null;
    }
    for (const own of metro.own) {
      if (distanceKm(position, own.centre) <= own.radiusKm) return own.city;
    }
    if (distanceKm(position, metro.centre) <= metro.radiusKm) return metro.city;
  }
  return null;
};
