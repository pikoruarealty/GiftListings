/**
 * What a reader can do with the brochure: see many pages at once, read a page's own text, and look
 * at a piece of a page enlarged. Ported from PropCompare (`src/lib/ocr/agent/tools/page.ts`). Its
 * layout-finder, area-table and RERA tools are not ported: less is read here.
 */
import sharp from 'sharp';
import type { TextItem } from '@/lib/pdf';
import type { Tools } from './loop';
import type { Picture } from './request';

export interface PageSource {
  pageCount: number;
  /** The page as a PNG, `width` pixels wide. */
  render(page: number, width: number): Promise<Buffer>;
  text(page: number): Promise<TextItem[]>;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The long side of a piece, as large as the model reads it. */
const LONG_SIDE = 1568;
const SHEET_PAGES = 12;
const WHOLE: Box = { left: 0, top: 0, width: 1, height: 1 };

/** The text layer's rows inside a box, top to bottom. */
export function rowsIn(items: TextItem[], box: Box = WHOLE): string[] {
  const inside = items
    .filter((i) => {
      const x = i.left + i.width / 2;
      const y = i.top + i.height / 2;
      return (
        x >= box.left && x <= box.left + box.width && y >= box.top && y <= box.top + box.height
      );
    })
    .sort((a, b) => a.top - b.top || a.left - b.left);
  const rows: TextItem[][] = [];
  for (const item of inside) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0]!.top - item.top) < 0.006) row.push(item);
    else rows.push([item]);
  }
  return rows.map((row) =>
    row
      .sort((a, b) => a.left - b.left)
      .map((i) => i.text)
      .join(' '),
  );
}

async function piece(source: PageSource, page: number, box: Box): Promise<Picture> {
  // Drawn large enough that the piece itself reaches the long side.
  const probe = await sharp(await source.render(page, 400)).metadata();
  const [w, h] = [probe.width!, probe.height!];
  const wanted = LONG_SIDE / Math.max(box.width * w, box.height * h);
  const full = await source.render(page, Math.round(Math.min(6000, w * wanted)));
  const size = await sharp(full).metadata();
  const area = {
    left: Math.floor(box.left * size.width!),
    top: Math.floor(box.top * size.height!),
    width: 0,
    height: 0,
  };
  area.width = Math.max(1, Math.min(size.width! - area.left, Math.ceil(box.width * size.width!)));
  area.height = Math.max(
    1,
    Math.min(size.height! - area.top, Math.ceil(box.height * size.height!)),
  );
  const bytes = await sharp(full)
    .extract(area)
    .resize(LONG_SIDE, LONG_SIDE, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();
  return { caption: `Page ${page}, the piece asked for:`, bytes };
}

async function contactSheet(source: PageSource, pages: number[]): Promise<Picture> {
  const columns = Math.min(4, pages.length);
  const [cell, label] = [392, 36];
  const parts = [];
  for (const [i, page] of pages.entries()) {
    const tile = await sharp(await source.render(page, cell))
      .resize(cell - 8, cell - 8 - label, { fit: 'contain', background: '#ffffff' })
      .toBuffer();
    const left = (i % columns) * cell + 4;
    const top = Math.floor(i / columns) * cell + 4;
    const name = `<svg width="${cell - 8}" height="${label}"><rect width="100%" height="100%" fill="#222"/><text x="10" y="26" font-family="Arial" font-size="24" fill="#fff">page ${page}</text></svg>`;
    parts.push({ input: Buffer.from(name), left, top }, { input: tile, left, top: top + label });
  }
  const bytes = await sharp({
    create: {
      width: columns * cell,
      height: Math.ceil(pages.length / columns) * cell,
      channels: 3,
      background: '#cccccc',
    },
  })
    .composite(parts)
    .jpeg({ quality: 80 })
    .toBuffer();
  return { caption: `Pages ${pages.join(', ')}:`, bytes };
}

const BOX_SCHEMA = {
  type: 'object',
  description: 'Shares of the page from 0 to 1.',
  properties: Object.fromEntries(
    ['left', 'top', 'width', 'height'].map((k) => [k, { type: 'number' }]),
  ),
  required: ['left', 'top', 'width', 'height'],
};

const define = (name: string, description: string, properties: object, required: string[]) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required } },
});

export function pageTools(source: PageSource): Tools {
  const pageArg = (value: unknown): number => {
    const page = Number(value);
    if (!Number.isInteger(page) || page < 1 || page > source.pageCount) {
      throw new Error(`page must be from 1 to ${source.pageCount}`);
    }
    return page;
  };
  const boxArg = (value: unknown): Box => {
    const v = (value ?? {}) as Record<string, unknown>;
    const [left, top] = [Math.max(0, Number(v.left)), Math.max(0, Number(v.top))];
    const width = Math.min(1 - left, Number(v.width));
    const height = Math.min(1 - top, Number(v.height));
    if (![left, top, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
      throw new Error('box must be left, top, width, height as shares of the page');
    }
    return { left, top, width, height };
  };
  return {
    definitions: [
      define(
        'contact_sheet',
        `Small pictures of up to ${SHEET_PAGES} pages, each numbered, to plan what to read. Too small to read sizes from.`,
        { pages: { type: 'array', items: { type: 'integer' } } },
        ['pages'],
      ),
      define(
        'page_text',
        "A page's own text layer as rows (exact and free). Empty means the page is a picture.",
        { page: { type: 'integer' } },
        ['page'],
      ),
      define(
        'text_in_box',
        "The text layer's rows inside one piece of a page, to check a figure read off a picture.",
        { page: { type: 'integer' }, box: BOX_SCHEMA },
        ['page', 'box'],
      ),
      define(
        'view_region',
        'A piece of a page drawn as large as you can read it, with its text rows. Use it to read sizes, names and flat numbers.',
        { page: { type: 'integer' }, box: BOX_SCHEMA },
        ['page', 'box'],
      ),
    ],
    async run(name, given) {
      try {
        const args = JSON.parse(given || '{}') as Record<string, unknown>;
        if (name === 'contact_sheet') {
          const pages = (Array.isArray(args.pages) ? args.pages : []).map(pageArg);
          if (!pages.length || pages.length > SHEET_PAGES) {
            throw new Error(`pages must list 1 to ${SHEET_PAGES} pages`);
          }
          return { text: JSON.stringify({ pages }), pictures: [await contactSheet(source, pages)] };
        }
        const page = pageArg(args.page);
        if (name === 'page_text') {
          return { text: JSON.stringify({ page, rows: rowsIn(await source.text(page)) }) };
        }
        const box = boxArg(args.box);
        const rows = rowsIn(await source.text(page), box);
        if (name === 'text_in_box') return { text: JSON.stringify({ page, rows }) };
        if (name === 'view_region') {
          return {
            text: JSON.stringify({ page, rows }),
            pictures: [await piece(source, page, box)],
          };
        }
        return { text: `There is no tool ${name}.` };
      } catch (cause) {
        // A mistaken call comes back as an error to correct.
        return { text: `Error: ${cause instanceof Error ? cause.message : String(cause)}` };
      }
    },
  };
}
