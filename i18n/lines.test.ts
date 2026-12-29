import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OFFER_MODE_LABEL } from '@/lib/rules/offer-modes';
import {
  CONSTRUCTION_LABEL,
  NEARBY_LABEL,
  PROJECT_TYPE_LABEL,
  STAGE_LABEL,
  UNIT_KIND_LABEL,
} from '@/lib/rules/labels';
import { PROJECT_FACTS } from '@/lib/config/project-facts';
import { COVER_LABEL, SOURCE_LABEL } from '@/lib/rules/sources';
import { FEATURES } from '@/lib/match/features';
import { HANDOVERS } from '@/lib/match/handover';
import { NOT_OFFERED } from '@/lib/match/wording';
import { IFSCA_FIGURES } from '@/lib/ifsca';
import { SHORTLISTS } from '@/lib/insights';
import { USE_LABEL } from '@/lib/inventory';
import { STAGE_NAME } from '@/lib/updates/describe';
import { TOPIC_NAME } from '@/lib/updates/message';
import { LINES } from './lines';

const known = new Set(LINES.map((line) => line[0]));

function files(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'admin' ? [] : files(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });
}

const TEXT = `'((?:[^'\\\\\\n]|\\\\.)*)'|"([^"\\n]*)"`;
/** `t('…')`, and both sides of `t(x ? '…' : '…')`. */
const CALLS = [
  new RegExp(`(?<![\\w.])t\\(\\s*(?:${TEXT})`, 'g'),
  new RegExp(
    `(?<![\\w.])t\\(\\s*[^'"()]*(?:\\([^()]*\\))?[^'"()]*\\?\\s*(?:${TEXT})\\s*:\\s*(?:${TEXT})`,
    'g',
  ),
];

/** Every line written in a screen or a wording helper. */
const used = ['app/[locale]', 'components', 'lib'].flatMap(files).flatMap((file) => {
  const code = readFileSync(file, 'utf8');
  return CALLS.flatMap((call) =>
    [...code.matchAll(call)].flatMap((m) =>
      m
        .slice(1)
        .filter((line): line is string => line !== undefined)
        .map((line) => ({ file, line: line.replaceAll("\\'", "'") })),
    ),
  );
});

describe('Hindi and Gujarati lines', () => {
  it('has each line once, with both languages filled in', () => {
    expect(LINES.filter((line, i) => LINES.findIndex((l) => l[0] === line[0]) !== i)).toEqual([]);
    expect(LINES.filter((line) => !line[1].trim() || !line[2].trim())).toEqual([]);
  });

  it('keeps the same {places} in every language', () => {
    const places = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    expect(
      LINES.filter((l) => places(l[1]) !== places(l[0]) || places(l[2]) !== places(l[0])),
    ).toEqual([]);
  });

  it('has a translation for every line on screen', () => {
    expect(used.length).toBeGreaterThan(100);
    expect(used.filter((u) => !known.has(u.line))).toEqual([]);
  });

  it('has a translation for every label list', () => {
    const labels = [
      STAGE_LABEL,
      CONSTRUCTION_LABEL,
      PROJECT_TYPE_LABEL,
      UNIT_KIND_LABEL,
      NEARBY_LABEL,
      OFFER_MODE_LABEL,
      SOURCE_LABEL,
      COVER_LABEL,
      FEATURES,
      HANDOVERS,
      NOT_OFFERED,
      STAGE_NAME,
      TOPIC_NAME,
      USE_LABEL,
    ].flatMap((map) => Object.values(map));
    const all = [
      ...labels,
      ...PROJECT_FACTS.map((f) => f.label),
      ...SHORTLISTS.flatMap((l) => [l.title, l.rule]),
      ...Object.values(IFSCA_FIGURES).map((f) => f.label),
    ];
    expect(all.filter((l) => !known.has(l))).toEqual([]);
  });
});
