/**
 * The one copy of how units are filtered and counted. Which projects show comes from the project
 * repository (published only); what a visitor sees without a code carries no unit number.
 */
import { daysBetween, todayInIndia } from '@/lib/dates';
import { bandOf, heightOf, inMode, OLD_FILING_DAYS, USE_OF } from '@/lib/inventory';
import { UnverifiedError } from '../repositories/errors';
import type { InventoryRepository } from '../repositories/inventory-repository';
import type { ProjectRepository } from '../repositories/project-repository';
import type {
  FiledFigures,
  FilingDates,
  Id,
  InventoryBuilding,
  InventoryQuery,
  InventoryRow,
  InventoryUnit,
  Mode,
  ProjectSummary,
  SizeBandCount,
  Stage,
  UnitKind,
  VerificationToken,
} from '../types';

export interface InventoryData {
  readings: { registrationNo: string; projectId: Id; filedOn: string; checkedAt: string }[];
  units: (InventoryUnit & { registrationNo: string })[];
}

/** A stored group figure, with the day of the filing it was worked out from. */
export interface InventoryRates {
  registrationNo: string;
  filedOn: string;
  checkedAt: string;
  unitKind: UnitKind;
  kind: 'booked' | 'estimate';
  year: number | null;
  units: number;
  midPerSqftInr: number;
}

export interface InventorySource {
  /** Every published project's units, or one project's. */
  load(projectId?: Id): Promise<InventoryData>;
  /** A published project's group figures. */
  rates(projectId: Id): Promise<InventoryRates[]>;
  /** Which published projects have a unit list, without loading the units. */
  projectIds(): Promise<Id[]>;
}

interface Held {
  dates: FilingDates;
  units: (InventoryUnit & { registrationNo: string })[];
}

const bookedIs = (unit: InventoryUnit, status: InventoryQuery['status']) =>
  status === 'all' || unit.booked === (status === 'booked');

function matches(unit: InventoryUnit, query: InventoryQuery): boolean {
  if (!bookedIs(unit, query.status)) return false;
  if (query.minSqft && unit.carpetSqft < query.minSqft) return false;
  if (query.maxSqft && unit.carpetSqft > query.maxSqft) return false;
  if (query.minFloor != null || query.maxFloor != null) {
    const height = heightOf(unit.floor);
    if (height === null) return false;
    if (query.minFloor != null && height < query.minFloor) return false;
    if (query.maxFloor != null && height > query.maxFloor) return false;
  }
  return true;
}

function projectMatches(project: ProjectSummary, query: InventoryQuery): boolean {
  if (query.projectSlug && project.slug !== query.projectSlug) return false;
  if (query.developerSlug && project.developer.slug !== query.developerSlug) return false;
  if (query.blockSlug && project.block.slug !== query.blockSlug) return false;
  if (query.stage && project.stage !== query.stage) return false;
  if (query.completionBy) {
    const year = Number(project.possessionDate?.slice(0, 4));
    if (!year || year > query.completionBy) return false;
  }
  return true;
}

/**
 * Each tower or wing on its own, floors are drawn inside it. A letter that only shops carry is
 * not a tower, and a block with one tower takes its ground-floor shops with it.
 */
function buildingsOf(units: Held['units']): InventoryBuilding[] {
  const blockOf = (u: Held['units'][number]) => `${u.registrationNo}|${u.block}`;
  const towers = new Map<string, Set<string>>();
  for (const u of units) {
    if (!u.wing || USE_OF[u.unitKind] === 'shop') continue;
    towers.set(blockOf(u), (towers.get(blockOf(u)) ?? new Set()).add(u.wing));
  }
  const found = new Map<string, InventoryBuilding>();
  for (const held of units) {
    const block = blockOf(held);
    const unit: InventoryUnit & { registrationNo?: string } = { ...held };
    delete unit.registrationNo;
    const lettered = towers.get(block);
    const wing =
      unit.wing && lettered?.has(unit.wing)
        ? unit.wing
        : lettered?.size === 1
          ? [...lettered][0]!
          : null;
    const key = `${block}|${wing ?? ''}`;
    const building = found.get(key) ?? {
      key,
      name: wing ?? unit.block,
      kind: wing ? 'tower' : lettered ? 'rest' : 'block',
      units: [],
    };
    building.units.push(unit);
    found.set(key, building);
  }
  return [...found.values()].sort(
    (a, b) =>
      Number(a.kind === 'rest') - Number(b.kind === 'rest') ||
      a.name.localeCompare(b.name, 'en', { numeric: true }),
  );
}

const USE_ORDER = { home: 0, office: 1, shop: 2 };

function bandsOf(units: InventoryUnit[]): SizeBandCount[] {
  const bands = new Map<string, SizeBandCount>();
  for (const unit of units) {
    const use = USE_OF[unit.unitKind];
    const range = bandOf(use, unit.carpetSqft);
    const key = `${use}|${range.minSqft}`;
    const band = bands.get(key) ?? { use, ...range, total: 0, notBooked: 0 };
    band.total += 1;
    if (unit.booked === false) band.notBooked += 1;
    bands.set(key, band);
  }
  return [...bands.values()].sort(
    (a, b) => USE_ORDER[a.use] - USE_ORDER[b.use] || a.minSqft - b.minSqft,
  );
}

