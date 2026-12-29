import { cn } from '@/lib/utils';

/**
 * One question of a calculator or of the requirements page. On phones its name sits above the box, which gets the full width;
 * from tablets up the name is on the left. The control keeps its own (hidden) name for screen
 * readers, so this one is for the eye. A switch is small enough to stay beside its name.
 */
export function FieldRow({
  label,
  hint,
  note,
  inline = false,
  children,
}: {
  label: string;
  hint?: string;
  /** Under the box, e.g. the figure read back in Lac and Cr. The hint goes below it. */
  note?: string;
  /** Stay side by side on phones too. */
  inline?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'grid items-start gap-x-md gap-y-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]',
        inline && 'grid-cols-[minmax(0,1fr)_auto]',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex min-w-0 items-center text-label-lg text-on-surface sm:min-h-[48px]',
          inline && 'min-h-[48px]',
        )}
      >
        {label}
      </span>
      <div className="min-w-0">
        <div className="flex min-h-[48px] flex-col justify-center">{children}</div>
        {note ? <p className="mt-xs text-label-md text-on-surface tabular-nums">{note}</p> : null}
        {hint ? <p className="mt-xs text-label-md text-on-surface-variant">{hint}</p> : null}
      </div>
    </div>
  );
}
