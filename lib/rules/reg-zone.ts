import type { Mode, ProjectType, RegZoneConfidence, RegZoneInfo, SezSubtype } from '@/data/types';
import { isCommercialType } from './mode';

export const CONFIDENCE_LABEL: Record<RegZoneConfidence, string> = {
  confirmed: 'Confirmed',
  likely: 'Likely',
  unverified: 'Unverified',
};

const SEZ_AREA_LABEL: Record<SezSubtype, string> = {
  processing: 'Processing area',
  non_processing: 'Non-processing area',
  dual_use: 'Dual use area',
  sez_only: 'SEZ-only area',
};

export interface RegZoneTag {
  /** "SEZ", "DTA" or "Zone status" (when unknown). */
  label: string;
  /** Always present: Confirmed, Likely or Unverified. */
  confidenceLabel: string;
  confidence: RegZoneConfidence;
  /** What visitors read: "SEZ" once confirmed, otherwise "DTA · Likely". */
  text: string;
  /** Second line for SEZ projects, e.g. "Non-processing area". */
  subtypeLabel: string | null;
}

/**
 * The single gate for SEZ/DTA wording. Returns null (so nothing renders) unless
 * the visitor is in Commercial mode AND the project is a commercial-type project.
 * Never render `regZone` anywhere without going through this function.
 */
export function regZoneTag(
  info: RegZoneInfo,
  projectType: ProjectType,
  mode: Mode,
): RegZoneTag | null {
  if (mode !== 'commercial' || !isCommercialType(projectType)) return null;

  const confidenceLabel = CONFIDENCE_LABEL[info.confidence];
  if (info.regZone === 'unknown') {
    return {
      label: 'Zone status',
      confidence: 'unverified',
      confidenceLabel: CONFIDENCE_LABEL.unverified,
      text: 'SEZ/DTA unverified',
      subtypeLabel: null,
    };
  }
  const label = info.regZone === 'sez' ? 'SEZ' : 'DTA';
  const subtypeLabel =
    info.regZone === 'sez' && info.sezSubtype ? SEZ_AREA_LABEL[info.sezSubtype] : null;
  return {
    label,
    confidence: info.confidence,
    confidenceLabel,
    // A confirmed zone needs no qualifier; anything less always says so.
    text: info.confidence === 'confirmed' ? label : `${label} · ${confidenceLabel}`,
    subtypeLabel,
  };
}
