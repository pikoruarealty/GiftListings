import { parseBody } from '@/lib/config/guide';

/** "**Term**: meaning" shows the term in bold. */
function Item({ text }: { text: string }) {
  const term = /^\*\*(.+?)\*\*(.*)$/.exec(text);
  return term ? (
    <li>
      <strong className="font-semibold">{term[1]}</strong>
      {term[2]}
    </li>
  ) : (
    <li>{text}</li>
  );
}

/** A guide topic's text: headings, paragraphs and lists. */
export function GuideBody({ body }: { body: string }) {
  return parseBody(body).map((block, i) => {
    switch (block.kind) {
      case 'heading':
        return (
          <h2 key={i} className="mt-10 text-headline-md text-on-surface">
            {block.text}
          </h2>
        );
      case 'paragraph':
        return (
          <p key={i} className="mt-lg text-body-md text-on-surface">
            {block.text}
          </p>
        );
      default: {
        const List = block.kind === 'steps' ? 'ol' : 'ul';
        return (
          <List
            key={i}
            className={`mt-lg flex flex-col gap-md pl-6 text-body-md text-on-surface ${block.kind === 'steps' ? 'list-decimal' : 'list-disc'}`}
          >
            {block.items.map((item) => (
              <Item key={item} text={item} />
            ))}
          </List>
        );
      }
    }
  });
}
