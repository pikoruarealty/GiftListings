// MOCK-DATA: stand-in block pictures, until blocks have images.
import type { LandUse } from '@/data/types';

/** Blocks have no photo in the schema, so the UI shows a labelled placeholder by land use. */
export function blockPlaceholder(landUse: LandUse): string {
  switch (landUse) {
    case 'commercial':
      return '/placeholders/commercial-1.svg';
    case 'mixed':
      return '/placeholders/commercial-3.svg';
    default:
      return '/placeholders/tower-3.svg';
  }
}

/** Two-letter monogram for developers without a logo ("Aurelia Developers" -> "AD"). */
export function monogram(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
