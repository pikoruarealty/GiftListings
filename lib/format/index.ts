import type { AreaUnit } from '@/data/types';

/**
 * Every number, price, area and date shown to a visitor goes through here.
 * Indian conventions: lakh/crore grouping, "Lac" and "Cr", en-IN digit grouping.
 */

const NUMBER_IN = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const INT_IN = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

const LAC = 100_000;
const CRORE = 10_000_000;

export const SQFT_PER_SQM = 10.7639104167;
const SQM_PER_SQFT = 0.09290304;

export const PRICE_ON_REQUEST = 'On request';

export function formatNumber(value: number): string {
  return NUMBER_IN.format(value);
}

export function formatInteger(value: number): string {
  return INT_IN.format(Math.round(value));
}

/** Round to 2 decimals and drop trailing zeros: 1.50 -> "1.5". */
function trimmed(value: number): string {
  return NUMBER_IN.format(Math.round(value * 100) / 100);
}

/**
 * Rupees as ₹ with Lac / Cr.
 *   7_100_000    -> "₹71 Lac"
 *   11_200_000   -> "₹1.12 Cr"
 *   85_000       -> "₹85,000"
 */
export function formatInr(amountInr: number): string {
  const amount = Math.max(0, Math.round(amountInr));
  if (amount >= CRORE) return `₹${trimmed(amount / CRORE)} Cr`;
  if (amount >= LAC) {
    const lac = Math.round((amount / LAC) * 100) / 100;
    // 99.996 Lac rounds to 100 Lac, which is 1 Cr.
    if (lac >= 100) return `₹${trimmed(lac / 100)} Cr`;
    return `₹${trimmed(lac)} Lac`;
  }
  return `₹${INT_IN.format(amount)}`;
}

/** "₹1.12 Cr – ₹1.68 Cr", one value when equal, "On request" when unknown. */
export function formatInrRange(
  minInr: number | null | undefined,
  maxInr: number | null | undefined,
): string {
  if (minInr == null && maxInr == null) return PRICE_ON_REQUEST;
  const lo = minInr ?? maxInr!;
  const hi = maxInr ?? minInr!;
  const a = formatInr(lo);
  const b = formatInr(hi);
  return a === b ? a : `${a} – ${b}`;
}

export function formatPriceFrom(minInr: number | null | undefined): string {
  return minInr == null ? PRICE_ON_REQUEST : `From ${formatInr(minInr)}`;
}

// ------------------------------------------------------------------ area

export function sqftToSqm(sqft: number): number {
  return sqft * SQM_PER_SQFT;
}

function areaNumber(sqft: number, unit: AreaUnit): string {
  if (unit === 'sqm') {
    const sqm = sqftToSqm(sqft);
    return NUMBER_IN.format(Math.round(sqm * 10) / 10);
  }
  return INT_IN.format(Math.round(sqft));
}

export function areaUnitLabel(unit: AreaUnit): string {
  return unit === 'sqm' ? 'sq m' : 'sq ft';
}

/** "1,265 sq ft" or "117.5 sq m". Storage is always sq ft. */
export function formatArea(sqft: number, unit: AreaUnit): string {
  return `${areaNumber(sqft, unit)} ${areaUnitLabel(unit)}`;
}

export function formatAreaRange(
  minSqft: number | null | undefined,
  maxSqft: number | null | undefined,
  unit: AreaUnit,
): string | null {
  if (minSqft == null && maxSqft == null) return null;
  const lo = minSqft ?? maxSqft!;
  const hi = maxSqft ?? minSqft!;
  const a = areaNumber(lo, unit);
  const b = areaNumber(hi, unit);
  return a === b ? `${a} ${areaUnitLabel(unit)}` : `${a} – ${b} ${areaUnitLabel(unit)}`;
}

/** Price per area: "₹8,850 / sq ft" or per sq m. */
export function formatRate(ratePerSqftInr: number, unit: AreaUnit): string {
  const value = unit === 'sqm' ? ratePerSqftInr * SQFT_PER_SQM : ratePerSqftInr;
  return `₹${INT_IN.format(Math.round(value))} / ${areaUnitLabel(unit)}`;
}

export function formatAcres(acres: number): string {
  return `${trimmed(acres)} ${acres === 1 ? 'acre' : 'acres'}`;
}

// ------------------------------------------------------------------ dates

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(iso: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(iso);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3] ?? 1) };
}

/** "24 Dec 2026, 4:30 pm" for a moment in time, in India time whatever the machine's zone. */
export function formatIndiaDateTime(iso: string): string {
  const india = new Date(new Date(iso).getTime() + 5.5 * 3_600_000).toISOString();
  const minutes = Number(india.slice(11, 13)) * 60 + Number(india.slice(14, 16));
  return `${formatDate(india.slice(0, 10))}, ${formatClock(minutes)}`;
}

/** "Dec 2027" */
export function formatMonthYear(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const p = parts(iso);
  if (!p || p.m < 1 || p.m > 12) return null;
  return `${MONTHS[p.m - 1]} ${p.y}`;
}

/** "18 Dec 2026" */
export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const p = parts(iso);
  if (!p || p.m < 1 || p.m > 12) return null;
  return `${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
}

/** Derived "Updated 2d ago" (not stored). */
export function formatUpdatedAgo(
  iso: string | null | undefined,
  now: Date = new Date(),
): string | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const days = Math.floor((now.getTime() - then) / 86_400_000);
  if (days <= 0) return 'Updated today';
  if (days < 7) return `Updated ${days}d ago`;
  if (days < 30) return `Updated ${Math.floor(days / 7)}w ago`;
  if (days < 365) return `Updated ${Math.floor(days / 30)}mo ago`;
  return `Updated ${Math.floor(days / 365)}y ago`;
}

// ------------------------------------------------------------------ misc

/** "+916354359222" -> "+91 63543 59222". Other shapes are returned unchanged. */
export function formatPhoneDisplay(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** Ten-digit Indian mobile, no spaces, starting 6-9. */
export function isValidIndianMobile(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export function toE164India(digits: string): string {
  return `+91${digits}`;
}

/** "600 m" under a kilometre, otherwise "2.4 km". */
export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${trimmed(km)} km`;
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatInteger(count)} ${count === 1 ? singular : plural}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Thu, 24 Dec" from "2026-12-24". */
export function formatWeekdayDate(iso: string): string {
  const p = parts(iso);
  if (!p) return iso;
  const weekday = WEEKDAYS[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()];
  return `${weekday}, ${p.d} ${MONTHS[p.m - 1]}`;
}

/** Minutes after midnight as "2:30 pm". */
export function formatClock(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  const min = String(minutes % 60).padStart(2, '0');
  return `${hour % 12 || 12}:${min} ${hour < 12 ? 'am' : 'pm'}`;
}

/** "+919876543210" as "+91 98765 43210". */
export function formatIndianMobile(phoneE164: string): string {
  const digits = phoneE164.slice(-10);
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** "₹28,000 – ₹48,000 / month" */
export function formatMonthly(range: { minInr: number; maxInr: number }): string {
  return `${formatInrRange(range.minInr, range.maxInr)} / month`;
}
