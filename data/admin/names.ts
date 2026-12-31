/** Naming homes known only by size, from the plans of the project's brochure. */
import 'server-only';
import { planFor, unnamed, type MatchedOn } from '@/lib/units/names';
import { recordSource } from '../db/project-parts';
import { getProject, saveConfiguration } from './projects';
import { latestReading } from './reading';

export interface NameSuggestion {
  id: string;
  carpetSqft: number;
  balconySqft: number | null;
  name: string;
  bedrooms: number | null;
  on: MatchedOn;
  doubtful: boolean;
  plan: { label: string; areaSqft: number; balconySqft: number | null; page: number | null };
}

/** What the brochure says each unnamed home is; homes it cannot place are not listed. */
export async function nameSuggestions(projectId: string): Promise<NameSuggestion[]> {
  const [found, reading] = await Promise.all([getProject(projectId), latestReading(projectId)]);
  if (!found || !reading) return [];
  return found.configurations.flatMap((type) => {
    if (!unnamed(type.label)) return [];
    const match = planFor(type, reading.units);
    if (!match) return [];
    const { plan } = match;
    return [
      {
        id: type.id,
        carpetSqft: type.carpetAreaSqft,
        balconySqft: type.reraArea?.balconyMaxSqft ?? null,
        name: match.name,
        bedrooms: plan.bedrooms,
        on: match.on,
        doubtful: match.doubtful,
        plan: {
          label: plan.label,
          areaSqft: plan.areaSqft,
          balconySqft: plan.balconySqft ?? null,
          page: plan.page,
        },
      },
    ];
  });
}

/** Names the homes picked; `ids` left out takes every match that needs no second look. */
export async function nameHomes(projectId: string, ids?: string[]): Promise<number> {
  const found = await getProject(projectId);
  if (!found) return 0;
  const picked = (await nameSuggestions(projectId)).filter((s) =>
    ids ? ids.includes(s.id) : !s.doubtful,
  );
  for (const suggestion of picked) {
    const held = found.configurations.find((c) => c.id === suggestion.id)!;
    // The row's own numbers are the database's: writing `seq` back is refused.
    const { id, seq, projectId: owner, ...values } = held;
    void seq;
    void owner;
    await saveConfiguration(projectId, id, {
      ...values,
      label: suggestion.name,
      bedrooms: held.bedrooms ?? suggestion.bedrooms,
    });
  }
  if (picked.length) await recordSource(projectId, 'brochure', ['details']);
  return picked.length;
}
