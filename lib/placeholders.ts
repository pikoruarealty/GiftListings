// MOCK-DATA: stand-in block pictures, until blocks have images.
/** How many block pictures there are in public/placeholders. */
const BLOCK_PICTURES = 5;

/**
 * Blocks have no photo in the schema, so the UI shows a labelled top-down placeholder,
 * unlike the front-on buildings used for projects. The block number picks which one, so
 * neighbouring cards differ.
 */
export function blockPlaceholder(blockNo: number): string {
  return `/placeholders/block-${(blockNo % BLOCK_PICTURES) + 1}.svg`;
}

/** Two-letter monogram for developers without a logo ("Aurelia Developers" -> "AD"). */
export function monogram(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

/** Stand-in artwork is never counted as a picture of a building. */
export const isPlaceholder = (url: string | null) => !!url?.startsWith('/placeholders/');
