/**
 * Gated files as pictures, one a page, so the file itself never reaches a browser. Each page is
 * drawn once and kept under .cache/ (not in git, safe to delete). Server only.
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { PRIVATE_DIR } from './files';
import { renderPage } from './pdf';

const CACHE = join(process.cwd(), '.cache', 'pages');
const WIDTH = 1400;
/** Drawing a page is heavy: a few at a time, however many are asked for. */
const AT_ONCE = 2;

export interface PageSize {
  width: number;
  height: number;
}

const isPdf = (name: string) => extname(name).toLowerCase() === '.pdf';

/** The size of every page, so the screen can hold its place. Null when the file is missing. */
export async function pageSizes(name: string): Promise<PageSize[] | null> {
  const bytes = await readFile(join(PRIVATE_DIR, name)).catch(() => null);
  if (!bytes) return null;
  if (!isPdf(name)) {
    const { width = WIDTH, height = WIDTH } = await sharp(bytes).metadata();
    return [{ width, height }];
  }
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPages().map((page) => {
    const { width, height } = page.getCropBox();
    const turned = page.getRotation().angle % 180 !== 0;
    return {
      width: Math.round(turned ? height : width),
      height: Math.round(turned ? width : height),
    };
  });
}

let running = 0;
const waiting: (() => void)[] = [];

async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  while (running >= AT_ONCE) await new Promise<void>((go) => waiting.push(go));
  running++;
  try {
    return await work();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

const drawing = new Map<string, Promise<Buffer>>();

/** One page as a WebP picture, or null when there is no such file or page. */
export async function pageImage(name: string, page: number): Promise<Buffer | null> {
  const source = join(PRIVATE_DIR, name);
  const info = await stat(source).catch(() => null);
  if (!info) return null;
  // A replaced file has a new time, so its old pictures are not shown.
  const kept = join(CACHE, name, `${Math.round(info.mtimeMs)}-${page}.webp`);
  const held = await readFile(kept).catch(() => null);
  if (held) return held;

  let job = drawing.get(kept);
  if (!job) {
    job = inTurn(async () => {
      const bytes = await readFile(source);
      if (!isPdf(name) && page !== 1) throw new Error('No such page.');
      const picture = isPdf(name) ? await renderPage(bytes, page, WIDTH) : bytes;
      const webp = await sharp(picture).webp({ quality: 80 }).toBuffer();
      // Keeping it only saves drawing it again: a folder that cannot be written is not a failure.
      await mkdir(dirname(kept), { recursive: true })
        .then(() => writeFile(kept, webp))
        .catch((cause: Error) => console.error('page picture not kept', cause.message));
      return webp;
    }).finally(() => drawing.delete(kept));
    drawing.set(kept, job);
  }
  return job.catch(() => null);
}
