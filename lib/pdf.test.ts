import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { dropPages, pageCount, renderPage } from './pdf';

async function sample(pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 200]);
  return doc.save();
}

describe('brochure pages', () => {
  it('makes a copy without the ticked pages', async () => {
    const bytes = await sample(4);
    expect(await pageCount(await dropPages(bytes, [2, 4, 4, 99]))).toBe(2);
    await expect(dropPages(bytes, [])).rejects.toThrow('Tick');
    await expect(dropPages(bytes, [1, 2, 3, 4])).rejects.toThrow('no pages');
  });

  it('draws a page at the width asked for', async () => {
    const png = await renderPage(await sample(1), 1, 150);
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(150);
    await expect(renderPage(await sample(1), 2, 150)).rejects.toThrow('no page 2');
  }, 20_000);
});
