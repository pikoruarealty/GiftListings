import type { MediaItem } from '@/data/types';
import { formatDate } from '@/lib/format';

/** How the gallery page groups a project's pictures. Plans are kept apart from photos. */

export interface GalleryGroup {
  id: string;
  label: string;
  isPlan: boolean;
  items: MediaItem[];
}

const PHOTO_GROUPS = [
  { id: 'exterior', label: 'Exterior', categories: ['elevation', 'aerial', 'entrance'] },
  { id: 'interiors', label: 'Interiors', categories: ['interiors'] },
  { id: 'amenities', label: 'Amenities', categories: ['amenities'] },
];

const KNOWN = new Set(PHOTO_GROUPS.flatMap((g) => g.categories));

/** Only groups that have something to show, in page order. Gated items have no URL. */
export function galleryGroups(media: MediaItem[]): GalleryGroup[] {
  const open = media.filter((m) => m.url).sort((a, b) => a.sort - b.sort);
  const photos = open.filter((m) => m.kind === 'photo');
  const groups: GalleryGroup[] = [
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
export function galleryCaption(item: MediaItem): string {
  return [
    item.title,
    item.capturedOn ? formatDate(item.capturedOn) : null,
    item.isArtistImpression ? 'Artist impression' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
