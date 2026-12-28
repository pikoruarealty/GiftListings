/** The guide's plain text as blocks: "## " headings, "- " and "1. " lists, else paragraphs. */
export type Block =
  { kind: 'heading' | 'paragraph'; text: string } | { kind: 'list' | 'steps'; items: string[] };

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  let open: Extract<Block, { items: string[] }> | null = null;
  const add = (kind: 'list' | 'steps', item: string) => {
    if (open?.kind !== kind) blocks.push((open = { kind, items: [] }));
    open.items.push(item);
  };
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    const step = /^\d+\.\s+(.*)$/.exec(line);
    if (line.startsWith('- ')) add('list', line.slice(2));
    else if (step) add('steps', step[1]!);
    else {
      open = null;
      if (line.startsWith('## ')) blocks.push({ kind: 'heading', text: line.slice(3) });
      else if (line) blocks.push({ kind: 'paragraph', text: line });
    }
  }
  return blocks;
}
