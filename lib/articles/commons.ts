/** Reads Wikimedia Commons' answer about pictures, keeping only those free to use with credit. */
import { plainText } from '@/lib/news/text';

export interface CommonsPicture {
  /** "File:…", its name on Commons. */
  title: string;
  thumbUrl: string;
  pageUrl: string;
  credit: string;
  licence: string;
  licenceUrl: string | null;
}

/** Public domain and attribution licences: nothing that bars commercial use or changes. */
const FREE = /^(cc0|public domain|cc[ -]by(-sa)?([ -]\d(\.\d)?)?([ -][a-z]{2})?)$/i;

export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';

export function commonsQuery(by: { search: string } | { title: string }, width: number): string {
  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: String(width),
    ...('title' in by
      ? { titles: by.title }
      : {
          generator: 'search',
          gsrnamespace: '6',
          gsrlimit: '12',
          gsrsearch: `${by.search} filetype:bitmap`,
        }),
  });
  return `${COMMONS_API}?${query}`;
}

export function readCommons(body: unknown): CommonsPicture[] {
  const pages = (body as { query?: { pages?: Record<string, unknown> } })?.query?.pages ?? {};
  return Object.values(pages).flatMap((page) => {
    const { title, imageinfo } = page as {
      title?: string;
      imageinfo?: {
        thumburl?: string;
        descriptionurl?: string;
        extmetadata?: Record<string, { value?: string }>;
      }[];
    };
    const info = imageinfo?.[0];
    const meta = info?.extmetadata ?? {};
    const licence = plainText(meta.LicenseShortName?.value ?? '');
    const credit = plainText(meta.Artist?.value ?? '').slice(0, 120);
    const free = FREE.test(licence);
    // An attribution licence with no one to name cannot be honoured.
    const nameless = !credit && !/^(cc0|public domain)$/i.test(licence);
    if (!title || !info?.thumburl?.startsWith('https://') || !free || nameless) return [];
    return [
      {
        title,
        thumbUrl: info.thumburl,
        pageUrl: info.descriptionurl ?? '',
        credit: credit || 'Wikimedia Commons',
        licence,
        licenceUrl: meta.LicenseUrl?.value ?? null,
      },
    ];
  });
}
