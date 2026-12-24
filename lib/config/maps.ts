/**
 * Where the map pictures and place search come from. OpenStreetMap until the site has its own
 * domain (user, 2026-12-24), then Google Maps. Swap the providers here.
 */

/**
 * OpenStreetMap's shared tile server. Its policy: credit shown, the page's Referer sent, only
 * the tiles on screen (no bulk or offline use), and access can be withdrawn from heavy users.
 * https://operations.osmfoundation.org/policies/tiles/
 */
export const MAP_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  maxZoom: 19,
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Report a map problem</a>',
};

/**
 * Travel times and distances by road, from the OpenStreetMap routers FOSSGIS runs for everyone:
 * one request a second at most, no heavy use, no live traffic.
 * https://routing.openstreetmap.de/about.html
 */
export const ROUTERS = {
  drive: 'https://routing.openstreetmap.de/routed-car',
  walk: 'https://routing.openstreetmap.de/routed-foot',
} as const;

/**
 * Place search as the visitor types: Photon, over OpenStreetMap data. A shared server meant for
 * occasional searches, so it is asked late, for three letters or more, and answers are kept.
 * https://photon.komoot.io
 */
export const PLACE_SEARCH_URL = 'https://photon.komoot.io/api/';

/** Gandhinagar, Ahmedabad and around: where places are searched and routes are asked for. */
export const SEARCH_AREA = { west: 72.3, south: 22.8, east: 73.0, north: 23.5 };

/** Says what is calling, and nothing about who runs the site. */
export const MAP_USER_AGENT = 'listing-research/1.0';
