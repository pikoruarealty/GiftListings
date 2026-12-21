import type { Mode, ProjectType } from '@/data/types';

/** Schema rule 3: which project types each mode shows. */
const MODE_TYPES: Record<Mode, readonly ProjectType[]> = {
  residential: ['residential', 'mixed'],
  commercial: ['commercial', 'mixed', 'retail', 'hospitality'],
};

export function projectTypesForMode(mode: Mode): readonly ProjectType[] {
  return MODE_TYPES[mode];
}

export function isProjectInMode(type: ProjectType, mode: Mode): boolean {
  return MODE_TYPES[mode].includes(type);
}

/** Types that count as "commercial projects" for SEZ/DTA wording. */
export function isCommercialType(type: ProjectType): boolean {
  return type !== 'residential';
}

export function parseMode(value: string | null | undefined): Mode {
  return value === 'commercial' ? 'commercial' : 'residential';
}
