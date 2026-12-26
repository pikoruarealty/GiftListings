import { Link } from '@/i18n/navigation';
import { ChevronRight } from 'lucide-react';
import { breadcrumbJsonLd, type Crumb } from '@/lib/seo/jsonld';
import { JsonLd } from './json-ld';
import { useT } from '@/i18n/t';

/** Visible trail plus matching BreadcrumbList markup, from one list. Desktop only: mobile has a back header. */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const t = useT();
  return (
    <>
      <nav aria-label={t('Breadcrumb')} className="hidden lg:block">
        <ol className="flex flex-wrap items-center gap-xs text-label-md text-on-surface-variant">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={`${c.name}-${i}`} className="flex items-center gap-xs">
                {c.path && !last ? (
                  <Link href={c.path} className="hover:text-primary hover:underline">
                    {c.name}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? 'page' : undefined}
                    className={last ? 'text-on-surface' : undefined}
                  >
                    {c.name}
                  </span>
                )}
                {!last ? <ChevronRight className="size-3.5" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
