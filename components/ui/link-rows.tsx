import { Link } from '@/i18n/navigation';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A list of places to go: rows split by rules, not one card each. */
export function LinkRows({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return (
    <ul
      className={cn(
        'divide-y divide-outline-variant border-y border-outline-variant bg-surface-container-lowest lg:rounded-lg lg:border',
        className,
      )}
      {...props}
    />
  );
}

export function LinkRow({
  href,
  icon,
  title,
  detail,
  aside,
}: {
  href: string;
  /** A lucide icon or a monogram, shown in a round tint. */
  icon?: React.ReactNode;
  title: string;
  detail?: string;
  /** A count, beside the title. */
  aside?: React.ReactNode;
}) {
  const body = (
    <>
      {icon ? (
        <span className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full bg-primary-tint text-title-sm text-primary">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-sm">
          <span className="text-title-sm text-on-surface">{title}</span>
          {aside ? <span className="text-label-md text-on-surface-variant">{aside}</span> : null}
        </span>
        {detail ? (
          <span className="block text-body-sm text-on-surface-variant">{detail}</span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
    </>
  );
  const className =
    'flex min-h-[60px] items-center gap-md px-lg py-sm hover:bg-surface-container-low focus-visible:outline-offset-[-2px]';
  // Phone and WhatsApp addresses are not pages of this site.
  return (
    <li>
      {href.startsWith('/') ? (
        <Link href={href} className={className}>
          {body}
        </Link>
      ) : (
        <a
          href={href}
          className={className}
          {...(href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {body}
        </a>
      )}
    </li>
  );
}
