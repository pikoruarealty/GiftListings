/**
 * Walking distance along OpenStreetMap roads to the GIFT City metro station, from a shared
 * fair-use router: fine for one project at a time. Show "© OpenStreetMap contributors" with it.
 */
import { GIFT_METRO } from '@/lib/config/gift-city';

const ROUTER = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot';

/** Metres by road, or null when the router cannot say. */
export async function walkToMetroMetres(lat: number, lng: number): Promise<number | null> {
  const url = `${ROUTER}/${lng},${lat};${GIFT_METRO.lng},${GIFT_METRO.lat}?overview=false`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'listing-research/1.0' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { routes?: { distance: number }[] };
    return body.routes?.[0]?.distance ?? null;
  } catch {
    return null;
  }
}

/** To one decimal place, as the site shows it. */
export const toKm = (metres: number) => Math.round(metres / 100) / 10;
