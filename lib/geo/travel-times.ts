/**
 * Travel time and distance by road from many places to one, from the OpenStreetMap routers
 * (no live traffic). Show "© OpenStreetMap contributors" with the answers.
 */
import { MAP_USER_AGENT, ROUTERS } from '@/lib/config/maps';
import type { Journey, LatLng, TravelMode } from '@/data/types';
import { toKm } from './walking';

const KEEP_MS = 24 * 60 * 60 * 1000;
const MAX_KEPT = 20_000;
/** The router's table takes about a hundred points. */
const PER_REQUEST = 90;
const GAP_MS = 1100;
/** Visitors waiting on the shared router beyond this are told it is busy. */
const MAX_WAITING = 8;

const kept = new Map<string, { journey: Journey | null; at: number }>();
let queue: Promise<unknown> = Promise.resolve();
let waiting = 0;

/** One request at a time, a second apart: the router is a shared server. */
function inTurn<T>(run: () => Promise<T>): Promise<T> {
  waiting += 1;
  const mine = queue.then(run).finally(() => {
    waiting -= 1;
  });
  queue = mine.catch(() => {}).then(() => new Promise((done) => setTimeout(done, GAP_MS)));
  return mine;
}

const at = (p: LatLng) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`;
const keyOf = (from: LatLng, to: LatLng, mode: TravelMode) => `${mode}|${at(to)}|${at(from)}`;

async function ask(from: LatLng[], to: LatLng, mode: TravelMode): Promise<(Journey | null)[]> {
  const points = [...from, to].map(at).join(';');
  const sources = from.map((_, i) => i).join(';');
  const url = `${ROUTERS[mode]}/table/v1/driving/${points}?sources=${sources}&destinations=${from.length}&annotations=duration,distance`;
  const res = await fetch(url, {
    headers: { 'User-Agent': MAP_USER_AGENT },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`Router answered ${res.status}`);
  const body = (await res.json()) as {
    code: string;
    durations?: (number | null)[][];
    distances?: (number | null)[][];
  };
  if (body.code !== 'Ok') throw new Error(`Router answered ${body.code}`);
  return from.map((_, i) => {
    const seconds = body.durations?.[i]?.[0];
    const metres = body.distances?.[i]?.[0];
    return seconds == null || metres == null
      ? null
      : { minutes: Math.max(1, Math.round(seconds / 60)), distanceKm: toKm(metres) };
  });
}

/**
 * One answer per starting point, in order; null for a point with no road there. Null altogether
 * when the router cannot be asked: half an answer would filter projects out wrongly.
 */
export async function journeyTimes(
  from: LatLng[],
  to: LatLng,
  mode: TravelMode,
  now = Date.now(),
): Promise<(Journey | null)[] | null> {
  const fresh = (p: LatLng) => {
    const held = kept.get(keyOf(p, to, mode));
    return held && now - held.at < KEEP_MS ? held : undefined;
  };
  const missing = from.filter((p) => !fresh(p));
  if (missing.length && waiting >= MAX_WAITING) return null;

  try {
    for (let i = 0; i < missing.length; i += PER_REQUEST) {
      const batch = missing.slice(i, i + PER_REQUEST);
      const answers = await inTurn(() => ask(batch, to, mode));
      if (kept.size >= MAX_KEPT) kept.clear();
      batch.forEach((p, j) => kept.set(keyOf(p, to, mode), { journey: answers[j]!, at: now }));
    }
  } catch (cause) {
    console.error('travel times', cause instanceof Error ? cause.message : cause);
    return null;
  }
  return from.map((p) => kept.get(keyOf(p, to, mode))?.journey ?? null);
}
