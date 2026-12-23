/**
 * GujRERA's list of a district's registered projects, and a project's drawn plot. Every row of
 * the list also carries the promoter's phone, email, PAN and Aadhaar and the project's costs:
 * only the named fields below are ever read out.
 */
import { boundaryCentre, parseBoundary } from './gujrera';
import type { RegulatorPoint } from './types';
import { gujreraCall } from './unit-list';

export interface DistrictRow {
  projectId: string;
  regNo: string;
  name: string;
  address: string;
}

type Json = Record<string, unknown>;
const object = (v: unknown): Json | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : null;
const clean = (v: unknown) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim();

/** GIFT City is in Gandhinagar district. */
export async function readDistrictList(district = 'Gandhinagar'): Promise<DistrictRow[]> {
  const list = object(
    await gujreraCall(`/dashboard/get-district-wise-projectlist/0/0/all/${district}/all`),
  );
  return (Array.isArray(list?.data) ? list.data : []).flatMap((entry) => {
    const row = object(entry);
    const projectId = String(row?.projectRegId ?? '');
    const regNo = clean(row?.regNo);
    if (!regNo || !/^\d{1,12}$/.test(projectId)) return [];
    return [
      { projectId, regNo, name: clean(row?.projectName), address: clean(row?.project_address) },
    ];
  });
}

/** The middle of the plot as drawn on GujRERA's map, or null when none is drawn. */
export async function readPlotCentre(projectId: string): Promise<RegulatorPoint | null> {
  if (!/^\d{1,12}$/.test(projectId)) return null;
  const body = object(
    await gujreraCall(`/maplocation/public/getProjectLocations/${projectId}`).catch((cause) => {
      // GujRERA answers 400, not an empty list, for some registrations with no map.
      if (cause instanceof Error && cause.message.endsWith('400')) return null;
      throw cause;
    }),
  );
  return boundaryCentre(parseBoundary(body?.coordinates));
}
