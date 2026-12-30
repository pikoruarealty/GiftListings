import type {
  ConstructionStatus,
  NearbyCategory,
  ProjectType,
  Stage,
  UnitKind,
} from '@/data/types';

export const STAGE_LABEL: Record<Stage, string> = {
  upcoming: 'Upcoming',
  new_launch: 'New launch',
  under_construction: 'Under construction',
  ready_to_move: 'Ready to move',
};

export const CONSTRUCTION_LABEL: Record<ConstructionStatus, string> = {
  not_started: 'Not started',
  under_construction: 'Under construction',
  completed: 'Completed',
};

export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  mixed: 'Mixed use',
  retail: 'Retail',
  hospitality: 'Hospitality',
};

export const UNIT_KIND_LABEL: Record<UnitKind, string> = {
  apartment: 'Apartment',
  penthouse: 'Penthouse',
  office: 'Office',
  full_floor_plate: 'Full floor',
  coworking_managed: 'Managed workspace',
  retail_showroom: 'Retail / showroom',
  restaurant: 'Restaurant',
  hospitality_unit: 'Hospitality unit',
};

export const NEARBY_LABEL: Record<NearbyCategory, string> = {
  metro: 'Metro',
  landmark: 'Landmark',
  airport: 'Airport',
  school: 'School',
  hospital: 'Hospital',
  mall: 'Mall',
  office_hub: 'Business district',
  other: 'Nearby',
};

/** Spelled out where a visitor picks a zone. Tags and chips stay "SEZ" and "DTA". */
export const ZONE_FULL_NAME = {
  sez: 'Special Economic Zone (SEZ)',
  dta: 'Domestic Tariff Area (DTA)',
} as const;
