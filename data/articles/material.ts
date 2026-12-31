/**
 * What a draft is written from: an official document's own words, or our published projects'
 * GujRERA counts. Never a newspaper's article: rewriting those is what a content farm does.
 */
import { formatDate } from '@/lib/format';
import { plainText } from '@/lib/news/text';
import { fetchPublicBytes } from '@/lib/security/safe-fetch';
import { pdfText } from '@/lib/pdf';
import { createInventoryRepository } from '../catalog/inventory-repository';
import { createProjectRepository } from '../catalog/project-repository';
import { inventoryProjectIds, loadInventory, loadRates } from '../db/inventory';
import { loadDbCatalog } from '../db/load';
import type { ArticleSource } from '../types';

/** Less than this is a heading and a footer, not something to write from. */
const LEAST_CHARS = 900;
const MOST_CHARS = 24_000;

export interface Document {
  text: string;
  /** The page's own title, for naming it as a source. */
  title: string;
}

/** The text of an official page, or of the document it files (IFSCA attaches a PDF). */
export async function readDocument(url: string): Promise<Document | null> {
  const bytes = await fetchPublicBytes(url, { maxBytes: 10_000_000, timeoutMs: 60_000 });
  const asPdf = (data: Buffer) => data.subarray(0, 5).toString('latin1') === '%PDF-';
  if (asPdf(bytes)) return enough(await pdfText(bytes), '');
  const html = bytes.toString('utf8');
  const title = plainText(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '');
  const filed = /href="([^"]*\/CommonDirect\/GetFileView\?[^"]+?\.pdf)"/i.exec(html)?.[1];
  if (filed) {
    // The "view" address answers with a viewer page; "download" answers with the PDF itself.
    const address = new URL(
      filed.replace(/&amp;/g, '&').replace('/GetFileView?', '/DownloadFile?'),
      url,
    ).toString();
    const file = await fetchPublicBytes(address, { maxBytes: 10_000_000, timeoutMs: 60_000 });
    return asPdf(file) ? enough(await pdfText(file), title) : null;
  }
  return enough(plainText(html), title);
}

const enough = (text: string, title: string): Document | null =>
  text.length >= LEAST_CHARS ? { text: text.slice(0, MOST_CHARS), title } : null;

export interface FiguresMaterial {
  /** The newest filing among them. */
  filedOn: string;
  material: string;
  sources: ArticleSource[];
}

/** Booking counts of published projects with a current return; null when fewer than two have one. */
export async function figuresMaterial(): Promise<FiguresMaterial | null> {
  const projects = createProjectRepository(loadDbCatalog, () => false);
  const inventory = createInventoryRepository(
    { load: loadInventory, rates: loadRates, projectIds: inventoryProjectIds },
    projects,
    () => false,
  );
  const lists = await Promise.all(
    (['residential', 'commercial'] as const).map((mode) =>
      projects.list({ mode, pageSize: 500 }),
    ),
  );
  const all = new Map(lists.flatMap((l) => l.items).map((p) => [p.id, p]));
  const counted = [];
  for (const project of all.values()) {
    const counts = await inventory.getCounts(project.id);
    if (counts && !counts.old) counted.push({ project, counts });
  }
  if (counted.length < 2) return null;
  counted.sort((a, b) => a.project.name.localeCompare(b.project.name));
  const filedOn = counted
    .map((c) => c.counts.filedOn)
    .sort()
    .at(-1)!;
  const rows = counted.map(
    ({ project, counts }) =>
      `- ${project.name}, by ${project.developer.name}: ${counts.total} units filed, ${counts.booked} booked, ${counts.total - counts.booked} not booked. Return filed ${formatDate(counts.filedOn)}.`,
  );
  return {
    filedOn,
    material: [
      'Booking status of projects in GIFT City, as their developers filed it with GujRERA, the Gujarat real estate regulator, in their quarterly returns.',
      '"Booked" and "not booked" are the words of the filing. "Not booked" does not mean for sale or available.',
      `These are the ${counted.length} projects listed on this site that have a return from the last year. Other projects in GIFT City are not counted.`,
      ...rows,
    ].join('\n'),
    sources: [
      {
        title: 'Quarterly project returns',
        publisher: 'GujRERA',
        url: 'https://gujrera.gujarat.gov.in/',
      },
    ],
  };
}
