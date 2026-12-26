/**
 * Makes drafts from GIFT City's own building list, for offices GujRERA does not have, and
 * takes its SEZ or DTA mark for projects already here. A person publishes.
 */
import 'server-only';
import { eq, sql } from 'drizzle-orm';
import { inGiftCity } from '@/lib/rera/gift';
import { plotOf, type OfficialBuilding } from '@/lib/gift-city/occupancy';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { describeDraft } from './describe';
import { recordSource } from '../db/project-parts';
import { createProject, saveConfiguration, saveDeveloper, setDistances } from './projects';

const db = () => getDb().db;
const SOURCE = "GIFT City's building list (giftgujarat.in).";

const zoneOf = (zone: OfficialBuilding['zone']) =>
  zone
    ? ({
        regZone: zone === 'dta' ? 'dta' : 'sez',
        sezSubtype: zone === 'dual' ? 'dual_use' : null,
        regZoneConfidence: 'confirmed',
        regZoneEvidence: SOURCE,
      } as const)
    : {};

async function developerNamed(name: string): Promise<string> {
  const [found] = await db()
    .select({ id: t.developers.id })
    .from(t.developers)
    .where(eq(sql`lower(${t.developers.name})`, name.toLowerCase()));
  return found?.id ?? saveDeveloper(null, { name, about: null, website: null });
}

/** Where OpenStreetMap puts a building of this name, only if that is inside GIFT City. */
async function findOnMap(name: string): Promise<{ lat: number; lng: number } | null> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.search = new URLSearchParams({
    q: `${name}, GIFT City, Gandhinagar`,
    format: 'jsonv2',
    limit: '1',
  }).toString();
  await new Promise((done) => setTimeout(done, 1500));
  const res = await fetch(url, {
    headers: { 'User-Agent': 'GiftCityDekho/1.0' },
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  const [hit] = res?.ok ? ((await res.json()) as { lat: string; lon: string; type: string }[]) : [];
  // A road or the district itself is not the building.
  if (!hit || ['suburb', 'road', 'primary', 'residential'].includes(hit.type)) return null;
  const point = { lat: Number(hit.lat), lng: Number(hit.lon) };
  return inGiftCity(point) ? point : null;
}

export interface OfficialResult {
  added: string[];
  marked: string[];
  skipped: string[];
  /** Added without a map position: a person has to place them. */
  unplaced: string[];
}

/**
 * Drafts for buildings GujRERA does not have, and the city's zone mark on the ones we hold.
 * Finished offices with space come in by themselves. An unfinished one comes in only when its
 * plot is named: the city's list mixes offices to let with data centres, a hospital and the like.
 */
export async function importOfficial(
  buildings: OfficialBuilding[],
  unfinished: string[] = [],
): Promise<OfficialResult> {
  const result: OfficialResult = { added: [], marked: [], skipped: [], unplaced: [] };
  const held = await db()
    .select({
      id: t.projects.id,
      name: t.projects.name,
      footprint: t.projects.footprint,
      addressText: t.projects.addressText,
    })
    .from(t.projects);
  for (const b of buildings) {
    const existing = held.find(
      (p) =>
        (p.footprint ?? plotOf(p.addressText)) === b.plot ||
        p.name.toLowerCase() === b.name.toLowerCase(),
    );
    if (existing) {
      await db()
        .update(t.projects)
        .set({ footprint: existing.footprint ?? b.plot, ...zoneOf(b.zone), updatedAt: new Date() })
        .where(eq(t.projects.id, existing.id));
      result.marked.push(existing.name);
      continue;
    }
    // Offices that are built and have space to offer (a bank's own building has none), and
    // the unfinished ones asked for by plot.
    const vacant = b.units.filter((u) => u.vacant).length;
    const asked = !b.operating && unfinished.includes(b.plot);
    if (b.use !== 'commercial' || !b.blockNo || !(asked || (b.operating && vacant))) {
      result.skipped.push(b.name);
      continue;
    }
    const id = await createProject({
      name: b.name,
      developerId: await developerNamed(b.developer || 'Not stated'),
      projectType: 'commercial',
      stage: b.operating ? 'ready_to_move' : 'under_construction',
      blockNo: b.blockNo,
      footprint: b.plot,
      addressText: `Block ${b.blockNo}, GIFT City, Gandhinagar`,
      totalUnits: b.units.length || null,
      // Unfinished ones have no reason to skip RERA: they wait for a number, or lease only.
      reraExemption: b.operating ? 'completed_building' : null,
      ...zoneOf(b.zone),
    });
    await recordSource(
      id,
      'giftcity',
      b.units.length ? ['details', 'sizes'] : ['details'],
      'https://giftgujarat.in/occupancy-details',
    );
    // The city lists no units for a building still going up.
    if (b.units.length) {
      const sizes = b.units.map((u) => u.areaSqft);
      const [min, max] = [Math.min(...sizes), Math.max(...sizes)];
      await saveConfiguration(id, null, {
        label: 'Office',
        unitKind: 'office',
        carpetAreaSqft: min,
        carpetAreaMaxSqft: max > min ? max : null,
        // The city says "area", not carpet area.
        areaBasis: 'not_stated',
        offerModes: ['lease'],
        unitsTotal: b.units.length,
        unitsAvailable: vacant,
        sort: 1,
      });
    }
    const point = await findOnMap(b.name);
    if (point) {
      await db().update(t.projects).set(point).where(eq(t.projects.id, id));
      await setDistances(id, point.lat, point.lng);
    } else result.unplaced.push(b.name);
    await describeDraft(id);
    result.added.push(b.name);
  }
  return result;
}
