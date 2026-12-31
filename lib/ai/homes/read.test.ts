import { describe, expect, it } from 'vitest';
import { basisOf, toSqft } from './areas';
import { readHomes } from './read';
import type { ChatRequest } from './provider';
import type { PageSource } from './tools';

const source: PageSource = {
  pageCount: 3,
  render: async () => {
    const sharp = (await import('sharp')).default;
    return sharp({ create: { width: 400, height: 300, channels: 3, background: '#fff' } })
      .png()
      .toBuffer();
  },
  text: async () => [],
};

const answer = (content: string | null, calls: number[] = []) =>
  JSON.stringify({
    provider: 'fake',
    usage: { cost: 0.01 },
    choices: [
      {
        finish_reason: calls.length ? 'tool_calls' : 'stop',
        message: {
          content,
          tool_calls: calls.map((page) => ({
            id: `c${page}`,
            type: 'function',
            function: {
              name: 'view_region',
              arguments: JSON.stringify({ page, box: { left: 0, top: 0, width: 1, height: 1 } }),
            },
          })),
        },
      },
    ],
  });

const box = { left: 0, top: 0, width: 1, height: 1 };
const map = {
  homes: [
    {
      name: '3 BHK - Lower Penthouse',
      penthouse: true,
      drawings: [
        { page: 1, box, level: 'Lower Penthouse 33rd Floor' },
        { page: 2, box, level: 'Upper Penthouse 34th Floor' },
      ],
    },
    { name: '2BHK - Type 01', penthouse: false, drawings: [{ page: 3, box, level: null }] },
  ],
  doubts: [],
};
const area = (label: string, value: string, page: number) => ({
  label,
  value,
  unit: 'SQ.FT.',
  page,
});
const homes: Record<string, object> = {
  'Lower Penthouse': {
    name: '3 BHK - Lower Penthouse',
    bedrooms: 3,
    areas: [
      area('INDICATIVE SBA', '4329', 1),
      area('RERA CARPET + BALCONY + WASH', '1572.26', 1),
      area('TERRACE AREA', '170', 2),
    ],
    flats: ['A-3302', 'B 3302'],
    doubts: [],
  },
  'Type 01': {
    name: '2BHK - Type 01',
    bedrooms: 2,
    areas: [area('INDICATIVE SBA', '1582', 3), area('RERA CARPET + BALCONY + WASH', '870.01', 3)],
    flats: [],
    doubts: [],
  },
};

/** A stand-in model: it maps, then opens each home's pages before it answers. */
function model(sent: ChatRequest[]) {
  return async (request: ChatRequest) => {
    sent.push(request);
    // The task is the message after the shared context.
    const task = JSON.stringify(request.messages[2]);
    if (task.includes('map every home')) return answer(JSON.stringify(map));
    const name = Object.keys(homes).find((n) => task.includes(n))!;
    const opened = request.messages.some((m) => m.role === 'tool');
    if (!opened) return answer(null, name === 'Type 01' ? [3] : [1, 2]);
    return answer(JSON.stringify(homes[name]));
  };
}

const book = () => {
  const held = new Map<string, string>();
  return {
    get: async (key: string) => held.get(key) ?? null,
    put: async (key: string, raw: string) => void held.set(key, raw),
  };
};

describe('readHomes', () => {
  it('keeps a home on two floors as one, with the RERA figure and its flats', async () => {
    const sent: ChatRequest[] = [];
    const answers = book();
    const job = { source, send: model(sent), answers, model: 'm', capUsd: 1 };
    const read = await readHomes(job);
    expect(read.units).toEqual([
      expect.objectContaining({
        label: '3 BHK - Penthouse',
        unitKind: 'penthouse',
        bedrooms: 3,
        areaSqft: 4329,
        areaBasis: 'not_stated',
        reraSqft: 1572,
        flats: ['A-3302', 'B-3302'],
        page: 1,
      }),
      expect.objectContaining({ label: '2BHK - Type 01', reraSqft: 870, superBuiltUpSqft: 1582 }),
    ]);
    expect(read.cost).toBeGreaterThan(0);

    // Read again: every answer is saved, so nothing is sent or paid.
    const before = sent.length;
    const again = await readHomes(job);
    expect(sent.length).toBe(before);
    expect(again.cost).toBe(0);
    expect(again.units).toEqual(read.units);
  });

  it('stops at its budget and says which home was not read', async () => {
    const read = await readHomes({
      source,
      send: model([]),
      answers: book(),
      model: 'm',
      capUsd: 0.005,
    });
    expect(read.units).toEqual([]);
    expect(read.doubts.join(' ')).toContain('was not read');
  });
});

describe('areas', () => {
  it('takes the basis from the label and converts only a printed unit', () => {
    expect(basisOf('RERA CARPET + BALCONY + WASH =')).toBe('rera');
    expect(basisOf('RERA Carpet Area')).toBe('carpet');
    expect(basisOf('INDICATIVE SBA')).toBe('super');
    expect(basisOf('TERRACE AREA')).toBe('terrace');
    // Prana prints "AREA - 368 SQ FTS + BALCONY": the home's size, of no stated kind.
    expect(basisOf('AREA + BALCONY')).toBe('unstated');
    expect(basisOf('Balcony area')).toBe('balcony');
    expect(basisOf('2BHK')).toBe('unstated');
    expect(basisOf('Studio')).toBe('unstated');
    expect(basisOf('Penthouse terrace')).toBe('terrace');
    expect(basisOf('Area (Super Built-up)')).toBe('super');
    expect(toSqft('870.01', 'SQ.FT.')).toBe(870);
    expect(toSqft('80.07', 'SQ.MT.')).toBe(862);
    expect(toSqft('1,250', null)).toBeNull();
  });
});
