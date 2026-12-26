/**
 * Where a project's details came from. Only what was recorded is ever said: a source the admin
 * (or an import) did not note is not claimed, and nothing is dated today by default.
 */
import type {
  IsoDate,
  ProjectSource,
  ReraRegistrationOpen,
  SourceCover,
  SourceKind,
} from '@/data/types';
import { todayInIndia } from '@/lib/dates';

export const SOURCE_KINDS: SourceKind[] = [
  'gujrera',
  'giftcity',
  'developer',
  'brochure',
  'pikorua',
];
export const SOURCE_COVERS: SourceCover[] = ['details', 'sizes', 'price', 'construction'];

export const SOURCE_LABEL: Record<SourceKind, string> = {
  gujrera: 'GujRERA',
  giftcity: "GIFT City's own site",
  developer: "Developer's website",
  brochure: "Developer's brochure",
  pikorua: 'PIKORUA Realty',
};

export const COVER_LABEL: Record<SourceCover, string> = {
  details: 'project details',
  sizes: 'unit sizes',
  price: 'price',
  construction: 'construction progress',
};

/** The recorded sources, with GujRERA added from the registrations that were read from it. */
export function projectSources(
  recorded: ProjectSource[],
  rera: Pick<ReraRegistrationOpen, 'lastSyncedAt' | 'sourceUrl'>[],
): ProjectSource[] {
  const read = rera
    .filter((r) => r.lastSyncedAt)
    .sort((a, b) => b.lastSyncedAt!.localeCompare(a.lastSyncedAt!))[0];
  const own = recorded.some((s) => s.kind === 'gujrera');
  const added: ProjectSource[] =
    read && !own
      ? [
          {
            kind: 'gujrera',
            covers: ['details', 'sizes'],
            asOf: todayInIndia(new Date(read.lastSyncedAt!)),
            url: read.sourceUrl,
          },
        ]
      : [];
  return [...added, ...recorded].sort(
    (a, b) => SOURCE_KINDS.indexOf(a.kind) - SOURCE_KINDS.indexOf(b.kind),
  );
}

/** The newest date recorded for one thing, or null. */
export function asOf(sources: ProjectSource[], cover: SourceCover): IsoDate | null {
  return (
    sources
      .filter((s) => s.covers.includes(cover))
      .map((s) => s.asOf)
      .sort()
      .at(-1) ?? null
  );
}
