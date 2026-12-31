/**
 * Brochure pages: count them, draw one as a picture, or make a copy without some. Server only.
 * Rendering follows PropCompare: pdf.js draws onto a Node canvas.
 */
import { join, sep } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { InputError } from './admin-input';

/** Where pdf.js finds the fonts, character maps and picture decoders a page may need. */
function documentOptions() {
  const root = join(process.cwd(), 'node_modules', 'pdfjs-dist');
  const folder = (name: string) => `${join(root, name).split(sep).join('/')}/`;
  return {
    standardFontDataUrl: folder('standard_fonts'),
    cMapUrl: folder('cmaps'),
    cMapPacked: true,
    wasmUrl: folder('wasm'),
    iccUrl: folder('iccs'),
    useWorkerFetch: false,
  };
}

export async function pageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true }).catch(() => {
    throw new InputError('That PDF could not be read.');
  });
  return doc.getPageCount();
}

export interface TextItem {
  text: string;
  /** Shares of the page, from the top left. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The words a page's own text layer holds, each where it is printed; none for a picture page. */
export async function pageTextItems(bytes: Uint8Array, page: number): Promise<TextItem[]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), ...documentOptions() });
  try {
    const sheet = await (await task.promise).getPage(page);
    const view = sheet.getViewport({ scale: 1 });
    const content = await sheet.getTextContent();
    return content.items.flatMap((item) => {
      if (!('str' in item) || !item.str.trim()) return [];
      const [x, y] = view.convertToViewportPoint(item.transform[4]!, item.transform[5]!);
      return [
        {
          text: item.str.trim(),
          left: x! / view.width,
          top: (y! - item.height) / view.height,
          width: item.width / view.width,
          height: item.height / view.height,
        },
      ];
    });
  } finally {
    await task.destroy();
  }
}

export async function renderPage(bytes: Uint8Array, page: number, width: number): Promise<Buffer> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // pdf.js takes over the array it is given, so it gets a copy.
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), ...documentOptions() });
  try {
    const document = await task.promise;
    if (!Number.isInteger(page) || page < 1 || page > document.numPages) {
      throw new InputError(`The brochure has no page ${page}.`);
    }
    const sheet = await document.getPage(page);
    const factory = document.canvasFactory as unknown as {
      create(
        w: number,
        h: number,
      ): { canvas: { toBuffer(t: 'image/png'): Buffer }; context: never };
      destroy(drawing: unknown): void;
    };
    const viewport = sheet.getViewport({ scale: width / sheet.getViewport({ scale: 1 }).width });
    const drawing = factory.create(Math.round(viewport.width), Math.round(viewport.height));
    try {
      await sheet.render({
        canvasContext: drawing.context,
        canvas: drawing.canvas as never,
        viewport,
      }).promise;
      return drawing.canvas.toBuffer('image/png');
    } finally {
      sheet.cleanup();
      factory.destroy(drawing);
    }
  } finally {
    await task.destroy();
  }
}

/** A copy without these pages (1-based), with the document's own details cleared. */
export async function dropPages(bytes: Uint8Array, pages: number[]): Promise<Buffer> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const count = doc.getPageCount();
  const drop = [...new Set(pages)].filter((p) => p >= 1 && p <= count).sort((a, b) => b - a);
  if (!drop.length) throw new InputError('Tick the pages to remove.');
  if (drop.length === count) throw new InputError('That would leave no pages.');
  drop.forEach((p) => doc.removePage(p - 1));
  doc.setTitle('');
  doc.setAuthor('');
  return Buffer.from(await doc.save());
}

/** The words of a document's first pages, in reading order. */
export async function pdfText(bytes: Uint8Array, maxPages = 10): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), ...documentOptions() });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(document.numPages, maxPages); n += 1) {
      const content = await (await document.getPage(n)).getTextContent();
      pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
    }
    return pages.join('\n').replace(/[ \t]+/g, ' ').trim();
  } finally {
    await task.destroy();
  }
}
