import { PROJECT_TYPE_LABEL, STAGE_LABEL } from '@/lib/rules';
import { CONSTRUCTION_LABEL, UNIT_KIND_LABEL } from '@/lib/rules/labels';

const from = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const TYPE_OPTIONS = from(PROJECT_TYPE_LABEL);
export const STAGE_OPTIONS = from(STAGE_LABEL);
export const KIND_OPTIONS = from(UNIT_KIND_LABEL);
export const AREA_BASIS_OPTIONS = from({ carpet: 'Carpet area', not_stated: 'Not stated' });
export const ZONE_OPTIONS = from({ dta: 'DTA', sez: 'SEZ', unknown: 'Not known' });
export const SUBTYPE_OPTIONS = from({
  processing: 'Processing',
  non_processing: 'Non-processing',
  dual_use: 'Dual use',
  sez_only: 'SEZ only',
});
export const CONFIDENCE_OPTIONS = from({
  confirmed: 'Confirmed',
  likely: 'Likely',
  unverified: 'Unverified',
});
export const FILE_OPTIONS = from({
  photo: 'Photo',
  floor_plan: 'Floor plan',
  master_plan: 'Site plan',
  brochure: 'Brochure (PDF, behind the code)',
  price_sheet: 'Price sheet (PDF, behind the code)',
});
export const BUILD_OPTIONS = from(CONSTRUCTION_LABEL);
export const PLAN_OPTIONS = from({
  construction_linked: 'Construction linked',
  time_linked: 'Time linked',
  possession_linked: 'Possession linked',
  other: 'Other',
});
/** Metro and landmark are not here: they are measured automatically. */
export const PLACE_OPTIONS = from({
  airport: 'Airport',
  school: 'School',
  hospital: 'Hospital',
  mall: 'Mall',
  office_hub: 'Business district',
  other: 'Other place',
});
