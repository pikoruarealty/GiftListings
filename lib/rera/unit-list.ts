/**
 * Every unit GujRERA lists for a project, homes and offices alike. The adapter's own reading
 * keeps only homes. Each row also holds a price, a buyer's name and a phone number: only the
 * unit's number, carpet area, balcony and terrace area, use and booked status are ever read out.
 */
import { legacyTlsFetch } from './legacy-tls-fetch';
import { balconySqmOf } from './rera-area';

const ORIGIN = 'https://gujrera.gujarat.gov.in';

export interface ListedUnit {
  block: string;
  number: string;
  carpetSqm: number;
  /** Exclusive balcony and terrace area; absent where none is filed. */
  balconySqm?: number | null;
  usage: string;
  booked: boolean | null;
}

type Json = Record<string, unknown>;
const object = (v: unknown): Json | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : null;
const pause = () => new Promise((done) => setTimeout(done, 300));

/** One polite, timed request to GujRERA's public endpoints. */
export async function gujreraCall(
  path: string,
  body?: unknown,
  timeoutMs = 30_000,
): Promise<unknown> {
  const res = await legacyTlsFetch(`${ORIGIN}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'GiftCityDekho-RERA-Check/1.0',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`GujRERA answered ${res.status}`);
  return res.json();
}

/** A district's list is some 1,700 rows, which GujRERA can take over a minute to send. */
export const readDistrictRows = (district: string) =>
  gujreraCall(
    `/dashboard/get-district-wise-projectlist/0/0/all/${district}/all`,
    undefined,
    100_000,
  );

/** The registration number that carries this code ("CAA10420"), from the district's list. */
export async function findNumberByCode(code: string): Promise<string | null> {
  const list = object(await readDistrictRows('Gandhinagar'));
  const rows = Array.isArray(list?.data) ? list.data : [];
  const hit = rows.find((r) => String(object(r)?.regNo ?? '').includes(`/${code}/`));
  return hit ? String(object(hit)!.regNo) : null;
}

export async function readUnitList(projectId: string, blocks: string[]): Promise<ListedUnit[]> {
  if (!/^\d{1,12}$/.test(projectId)) return [];
  const quarter = object(
    object(await gujreraCall(`/quarter/public/get-qtr-form-details/${projectId}`))?.data,
  );
  const formThreeId = Number(quarter?.formThreeId);
  if (!Number.isInteger(formThreeId)) return [];
  const units: ListedUnit[] = [];
  for (const block of blocks) {
    await pause();
    const body = object(
      await gujreraCall('/formthree/public/get-inv-details-for-view', {
        blockName: block,
        formThreeId,
      }),
    );
    for (const entry of Array.isArray(body?.data) ? body.data : []) {
      const row = object(entry);
      const number = String(row?.flatNo ?? '').trim();
      const carpetSqm = Number(row?.carpetArea);
      if (!number || !(carpetSqm >= 1 && carpetSqm <= 5000)) continue;
      const status = String(row?.status ?? '').toUpperCase();
      const balconySqm = balconySqmOf(row?.areaofExBalcony);
      units.push({
        block,
        number,
        carpetSqm,
        ...(balconySqm === null ? {} : { balconySqm }),
        usage: String(row?.usage ?? ''),
        booked: status === 'BOOKED' ? true : status === 'UNBOOKED' ? false : null,
      });
    }
  }
  return units;
}
