/** Facts about GIFT City that the site states to visitors. Check the source before changing one. */

/** GIFT City's metro station, where OpenStreetMap places it. Distances are routed to here. */
export const GIFT_METRO = { name: 'GIFT City Metro Station', lat: 23.15335, lng: 72.68558 };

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
