import { SiteMap } from '@/components/ui/map/site-map';
import type { MapPin } from '@/components/ui/map/types';
import type { ProjectDetail } from '@/data/types';
import { useT } from '@/i18n/t';

/** Further than this, by road, a place is in the list only: its pin would shrink the map. */
const PIN_WITHIN_KM = 5;

/**
 * The project and the places near it that distances are measured to. No plot outline: GujRERA's drawings
 * do not match the registered land.
 */
export function ProjectMap({ project }: { project: ProjectDetail }) {
  const t = useT();
  const { lat, lng } = project;
  // Not on the map yet: the address above says where it is.
  if (lat == null || lng == null) return null;

  const pins: MapPin[] = [
    { id: project.id, lat, lng, text: project.name, title: project.name, kind: 'project' },
  ];
  const taken = new Set<string>();
  for (const place of project.nearbyPlaces) {
    if (place.lat == null || place.lng == null || !place.distanceSource) continue;
    if (place.distanceKm > PIN_WITHIN_KM) continue;
    // The nearest well-known place can be the metro station itself.
    const at = `${place.lat},${place.lng}`;
    if (taken.has(at)) continue;
    taken.add(at);
    pins.push({
      id: place.id,
      lat: place.lat,
      lng: place.lng,
      text: t(place.category === 'metro' ? 'Metro' : place.name),
      title: t(place.name),
      kind: 'place',
    });
  }

  return (
    <SiteMap
      label={t('Map showing {name}', { name: project.name })}
      pins={pins}
      fit={pins}
      className="aspect-[4/3] overflow-hidden rounded-lg sm:aspect-[16/9]"
    />
  );
}
