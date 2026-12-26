import { Link } from '@/i18n/navigation';
import { User } from 'lucide-react';
import { useT } from '@/i18n/t';

/** Sticky mobile title bar for tab screens (Search, Blocks, Saved, Menu). Hidden from `lg`. */
export function TabHeader({ title }: { title: string }) {
  const t = useT();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-lg lg:hidden">
      <p aria-hidden="true" className="text-headline-md text-on-surface">
        {title}
      </p>
      <Link
        href="/my-space"
        aria-label={t('My space')}
        className="inline-flex size-[44px] items-center justify-center rounded-full bg-surface-container-low text-on-surface"
      >
        <User className="size-5" aria-hidden="true" />
      </Link>
    </header>
  );
}
