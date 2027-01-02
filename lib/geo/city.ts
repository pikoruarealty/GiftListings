/**
 * GIFT City's own boundary, from the city's master plan. It is placed by the SEZ line on the same
 * plan, so it is for drawing on a map: whether something is in GIFT City comes from its record.
 */
import outline from './city-outline.json';

export const CITY_OUTLINE = (outline.ring as [number, number][]).map(([lng, lat]) => ({
  lat,
  lng,
}));
