// MOCK-DATA: loads the sample JSON in data/seed.
import contentSeed from '../seed/content.json';
import developersSeed from '../seed/developers.json';
import homeSeed from '../seed/home.json';
import placesSeed from '../seed/places.json';
import projectsSeed from '../seed/projects.json';
import unlockedSeed from '../seed/unlocked.json';
import type { PopularSearch } from '../types';
import type {
  AmenityRow,
  BlockRow,
  ConfigurationRow,
  DeveloperRow,
  DocumentRow,
  FaqRow,
  FeaturedSlotRow,
  InstallmentRow,
  MediaRow,
  NearbyRow,
  PaymentPlanProjectRow,
  PaymentPlanRow,
  ProjectAmenityRow,
  ProjectRow,
  ReraRow,
  TowerRow,
  UnlockedSeed,
  ZoneRow,
} from './seed-types';

/** The seed JSON, typed as DB rows. Only data/mock may import this. */
export const db = {
  zones: placesSeed.zones as ZoneRow[],
  blocks: placesSeed.blocks as unknown as BlockRow[],
  developers: developersSeed.developers as DeveloperRow[],
  projects: (projectsSeed.projects as unknown as ProjectRow[]).filter(
    (p) => p.publishStatus === 'published',
  ),
  rera: projectsSeed.reraRegistrations as ReraRow[],
  towers: projectsSeed.towers as unknown as TowerRow[],
  configurations: projectsSeed.configurations as unknown as ConfigurationRow[],
  amenities: contentSeed.amenities as AmenityRow[],
  projectAmenities: contentSeed.projectAmenities as ProjectAmenityRow[],
  nearby: contentSeed.nearbyPlaces as unknown as NearbyRow[],
  faqs: contentSeed.faqs as FaqRow[],
  media: contentSeed.media as unknown as MediaRow[],
  documents: contentSeed.documents as unknown as DocumentRow[],
  paymentPlans: contentSeed.paymentPlans as unknown as PaymentPlanRow[],
  paymentPlanProjects: contentSeed.paymentPlanProjects as PaymentPlanProjectRow[],
  installments: contentSeed.paymentInstallments as InstallmentRow[],
  featured: homeSeed.featuredSlots as unknown as FeaturedSlotRow[],
  popularSearches: homeSeed.popularSearches as unknown as Record<
    'residential' | 'commercial',
    PopularSearch[]
  >,
  unlocked: unlockedSeed as unknown as UnlockedSeed,
};

export const byId = <T extends { id: string }>(rows: T[]): Map<string, T> =>
  new Map(rows.map((r) => [r.id, r]));

export const index = {
  zone: byId(db.zones),
  block: byId(db.blocks),
  developer: byId(db.developers),
  project: byId(db.projects),
  media: byId(db.media),
  amenity: byId(db.amenities),
};
