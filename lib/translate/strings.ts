/** Which of a project's words are translated, and how a translation is looked up. */
import { GIFT_METRO, LANDMARKS } from '@/lib/config/gift-city';
import type { Translations } from '@/data/types';

export type Target = 'hi' | 'gu';

export type StringKind =
  | 'name'
  | 'address'
  | 'overview'
  | 'highlight'
  | 'specification'
  | 'question'
  | 'amenity'
  | 'place';

export interface Source {
  text: string;
  kind: StringKind;
}

/** Places the site already names in every language (i18n/lines). */
const KNOWN = new Set([GIFT_METRO.name, ...LANDMARKS.map((l) => l.name)]);

export interface ProjectWords {
  name: string;
  addressText: string | null;
  overview: string;
  highlights: string[];
  specifications: { title: string; lines: string[] }[];
  faqs: { question: string; answer: string }[];
  amenities: string[];
  nearby: string[];
}

/** Every English string of a project that a visitor reads, once each. */
export function projectStrings(p: ProjectWords): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  const add = (kind: StringKind, ...texts: (string | null)[]) => {
    for (const text of texts) {
      if (!text?.trim() || seen.has(text)) continue;
      seen.add(text);
      out.push({ text, kind });
    }
  };
  add('name', p.name);
  add('address', p.addressText);
  add('overview', p.overview);
  add('highlight', ...p.highlights);
  add('specification', ...p.specifications.flatMap((s) => [s.title, ...s.lines]));
  add('question', ...p.faqs.flatMap((f) => [f.question, f.answer]));
  add('amenity', ...p.amenities);
  add('place', ...p.nearby.filter((name) => !KNOWN.has(name)));
  return out;
}

/** The translation, or the English where there is none. */
export const inLanguage = (
  translations: Translations | undefined,
  english: string,
  language: Target,
): string => translations?.[english]?.[language]?.trim() || english;

/**
 * The translations to keep: only for words that are still there, and only filled languages.
 * Typing nothing removes a translation.
 */
export function tidyTranslations(entries: Translations, sources: string[]): Translations {
  const current = new Set(sources);
  const out: Translations = {};
  for (const [english, value] of Object.entries(entries)) {
    if (!current.has(english)) continue;
    const hi = value.hi?.trim().slice(0, 3000);
    const gu = value.gu?.trim().slice(0, 3000);
    if (hi || gu) out[english] = { ...(hi ? { hi } : {}), ...(gu ? { gu } : {}) };
  }
  return out;
}

/** Figures in the English that a translation has dropped or changed: worth a second look. */
export function missingFigures(english: string, translated: string): string[] {
  const digits = translated.replace(/[\u0966-\u096F\u0AE6-\u0AEF]/g, (d) => {
    const code = d.charCodeAt(0);
    return String(code - (code >= 0x0ae6 ? 0x0ae6 : 0x0966));
  });
  return (english.match(/\d+(?:\.\d+)?/g) ?? []).filter((n) => !digits.includes(n));
}
