import { Mail } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { alertChannels } from '@/lib/alerts/config';
import { cn } from '@/lib/utils';

const PARTS = [
  { href: '/news', label: 'News' },
  { href: '/news/rules', label: 'Rules' },
  { href: '/events', label: 'Events' },
  { href: '/articles', label: 'Articles' },
] as const;

export type NewsTab = (typeof PARTS)[number]['href'];

/** The parts of the news pages, each with its own address. */
export function NewsTabs({ current }: { current: NewsTab }) {
  const t = useT();
  const tabs = (
    <nav aria-label={t('News and events')} className="flex gap-xl border-b border-outline-variant">
      {PARTS.map((part) => (
        <Link
          key={part.href}
          href={part.href}
          aria-current={current === part.href ? 'page' : undefined}
          className={cn(
            '-mb-px inline-flex min-h-[48px] items-center border-b-[3px] text-title-lg',
            current === part.href
              ? 'border-primary text-on-surface'
              : 'border-transparent text-on-surface-variant hover:text-on-surface',
          )}
        >
          {t(part.label)}
        </Link>
      ))}
    </nav>
  );
  // Offered only where email can be sent.
  if (!alertChannels().email) return tabs;
  return (
    <div className="flex flex-col gap-xs">
      {tabs}
      <Link
        href="/newsletter"
        className="inline-flex min-h-[44px] items-center gap-sm self-start text-label-lg text-primary hover:underline"
      >
        <Mail className="size-4" aria-hidden="true" />
        {t('Get this by email')}
      </Link>
    </div>
  );
}
