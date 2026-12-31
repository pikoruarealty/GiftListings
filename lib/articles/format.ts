/**
 * An article's words: paragraphs, "## " headings and "- " lists, with a blank line between. No
 * links or markup: sources are listed apart.
 */
export type Block =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] };

export function blocksOf(body: string): Block[] {
  return body
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n|\n(?=## )|(?<=^## .*)\n/m)
    .flatMap((part): Block[] => {
      const lines = part
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      if (!lines.length) return [];
      if (lines[0]!.startsWith('## ')) return [{ type: 'heading', text: lines[0]!.slice(3) }];
      if (lines.every((line) => line.startsWith('- '))) {
        return [{ type: 'list', items: lines.map((line) => line.slice(2)) }];
      }
      return [{ type: 'paragraph', text: lines.join(' ') }];
    });
}

export const wordCount = (text: string): number => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

export const slugOf = (title: string): string =>
  title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '') || 'article';
