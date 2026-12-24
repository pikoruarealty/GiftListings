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
