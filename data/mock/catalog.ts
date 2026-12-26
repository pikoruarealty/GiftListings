// MOCK-DATA: the sample JSON in data/seed, with the real projects in data/real added, as a
// catalogue. Used when no database is set up, by the tests, and by scripts/seed-db.ts to fill a
// new database.
import { buildCatalog, type Catalog, type CatalogTables } from '../catalog/catalog';
import real from '../real/projects.json';
import commuteSeed from '../seed/commute.json';
import contentSeed from '../seed/content.json';
import developersSeed from '../seed/developers.json';
import homeSeed from '../seed/home.json';
import placesSeed from '../seed/places.json';
import projectsSeed from '../seed/projects.json';
import unlockedSeed from '../seed/unlocked.json';

// Real projects name their own units as not booked; samples keep theirs in unlocked.json.
const realUnlocked = Object.fromEntries(
  Object.entries(real.availability).map(([projectId, configurationAvailability]) => [
    projectId,
    { configurationAvailability, towerAvailability: {} },
  ]),
);

export const mockCatalog: Catalog = buildCatalog({
  zones: placesSeed.zones,
  blocks: placesSeed.blocks,
  developers: [...developersSeed.developers, ...real.developers],
  projects: [...projectsSeed.projects, ...real.projects].filter(
    (p) => p.publishStatus === 'published',
  ),
  rera: [...projectsSeed.reraRegistrations, ...real.reraRegistrations],
  towers: [...projectsSeed.towers, ...real.towers],
  // The sample files leave out the fields only real data has.
  configurations: [
    ...projectsSeed.configurations.map((c) => ({ ...c, carpetAreaMaxSqft: null })),
    ...real.configurations,
  ],
  floorGroups: [...projectsSeed.floorGroups, ...real.floorGroups],
  amenities: contentSeed.amenities,
  projectAmenities: [...contentSeed.projectAmenities, ...real.projectAmenities],
  nearby: [
    ...contentSeed.nearbyPlaces.map((p) => ({ ...p, distanceSource: null })),
    ...real.nearbyPlaces,
  ],
  faqs: contentSeed.faqs,
  media: [...contentSeed.media, ...real.media],
  documents: contentSeed.documents,
  paymentPlans: contentSeed.paymentPlans,
  paymentPlanProjects: contentSeed.paymentPlanProjects,
  installments: contentSeed.paymentInstallments,
  featured: homeSeed.featuredSlots,
  popularSearches: homeSeed.popularSearches,
  unlocked: { projects: { ...unlockedSeed.projects, ...realUnlocked } },
  destinations: commuteSeed.destinations,
  events: [],
  // JSON imports widen the enums to string; the seed integrity tests check the values.
} as unknown as CatalogTables);

export const loadMockCatalog = async (): Promise<Catalog> => mockCatalog;
