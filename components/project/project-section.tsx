import { cn } from '@/lib/utils';

/** One section of the project page: a heading and its content, split from the next by a rule. */
export function ProjectSection({
  id,
  title,
  aside,
  className,
  children,
}: {
  id: string;
  title: string;
  /** A count, or a control, across from the heading. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        // Offsets the sticky header and section bar when jumped to.
        'flex scroll-mt-[56px] flex-col gap-lg border-t border-outline-variant py-9 first-of-type:border-t-0 lg:scroll-mt-[60px] lg:gap-xl lg:py-12',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-md">
        <h2 id={`${id}-title`} className="text-headline-md text-on-surface">
          {title}
        </h2>
        {aside ? <div className="text-body-md text-on-surface-variant">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}
