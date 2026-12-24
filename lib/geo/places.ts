/** Places found by name on OpenStreetMap, through Photon. */
import { MAP_USER_AGENT, PLACE_SEARCH_URL, SEARCH_AREA } from '@/lib/config/maps';
import { GIFT_METRO } from '@/lib/config/gift-city';
import type { PlaceSuggestion } from '@/data/types';

const KEEP_MS = 60 * 60 * 1000;
const MAX_KEPT = 500;
const kept = new Map<string, { places: PlaceSuggestion[]; at: number }>();

interface Feature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_type?: string;
    osm_id?: number;
    name?: string;
    street?: string;
    district?: string;
    city?: string;
  };
}

/** The named places in Photon's answer, one of each name and whereabouts. */
export function toSuggestions(body: unknown): PlaceSuggestion[] {
  const features = (body as { features?: Feature[] } | null)?.features ?? [];
  const seen = new Set<string>();
  return features.flatMap((feature) => {
    const about = feature.properties ?? {};
    const [lng, lat] = feature.geometry?.coordinates ?? [];
    if (!about.name || typeof lat !== 'number' || typeof lng !== 'number') return [];
    const detail =
      [...new Set([about.street, about.district, about.city])]
        .filter((part) => part && part !== about.name)
        .join(', ') || null;
    const same = `${about.name}|${detail}`;
    if (seen.has(same)) return [];
    seen.add(same);
    return [{ id: `${about.osm_type}${about.osm_id}`, name: about.name, detail, lat, lng }];
  });
}

/** Null when the search does not answer, so the visitor is told rather than shown "nothing". */
export async function searchPlaces(
  text: string,
  now = Date.now(),
): Promise<PlaceSuggestion[] | null> {
  const query = text.trim().toLowerCase();
  const held = kept.get(query);
  if (held && now - held.at < KEEP_MS) return held.places;

  const url = new URL(PLACE_SEARCH_URL);
  const { west, south, east, north } = SEARCH_AREA;
  url.search = new URLSearchParams({
    q: query,
    limit: '8',
    lang: 'en',
    lat: String(GIFT_METRO.lat),
    lon: String(GIFT_METRO.lng),
    bbox: `${west},${south},${east},${north}`,
  }).toString();
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': MAP_USER_AGENT },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return null;
    const places = toSuggestions(await res.json());
    if (kept.size >= MAX_KEPT) kept.clear();
    kept.set(query, { places, at: now });
    return places;
  } catch {
    return null;
  }
}
