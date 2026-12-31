import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { cn } from '@/lib/utils';
import type { NewsTab } from './news-tabs';

const STEP = 'inline-flex min-h-[44px] items-center gap-xs text-label-lg';

/** Back and on through a long list, as links so a page has its own address. */
export function Pager({ path, at, pages }: { path: NewsTab; at: number; pages: number }) {
  const t = useT();
  if (pages < 2) return null;
  const href = (page: number) => (page === 1 ? path : `${path}?page=${page}`);
  const step = (to: number, label: string, icon: React.ReactNode, after = false) => {
    const body = (
      <>
        {after ? null : icon}
        {t(label)}
        {after ? icon : null}
      </>
    );
    return to >= 1 && to <= pages ? (
      <Link href={href(to)} className={cn(STEP, 'text-primary hover:underline')}>
        {body}
      </Link>
    ) : (
      <span aria-hidden="true" className={cn(STEP, 'opacity-30')}>
        {body}
      </span>
    );
  };
  return (
    <nav aria-label={t('Pages')} className="flex items-center justify-between gap-lg">
      {step(at - 1, 'Newer', <ChevronLeft className="size-4" aria-hidden="true" />)}
      <p className="text-body-md text-on-surface-variant">
        {t('Page {page} of {pages}', { page: at, pages })}
      </p>
      {step(at + 1, 'Older', <ChevronRight className="size-4" aria-hidden="true" />, true)}
    </nav>
  );
}
