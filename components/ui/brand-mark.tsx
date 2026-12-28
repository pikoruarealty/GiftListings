import { cn } from '@/lib/utils';

/** The site's mark: four blocks of the city, one of them a marigold pin. Also in app/icon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 34" aria-hidden="true" className={cn('size-8 shrink-0', className)}>
      <rect width="34" height="34" rx="8" className="fill-indigo" />
      <path fill="#fff" d="M7 7h9v9H7zM18 7h9v9h-9zM7 18h9v9H7z" />
      <circle cx="22.5" cy="22.5" r="4.8" className="fill-marigold" />
    </svg>
  );
}
