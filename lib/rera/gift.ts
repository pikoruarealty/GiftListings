/** Which GujRERA registrations are GIFT City's: clues narrow the district list, the drawn plot decides. */
import type { RegulatorPoint } from './types';

/** On 2026-12-23 every plot in GIFT City fell inside this box, and every neighbour outside it. */
const BOX = { south: 23.15, north: 23.172, west: 72.672, east: 72.71 };

export const inGiftCity = ({ lat, lng }: RegulatorPoint): boolean =>
  lat > BOX.south && lat < BOX.north && lng > BOX.west && lng < BOX.east;

/** Registered with GIFT City's own planning authority, which covers nothing else. */
export const hasGiftNumber = (registrationNumber: string): boolean =>
  /\/GIFT[^/]*\//i.test(registrationNumber);

/** GIFT City and the villages it is built on, as filings spell them. */
const PLACE = /gift|ratanpur|(phi|pi|fi)ro[zj]pur|shahpur/i;
/** "Block No 25", as GIFT City addresses are written. */
const BLOCK = /\bblock\b\D{0,8}(?<!\d)[1-6]\d(?!\d)/i;

/**
 * Whether a registration is worth a look at its plot. Wide on purpose: a miss is a project
 * nobody sees, a false hit costs one request. A name search for "GIFT City" misses filings whose
 * address is blank or names only the village.
 */
export function worthChecking(row: { regNo: string; name: string; address: string }): boolean {
  const address = row.address.trim();
  return (
    hasGiftNumber(row.regNo) ||
    PLACE.test(`${row.name} ${address}`) ||
    BLOCK.test(address) ||
    /^(na)?$/i.test(address)
  );
}

/** The part of a number that identifies it ("CAA10420"): the rest differs between sources. */
export const codeOf = (registrationNumber: string): string | null =>
  registrationNumber.split('/')[5]?.trim().toUpperCase() || null;

/** Whether what was typed is a code on its own rather than a full number. */
export const isCode = (input: string): boolean =>
  /^[A-Z]{2,3}\d{0,3}[A-Z]{0,2}\d{5,6}$/i.test(input);
