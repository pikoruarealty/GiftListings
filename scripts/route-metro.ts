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
import { nearestLandmark, toKm, walkToMetroMetres } from '../lib/geo/walking';

const FILE = new URL('../data/real/projects.json', import.meta.url);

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
  const metres = await walkToMetroMetres(project.lat, project.lng);
  // Stop without writing: a half-updated file would look complete.
  if (metres == null) throw new Error(`No route for ${project.name}.`);

  const distanceKm = toKm(metres);
  console.log(`${project.name}: ${Math.round(metres)} m`);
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

  const near = await nearestLandmark({ lat: project.lat, lng: project.lng });
  if (!near) throw new Error(`No landmark route for ${project.name}.`);
  console.log(`${project.name}: ${Math.round(near.metres)} m from ${near.name}`);
  metro.push({
    id: `np-${project.slug}-landmark`,
    projectId: project.id,
    name: near.name,
    category: 'landmark',
    distanceKm: toKm(near.metres),
    travelTimeMin: null,
    lat: near.lat,
    lng: near.lng,
    distanceSource: 'openstreetmap',
  } as Data['nearbyPlaces'][number]);
}

data.nearbyPlaces = [
  ...data.nearbyPlaces.filter((p) => p.category !== 'metro' && p.category !== 'landmark'),
  ...metro,
];
writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`);
