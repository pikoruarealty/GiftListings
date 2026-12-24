/** What sits beside a tab's name: how many there are, and whether something is still to add. */
import { CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export function TabMarks({
  count,
  missing,
  selected,
}: {
  count?: number;
  missing?: boolean;
  selected?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-[6px]">
      {count != null ? (
        // A round mark of its own, so a number never reads as part of the name.
        <span
          className={cn(
            'inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-[6px] text-[12px] leading-none font-semibold tabular-nums',
            selected ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface',
          )}
        >
          {count}
        </span>
      ) : null}
      {missing ? (
        <>
          <CircleAlert size={18} className="text-caution" aria-hidden="true" />
          <span className="sr-only">something to add</span>
        </>
      ) : null}
    </span>
  );
}
