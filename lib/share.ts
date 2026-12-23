import type { ProjectSummary } from '@/data/types';
import { formatInrRange } from '@/lib/format';

/** The message a visitor sends to share their saved projects. Sale prices only. */
export function shortlistMessage(projects: ProjectSummary[], origin: string): string {
  const lines = projects.map((p) => {
    const price = formatInrRange(p.priceMinInr, p.priceMaxInr);
    return `${p.name}, ${p.block.name}\n${price}\n${origin}/projects/${p.slug}`;
  });
  return ['My GIFT City shortlist:', ...lines].join('\n\n');
}

/** wa.me without a number: the visitor picks who to send it to. */
export function whatsappShareHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
