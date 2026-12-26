import type { MediaItem } from '@/data/types';
import { formatDate } from '@/lib/format';
import { english, type Values } from '@/i18n/key';

/**
 * How a project's pictures are grouped, on the gallery page and in the admin alike. Plans are
 * kept apart from photos.
 */

export interface GalleryGroup<T = MediaItem> {
  id: string;
  label: string;
  isPlan: boolean;
  items: T[];
}

const PHOTO_GROUPS = [
  { id: 'exterior', label: 'Exterior', categories: ['elevation', 'aerial', 'entrance'] },
  { id: 'interiors', label: 'Interiors', categories: ['interiors'] },
  { id: 'lobby', label: 'Lobby', categories: ['lobby'] },
  { id: 'amenities', label: 'Amenities', categories: ['amenities'] },
];

const KNOWN = new Set(PHOTO_GROUPS.flatMap((g) => g.categories));

/** The sections a photo can be put in: the category stored, and what it is called. */
export const PHOTO_SECTIONS = PHOTO_GROUPS.map((g) => ({
  value: g.categories[0]!,
  label: g.label,
}));

/** The section a stored category falls in, as `PHOTO_SECTIONS` names it. */
export const sectionOf = (category: string | null) =>
  PHOTO_GROUPS.find((g) => g.categories.includes(category ?? ''))?.categories[0] ?? null;

/** Only groups that have something to show, in page order. Gated items have no URL. */
export function galleryGroups<T extends Pick<MediaItem, 'kind' | 'category' | 'url' | 'sort'>>(
  media: T[],
): GalleryGroup<T>[] {
  const open = media.filter((m) => m.url).sort((a, b) => a.sort - b.sort);
  const photos = open.filter((m) => m.kind === 'photo');
  const groups: GalleryGroup<T>[] = [
    ...PHOTO_GROUPS.map(({ id, label, categories }) => ({
      id,
      label,
      isPlan: false,
      items: photos.filter((m) => categories.includes(m.category ?? '')),
    })),
    {
      id: 'more-photos',
      label: 'More photos',
      isPlan: false,
      items: photos.filter((m) => !KNOWN.has(m.category ?? '')),
    },
    {
      id: 'construction',
      label: 'Construction updates',
      isPlan: false,
      items: open.filter((m) => m.kind === 'construction_update'),
    },
    {
      id: 'master-plan',
      label: 'Master plan',
      isPlan: true,
      items: open.filter((m) => m.kind === 'master_plan'),
    },
    {
      id: 'floor-plans',
      label: 'Floor plans',
      isPlan: true,
      items: open.filter((m) => m.kind === 'floor_plan'),
    },
  ];
  return groups.filter((g) => g.items.length > 0);
}

/** The line under a picture in the full-screen viewer. */
export function galleryCaption(
  item: MediaItem,
  t: (text: string, values?: Values) => string = english,
): string {
  return [
    item.title,
    item.capturedOn ? formatDate(item.capturedOn) : null,
    item.isArtistImpression ? t('Artist impression') : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
