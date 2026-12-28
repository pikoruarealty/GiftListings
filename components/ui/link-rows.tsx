import { Link } from '@/i18n/navigation';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A list of places to go: rows split by rules, not one card each. */
export function LinkRows({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return (
    <ul
      className={cn(
        'mx-5 divide-y divide-outline-variant border-y border-outline-variant lg:mx-0',
        className,
      )}
      {...props}
    />
  );
}

/** One group of an index page: its name on the left, its links in two columns beside it. */
export function LinkSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mt-10 grid gap-md lg:mt-14 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12"
    >
      <h2 id={id} className="text-headline-md text-on-surface lg:pt-md">
        {title}
      </h2>
      <ul className="*:border-t *:border-outline-variant lg:grid lg:grid-cols-2 lg:gap-x-12">
        {children}
      </ul>
    </section>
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
  /** A lucide icon or a monogram, beside the title. */
  icon?: React.ReactNode;
  title: string;
  detail?: string;
  /** A count, beside the title. */
  aside?: React.ReactNode;
}) {
  const body = (
    <>
      {icon ? (
        <span className="inline-flex size-6 shrink-0 items-center justify-center text-title-sm text-on-surface-variant">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-sm">
          <span className="text-title-lg text-on-surface group-hover:text-primary">{title}</span>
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
    'group flex min-h-[60px] items-center gap-lg py-md focus-visible:outline-offset-[-2px]';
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
