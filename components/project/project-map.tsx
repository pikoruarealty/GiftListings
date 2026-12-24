import { SiteMap } from '@/components/ui/map/site-map';
import type { MapPin, MapShape } from '@/components/ui/map/types';
import type { ProjectDetail } from '@/data/types';

/** The project, its plot, and the places its distances are measured to. */
export function ProjectMap({ project }: { project: ProjectDetail }) {
  const { lat, lng, boundary } = project;
  // Not on the map yet: the address above says where it is.
  if (lat == null || lng == null) return null;

  const pins: MapPin[] = [
    { id: project.id, lat, lng, text: project.name, title: project.name, kind: 'project' },
  ];
  const taken = new Set<string>();
  for (const place of project.nearbyPlaces) {
    if (place.lat == null || place.lng == null || !place.distanceSource) continue;
    // The nearest well-known place can be the metro station itself.
    const at = `${place.lat},${place.lng}`;
    if (taken.has(at)) continue;
    taken.add(at);
    pins.push({
      id: place.id,
      lat: place.lat,
      lng: place.lng,
      text: place.category === 'metro' ? 'Metro' : place.name,
      title: place.name,
      kind: 'place',
    });
  }
  const shapes: MapShape[] = boundary ? [{ id: 'plot', ring: boundary, tone: 'plot' }] : [];

  return (
    <SiteMap
      label={`Map showing ${project.name}`}
      pins={pins}
      shapes={shapes}
      fit={[...pins, ...(boundary ?? [])]}
      className="aspect-square sm:aspect-[16/9]"
    />
  );
}
