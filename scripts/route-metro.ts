/**
 * Walking distance along OpenStreetMap roads from each real project to the GIFT City metro
 * station, written into data/real/projects.json. Run it when a project is added or moved:
 * `bun run metro:route`, then `bun run db:seed`.
 *
 * The router is a shared fair-use server: fine for a few projects, one request a second.
 * A route starts from the plot's centre, not its gate.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { GIFT_METRO } from '../lib/config/gift-city';

const FILE = new URL('../data/real/projects.json', import.meta.url);
const ROUTER = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot';

interface Data {
  projects: { id: string; slug: string; name: string; lat: number | null; lng: number | null }[];
  nearbyPlaces: { projectId: string; category: string }[];
}

const data = JSON.parse(readFileSync(FILE, 'utf8')) as Data;
const metro: Data['nearbyPlaces'] = [];

for (const project of data.projects) {
  if (project.lat == null || project.lng == null) {
    console.log(`${project.name}: no coordinates, skipped`);
    continue;
  }
  const url = `${ROUTER}/${project.lng},${project.lat};${GIFT_METRO.lng},${GIFT_METRO.lat}?overview=false`;
  const res = await fetch(url, { headers: { 'User-Agent': 'listing-research/1.0' } });
  const route = res.ok
    ? ((await res.json()) as { routes?: { distance: number }[] }).routes?.[0]
    : undefined;
  // Stop without writing: a half-updated file would look complete.
  if (!route) throw new Error(`No route for ${project.name} (HTTP ${res.status}).`);

  const distanceKm = Math.round(route.distance / 100) / 10;
  console.log(`${project.name}: ${Math.round(route.distance)} m`);
  metro.push({
    id: `np-${project.slug}-metro`,
    projectId: project.id,
    name: GIFT_METRO.name,
    category: 'metro',
    distanceKm,
    travelTimeMin: null,
    lat: GIFT_METRO.lat,
    lng: GIFT_METRO.lng,
    distanceSource: 'openstreetmap',
  } as Data['nearbyPlaces'][number]);
  await new Promise((done) => setTimeout(done, 1100));
}

data.nearbyPlaces = [...data.nearbyPlaces.filter((p) => p.category !== 'metro'), ...metro];
writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`);
