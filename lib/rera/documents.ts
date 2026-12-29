/**
 * The files a developer filed with a registration that help fill a listing. The same record also
 * lists tax returns, accounts and identity papers: only the named ones are ever read out.
 */
const ORIGIN = 'https://gujrera.gujarat.gov.in';

export const RERA_DOCUMENTS = [
  { kind: 'brochure', label: 'Brochure', field: 'brochureOfCurrentProjectDocUId' },
  {
    kind: 'building-plan',
    label: 'Approved building plan',
    field: 'approvedBuildingPlanPlottingPlanUId',
  },
  { kind: 'layout-plan', label: 'Layout plan', field: 'approveLayoutPlanDocUId' },
] as const;

const object = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** GujRERA's address of one of those files, from its list for the project; null if none. */
export function documentUrl(body: unknown, kind: string): string | null {
  const field = RERA_DOCUMENTS.find((d) => d.kind === kind)?.field;
  if (!field) return null;
  const listed = object(object(body).data ?? body).projectdoc;
  const uid = object(listed)[field];
  return typeof uid === 'string' && /^[A-Za-z0-9]{16,200}$/.test(uid)
    ? `${ORIGIN}/vdms/download/${uid}`
    : null;
}
