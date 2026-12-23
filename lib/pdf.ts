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
