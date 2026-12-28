import type { MediaItem, ProjectSummary } from '@/data/types';

/** What the city map and the building index need of a project, and nothing else. */
export type Building = Pick<
  ProjectSummary,
  | 'id'
  | 'slug'
  | 'name'
  | 'projectType'
  | 'stage'
  | 'block'
  | 'regZone'
  | 'lat'
  | 'lng'
  | 'possessionDate'
  | 'landmark'
  | 'metroKm'
  | 'unitTypes'
  | 'areaMinSqft'
  | 'areaMaxSqft'
  | 'areaIsCarpet'
  | 'priceMinInr'
  | 'priceMaxInr'
  | 'monthly'
  | 'offerModes'
> & {
  developerName: string;
  photo: Pick<MediaItem, 'url' | 'altText' | 'isArtistImpression'> | null;
};

export function toBuilding(p: ProjectSummary): Building {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    projectType: p.projectType,
    stage: p.stage,
    block: p.block,
    regZone: p.regZone,
    lat: p.lat,
    lng: p.lng,
    possessionDate: p.possessionDate,
    landmark: p.landmark,
    metroKm: p.metroKm,
    unitTypes: p.unitTypes,
    areaMinSqft: p.areaMinSqft,
    areaMaxSqft: p.areaMaxSqft,
    areaIsCarpet: p.areaIsCarpet,
    priceMinInr: p.priceMinInr,
    priceMaxInr: p.priceMaxInr,
    monthly: p.monthly,
    offerModes: p.offerModes,
    developerName: p.developer.name,
    photo: p.heroImage && {
      url: p.heroImage.url,
      altText: p.heroImage.altText,
      isArtistImpression: p.heroImage.isArtistImpression,
    },
  };
}
