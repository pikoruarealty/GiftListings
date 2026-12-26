import { ShieldCheck } from 'lucide-react';
import { HoverNote } from '@/components/ui/hover-note';
import { formatDate } from '@/lib/format';
import { COVER_LABEL, SOURCE_LABEL } from '@/lib/rules/sources';
import type { ProjectDetail } from '@/data/types';

const list = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? '');

/** Where this project's details came from, built only from what was recorded. */
export function SourceMark({ project }: { project: ProjectDetail }) {
  const { sources } = project;
  if (!sources.length) return null;
  const priced = project.priceMinInr != null || Object.keys(project.monthly).length > 0;

  return (
    <HoverNote
      label="Where these details come from"
      trigger={
        <>
          <ShieldCheck className="size-4" aria-hidden="true" />
          Sources
        </>
      }
    >
      <p className="text-title-sm text-on-surface">Where these details come from</p>
      <ul className="mt-sm flex flex-col gap-sm">
        {sources.map((s) => (
          <li key={s.kind} className="text-body-sm text-on-surface">
            <span className="font-bold">{SOURCE_LABEL[s.kind]}</span>
            <span className="block text-on-surface-variant">
              For the {list(s.covers.map((c) => COVER_LABEL[c]))}, as of {formatDate(s.asOf)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-sm border-t border-outline-variant pt-sm text-label-md text-on-surface-variant">
        {priced ? '' : 'No price has been published yet: ask us. '}
        Details can change. Confirm them before you pay anything.
      </p>
    </HoverNote>
  );
}
