/**
 * What a project needs before it may go on the site, and what it must keep while there.
 * Under the RERA Act a project that needs registration may not be advertised for sale without
 * it, so publishing without one takes a stated reason that the rest of the project agrees with.
 */
export type ReraExemption = 'completed_building' | 'lease_only';

export const RERA_EXEMPTION_LABEL: Record<ReraExemption, string> = {
  completed_building: 'Not registered: completed building',
  lease_only: 'Not registered: for lease only',
};

export interface ReraFacts {
  registrations: number;
  exemption: ReraExemption | null;
  stage: string;
  /** What each unit type offers. */
  offers: readonly (readonly string[])[];
}

/** Why the project cannot be on the site as far as RERA goes, or null when it can. */
export function reraProblem({ registrations, exemption, stage, offers }: ReraFacts): string | null {
  if (registrations > 0) return null;
  if (!exemption) return 'add a RERA registration, or say why none is needed (RERA tab)';
  if (exemption === 'completed_building' && stage !== 'ready_to_move') {
    return 'without RERA, a completed building is marked Ready to move (Basics tab)';
  }
  if (exemption === 'lease_only' && offers.some((modes) => modes.includes('buy'))) {
    return 'without RERA, a lease-only project has no unit type offered to buy (Units tab)';
  }
  return null;
}

export function publishProblems(project: ReraFacts & { overview: string }): string[] {
  const rera = reraProblem(project);
  return [
    ...(project.overview ? [] : ['add a description']),
    ...(project.offers.length ? [] : ['add at least one unit type']),
    ...(rera ? [rera] : []),
  ];
}
