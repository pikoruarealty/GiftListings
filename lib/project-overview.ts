/**
 * A draft's first description, put together from its own facts: nothing is claimed that the
 * record does not hold. Zone wording is left to the page's badge, which says how sure it is.
 */
import { formatInteger, formatMonthYear } from '@/lib/format';
import type { ProjectType, Stage, UnitKind } from '@/data/types';

export interface OverviewInput {
  name: string;
  developer: string;
  projectType: ProjectType;
  stage: Stage;
  blockNo: number;
  zoneNo: number;
  possessionDate: string | null;
  totalUnits: number | null;
  towers: string | undefined;
  floors: string | undefined;
  units: { unitKind: UnitKind; min: number; max: number | null; carpet: boolean }[];
}

const HOME: UnitKind[] = ['apartment', 'penthouse'];
const WHAT: Partial<Record<ProjectType, string>> = {
  residential: 'a residential project',
  mixed: 'a mixed-use project',
};

/** "Homes of 900 to 1,400 sq ft carpet area", over the unit types given. */
function sizes(noun: string, units: OverviewInput['units']): string | null {
  if (!units.length) return null;
  const low = Math.min(...units.map((u) => u.min));
  const high = Math.max(...units.map((u) => u.max ?? u.min));
  const range =
    Math.round(low) === Math.round(high)
      ? formatInteger(Math.round(low))
      : `${formatInteger(Math.round(low))} to ${formatInteger(Math.round(high))}`;
  const carpet = units.every((u) => u.carpet) ? ' carpet area' : '';
  return `${noun} of ${range} sq ft${carpet}`;
}

export function overviewOf(p: OverviewInput, today: string): string {
  const first = `${p.name} is ${WHAT[p.projectType] ?? 'a commercial project'} by ${p.developer} in Block ${p.blockNo}, Zone ${p.zoneNo} of GIFT City.`;

  const towers = Number(p.towers);
  const shape = [
    towers > 1 ? `${towers} towers` : null,
    p.floors ? `${towers > 1 ? 'of up to ' : ''}${p.floors} floors` : null,
    p.totalUnits ? `${formatInteger(p.totalUnits)} units` : null,
  ].filter(Boolean);
  const list = shape.join(', ').replace(', of up to', ' of up to');
  const second = shape.length ? `It has ${list}.` : null;

  const homes = sizes(
    'Homes',
    p.units.filter((u) => HOME.includes(u.unitKind)),
  );
  const work = sizes(
    p.units.some((u) => u.unitKind === 'retail_showroom') &&
      p.units.every((u) => u.unitKind === 'retail_showroom' || HOME.includes(u.unitKind))
      ? 'shops'
      : 'business units',
    p.units.filter((u) => !HOME.includes(u.unitKind)),
  );
  const offered = [homes, work].filter(Boolean).join(', and ');
  const third = offered ? `${offered.charAt(0).toUpperCase()}${offered.slice(1)}.` : null;

  const due = p.possessionDate && p.possessionDate > today ? p.possessionDate : null;
  const last =
    p.stage === 'ready_to_move'
      ? 'The building is complete.'
      : due
        ? `Possession is due in ${formatMonthYear(due)}.`
        : null;

  return [first, second, third, last].filter(Boolean).join(' ');
}
