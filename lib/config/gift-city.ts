/** Facts about GIFT City that the site states to visitors. Check the source before changing one. */

/** GIFT City's metro station, where OpenStreetMap places it. Distances are routed to here. */
export const GIFT_METRO = { name: 'GIFT City Metro Station', lat: 23.15335, lng: 72.68558 };

/**
 * Places most people know, where OpenStreetMap puts them (read 2026-12-24). A card names the one
 * nearest the project. Add the GIFT City Club and Grand Mercure when their map pins are known.
 */
export const LANDMARKS: readonly { name: string; lat: number; lng: number }[] = [
  { name: 'GIFT One Tower', lat: 23.16472, lng: 72.68016 },
  { name: 'World Trade Center', lat: 23.16302, lng: 72.6873 },
  GIFT_METRO,
];

/**
 * All GIFT City land is leased by GIFTCL for 99 years, counted from the builder's agreement
 * (GIFTCL Development Rights Allotment Policy, September 2024). Never write "freehold".
 */
export const HOME_TENURE = '99-year leasehold';

/**
 * Who may live in a home depends on when its construction started, and the current rule is not
 * confirmed (see docs/TASKS.md), so the site sends the question to the advisor.
 */
export const HOME_ELIGIBILITY = 'Ask us';
