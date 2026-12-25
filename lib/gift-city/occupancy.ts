/**
 * GIFT City's own building list (the data behind giftgujarat.in/occupancy-details). The same
 * answers carry each unit's occupant and the developer's contact person, phone and email:
 * only the named fields below are ever read out.
 */

const API = 'https://api.giftgujarat.in/api/addBuilding';

export interface OfficialUnit {
  floor: string;
  areaSqft: number;
  vacant: boolean;
}

export interface OfficialBuilding {
  id: string;
  name: string;
  developer: string;
  /** "15C2": the block and the footprint on it. */
  plot: string;
  blockNo: number | null;
  zone: 'sez' | 'dta' | 'dual' | null;
  use: 'commercial' | 'residential';
  operating: boolean;
  /** The website shows only these; the rest of the data is older or unfinished. */
  shown: boolean;
  units: OfficialUnit[];
}

type Json = Record<string, unknown>;
const object = (v: unknown): Json =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {};
const rows = (v: unknown): Json[] => (Array.isArray(v) ? v.map(object) : []);
const clean = (v: unknown) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim();

/** Words that stay as written when a name in capitals is put in ordinary case. */
const KEEP = new Set(['LIC', 'GIFT', 'WTC', 'SBI', 'IT', 'II', 'III', 'LLP', 'IFSC', 'SEZ', 'SYB']);

/** "HIRANANDANI SIGNATURE" to "Hiranandani Signature"; mixed case is left as it is. */
export function properName(text: string): string {
  const name = clean(text);
  if (name !== name.toUpperCase()) return name;
  return name
    .split(' ')
    .map((w) => (KEEP.has(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(' ');
}

/** A developer's name without the plot the city's list appends to some ("... LLP 15C1"). */
export const developerName = (text: string) =>
  properName(clean(text).replace(/\s+\d{2}\S*.*$/, ''));

export function toBuilding(row: unknown, detail: unknown): OfficialBuilding {
  const building = object(row);
  const data = object(object(detail).data);
  const zone = clean(building.buildingzone).toLowerCase();
  const block = Number(clean(building.blockdetails));
  return {
    id: clean(building._id),
    name: properName(clean(building.buildingname)),
    developer: developerName(clean(object(data.developer).name)),
    plot: clean(building.buildingfootprint).toUpperCase(),
    blockNo: Number.isInteger(block) && block > 0 ? block : null,
    zone: zone === 'sez' || zone === 'dta' || zone === 'dual' ? zone : null,
    use: clean(building.buildingType) === 'residential' ? 'residential' : 'commercial',
    operating: clean(building.developmentStatus) === 'Operational',
    shown: building.isActive === true,
    units: rows(data.units).flatMap((u) => {
      const areaSqft = Math.round(Number(clean(u.unitarea).replaceAll(',', '')));
      // The list holds a few stray figures (1 sq ft); a unit is at least this big.
      if (!Number.isFinite(areaSqft) || areaSqft < 100) return [];
      return [
        {
          floor: clean(u.floorno),
          areaSqft,
          vacant: clean(u.occupancystatus).toLowerCase().startsWith('vacant'),
        },
      ];
    }),
  };
}

async function get(path: string): Promise<unknown> {
  const res = await fetch(`${API}/${path}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'GiftCityDekho/1.0' },
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`GIFT City's site answered ${res.status}`);
  return res.json();
}

/**
 * The buildings the website shows, each with its units, and any hidden ones asked for by plot.
 * One polite request at a time.
 */
export async function readOfficialBuildings(hidden: string[] = []): Promise<OfficialBuilding[]> {
  const list = rows(object(await get('occupancy-allbuilding')).data);
  const out: OfficialBuilding[] = [];
  const wanted = (r: Json) =>
    r.isActive === true || hidden.includes(clean(r.buildingfootprint).toUpperCase());
  for (const row of list.filter(wanted)) {
    const id = clean(row._id);
    if (!/^[0-9a-f]{24}$/i.test(id)) continue;
    await new Promise((done) => setTimeout(done, 700));
    out.push(toBuilding(row, await get(`occupancy-allbuilding-details/${id}`)));
  }
  return out;
}

/** The plot an address names ("Block-15/A" and "Plot no. 15 A" are "15A"), or null. */
export function plotOf(address: string | null): string | null {
  const found =
    /(?:block|plot|footprint|building no)[^0-9]{0,20}(\d{2})\s*[-/]?\s*([A-Z]\d?)(?![A-Z0-9])/i.exec(
      address ?? '',
    );
  return found ? `${found[1]}${found[2]!.toUpperCase()}` : null;
}