/** By registration and filing date, so no figure sits under another's date. */
function figuresOf(rates: InventoryRates[], today: string): FiledFigures[] {
  const filings = new Map<string, FiledFigures>();
  for (const rate of rates) {
    const key = `${rate.registrationNo}|${rate.filedOn}`;
    const filing = filings.get(key) ?? {
      registrationNo: rate.registrationNo,
      filedOn: rate.filedOn,
      checkedOn: todayInIndia(new Date(rate.checkedAt)),
      old: daysBetween(rate.filedOn, today) > OLD_FILING_DAYS,
      sales: [],
      estimates: [],
    };
    const group = {
      use: USE_OF[rate.unitKind],
      units: rate.units,
      midPerSqftInr: rate.midPerSqftInr,
    };
    if (rate.kind === 'estimate') filing.estimates.push(group);
    else if (rate.year !== null) filing.sales.push({ ...group, year: rate.year });
    filings.set(key, filing);
  }
  return [...filings.values()].map((filing) => ({
    ...filing,
    sales: filing.sales.sort((a, b) => USE_ORDER[a.use] - USE_ORDER[b.use] || b.year - a.year),
    estimates: filing.estimates.sort((a, b) => USE_ORDER[a.use] - USE_ORDER[b.use]),
  }));
}

export function createInventoryRepository(
  source: InventorySource,
  projects: Pick<ProjectRepository, 'getSummariesByIds'>,
  isValidToken: (token: VerificationToken) => boolean,
  now: () => Date = () => new Date(),
): InventoryRepository {
  /** Units and dates by project. */
  async function held(projectId?: Id): Promise<Map<Id, Held>> {
    const { readings, units } = await source.load(projectId);
    const today = todayInIndia(now());
    const byProject = new Map<Id, Held>();
    const projectOf = new Map<string, Id>();
    for (const r of readings) {
      projectOf.set(r.registrationNo, r.projectId);
      const before = byProject.get(r.projectId)?.dates;
      const filedOn = before && before.filedOn < r.filedOn ? before.filedOn : r.filedOn;
      const checked = todayInIndia(new Date(r.checkedAt));
      const checkedOn = before && before.checkedOn < checked ? before.checkedOn : checked;
      byProject.set(r.projectId, {
        dates: { filedOn, checkedOn, old: daysBetween(filedOn, today) > OLD_FILING_DAYS },
        units: [],
      });
    }
    for (const unit of units) {
      const id = projectOf.get(unit.registrationNo);
      if (id) byProject.get(id)!.units.push(unit);
    }
    return byProject;
  }

  /** The projects the site lists that have units on this side. */
  async function side(mode: Mode) {
    const all = await held();
    const summaries = await projects.getSummariesByIds([...all.keys()]);
    return summaries.flatMap((project) => {
      const found = all.get(project.id)!;
      const units = found.units.filter((u) => inMode(u.unitKind, mode));
      return units.length ? [{ project, dates: found.dates, units }] : [];
    });
  }

  return {
    async hasAny() {
      return (await projects.getSummariesByIds(await source.projectIds())).length > 0;
    },

    async search(query) {
      const rows = (await side(query.mode)).flatMap(({ project, dates, units }): InventoryRow[] => {
        if (!projectMatches(project, query)) return [];
        const sizes = units.filter((u) => matches(u, query)).map((u) => u.carpetSqft);
        if (!sizes.length) return [];
        return [
          {
            project,
            ...dates,
            total: units.length,
            booked: units.filter((u) => u.booked === true).length,
            notBooked: units.filter((u) => u.booked === false).length,
            matching: sizes.length,
            matchingMinSqft: sizes.reduce((a, b) => Math.min(a, b)),
            matchingMaxSqft: sizes.reduce((a, b) => Math.max(a, b)),
          },
        ];
      });
      return rows.sort(
        (a, b) =>
          Number(a.old) - Number(b.old) ||
          b.matching - a.matching ||
          a.project.name.localeCompare(b.project.name),
      );
    },

    async listOptions(mode) {
      const listed = (await side(mode)).map((s) => s.project);
      const distinct = (pairs: { slug: string; name: string }[]) =>
        [...new Map(pairs.map((p) => [p.slug, { slug: p.slug, name: p.name }])).values()].sort(
          (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }),
        );
      const stages: Stage[] = ['upcoming', 'new_launch', 'under_construction', 'ready_to_move'];
      return {
        projects: distinct(listed),
        developers: distinct(listed.map((p) => p.developer)),
        blocks: distinct(listed.map((p) => p.block)),
        stages: stages.filter((s) => listed.some((p) => p.stage === s)),
        completionYears: [
          ...new Set(
            listed.flatMap((p) => (p.possessionDate ? [Number(p.possessionDate.slice(0, 4))] : [])),
          ),
        ].sort((a, b) => a - b),
      };
    },

    async getCounts(projectId) {
      const found = (await held(projectId)).get(projectId);
      if (!found) return null;
      return {
        ...found.dates,
        total: found.units.length,
        booked: found.units.filter((u) => u.booked === true).length,
        bands: bandsOf(found.units),
      };
    },

    async getRates(projectId) {
      const rates = await source.rates(projectId);
      if (!rates.length || !(await projects.getSummariesByIds([projectId])).length) return [];
      return figuresOf(rates, todayInIndia(now()));
    },

    async listUnits(projectId, token) {
      if (!isValidToken(token)) throw new UnverifiedError();
      const found = (await held(projectId)).get(projectId);
      if (!found || !(await projects.getSummariesByIds([projectId])).length) return null;
      return { ...found.dates, buildings: buildingsOf(found.units) };
    },
  };
}
