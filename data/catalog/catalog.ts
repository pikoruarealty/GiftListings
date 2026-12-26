/**
 * The published catalogue, held in memory: what the sample files and the database both load,
 * so one copy of the filtering and assembly rules serves both. Right for hundreds of projects;
 * move filtering into SQL if it ever reaches thousands.
 */
import type { CommuteDestination, GiftEvent, PopularSearch } from '../types';
import type {
  AmenityRow,
  BlockRow,
  ConfigurationRow,
  DeveloperRow,
  DocumentRow,
  FaqRow,
  FeaturedSlotRow,
  FloorGroupRow,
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
} from './rows';

export interface CatalogTables {
  zones: ZoneRow[];
  blocks: BlockRow[];
  developers: DeveloperRow[];
  /** Published projects only. */
  projects: ProjectRow[];
  rera: ReraRow[];
  /** No availability here: tower rows are sent to the open project page as they are. */
  towers: TowerRow[];
  configurations: ConfigurationRow[];
  floorGroups: FloorGroupRow[];
  amenities: AmenityRow[];
  projectAmenities: ProjectAmenityRow[];
  nearby: NearbyRow[];
  faqs: FaqRow[];
  media: MediaRow[];
  documents: DocumentRow[];
  paymentPlans: PaymentPlanRow[];
  paymentPlanProjects: PaymentPlanProjectRow[];
  installments: InstallmentRow[];
  featured: FeaturedSlotRow[];
  popularSearches: Record<'residential' | 'commercial', PopularSearch[]>;
  /** Gated availability, kept apart from the open rows. */
  unlocked: UnlockedSeed;
  destinations: CommuteDestination[];
  /** Published events only. */
  events: GiftEvent[];
}

const byId = <T extends { id: string }>(rows: T[]): Map<string, T> =>
  new Map(rows.map((r) => [r.id, r]));

export function buildCatalog(tables: CatalogTables) {
  return {
    ...tables,
    index: {
      zone: byId(tables.zones),
      block: byId(tables.blocks),
      developer: byId(tables.developers),
      project: byId(tables.projects),
      media: byId(tables.media),
      amenity: byId(tables.amenities),
    },
  };
}

export type Catalog = ReturnType<typeof buildCatalog>;

export type LoadCatalog = () => Promise<Catalog>;
