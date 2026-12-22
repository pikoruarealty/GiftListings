import { cn } from '@/lib/utils';

const tones = {
  plain: 'bg-surface lg:bg-surface-container-lowest',
  white: 'bg-surface-container-lowest',
  tint: 'bg-primary-tint',
  warm: 'bg-warm-band',
} as const;

/** One section of the project page: an edge-to-edge band on phones, a card on desktop. */
export function ProjectSection({
  id,
  title,
  aside,
  tone = 'white',
  className,
  children,
}: {
  id: string;
  title: string;
  /** A count shown beside the heading, such as "180 units". */
  aside?: React.ReactNode;
  tone?: keyof typeof tones;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        // Offsets the sticky header and section bar when jumped to.
        'flex scroll-mt-[46px] flex-col gap-md border-b border-outline-variant px-lg py-xl lg:scroll-mt-[134px] lg:rounded-lg lg:border lg:p-xl xl:scroll-mt-[82px]',
        tones[tone],
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-sm">
        <h2 id={`${id}-title`} className="text-headline-md text-on-surface">
          {title}
        </h2>
        {aside ? (
          <p className="rounded-full border border-outline-variant bg-surface-container-lowest px-sm py-[2px] text-label-md text-on-surface-variant">
            {aside}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
