/**
 * Walking distance along OpenStreetMap roads to the GIFT City metro station, from a shared
 * fair-use router: fine for one project at a time. Show "© OpenStreetMap contributors" with it.
 */
import { GIFT_METRO, LANDMARKS } from '@/lib/config/gift-city';
import { MAP_USER_AGENT, ROUTERS } from '@/lib/config/maps';

const ROUTER = `${ROUTERS.walk}/route/v1/foot`;

type Point = { lat: number; lng: number };

/** Metres by road between two points, or null when the router cannot say. */
export async function walkMetres(from: Point, to: Point): Promise<number | null> {
  const url = `${ROUTER}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': MAP_USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { routes?: { distance: number }[] };
    return body.routes?.[0]?.distance ?? null;
  } catch {
    return null;
  }
}

export const walkToMetroMetres = (lat: number, lng: number) => walkMetres({ lat, lng }, GIFT_METRO);

/** Straight-line metres, only to tell when a project is itself the landmark. */
const apart = (a: Point, b: Point) =>
  Math.hypot((a.lat - b.lat) * 110_700, (a.lng - b.lng) * 102_400);

/**
 * The well-known place closest by road, leaving out the project itself. Null when any route
 * fails: a nearest worked out from half the answers would be wrong.
 */
export async function nearestLandmark(from: Point) {
  let best: (Point & { name: string; metres: number }) | null = null;
  for (const place of LANDMARKS) {
    if (apart(from, place) < 90) continue;
    const metres = await walkMetres(from, place);
    if (metres == null) return null;
    if (!best || metres < best.metres) best = { ...place, metres };
    // The router is a shared fair-use server.
    await new Promise((done) => setTimeout(done, 1100));
  }
  return best;
}

/** To one decimal place, as the site shows it. */
export const toKm = (metres: number) => Math.round(metres / 100) / 10;
