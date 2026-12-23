// MOCK-DATA: the sample JSON in data/seed as a catalogue. Used when no database is set up,
// by the tests, and by scripts/seed-db.ts to fill a new database.
import { buildCatalog, type Catalog, type CatalogTables } from '../catalog/catalog';
import commuteSeed from '../seed/commute.json';
import contentSeed from '../seed/content.json';
import developersSeed from '../seed/developers.json';
import homeSeed from '../seed/home.json';
import placesSeed from '../seed/places.json';
import projectsSeed from '../seed/projects.json';
import unlockedSeed from '../seed/unlocked.json';

export const mockCatalog: Catalog = buildCatalog({
  zones: placesSeed.zones,
  blocks: placesSeed.blocks,
  developers: developersSeed.developers,
  projects: projectsSeed.projects.filter((p) => p.publishStatus === 'published'),
  rera: projectsSeed.reraRegistrations,
  towers: projectsSeed.towers,
  configurations: projectsSeed.configurations,
  amenities: contentSeed.amenities,
  projectAmenities: contentSeed.projectAmenities,
  nearby: contentSeed.nearbyPlaces,
  faqs: contentSeed.faqs,
  media: contentSeed.media,
  documents: contentSeed.documents,
  paymentPlans: contentSeed.paymentPlans,
  paymentPlanProjects: contentSeed.paymentPlanProjects,
  installments: contentSeed.paymentInstallments,
  featured: homeSeed.featuredSlots,
  popularSearches: homeSeed.popularSearches,
  unlocked: unlockedSeed,
  destinations: commuteSeed.destinations,
  // JSON imports widen the enums to string; the seed integrity tests check the values.
} as unknown as CatalogTables);

export const loadMockCatalog = async (): Promise<Catalog> => mockCatalog;
