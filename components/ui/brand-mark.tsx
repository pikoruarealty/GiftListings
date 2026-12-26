import { cn } from '@/lib/utils';

/** The site's mark, drawn like a stamp: two rings and the city's towers. Also in app/icon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn('size-8 shrink-0', className)}>
      <circle cx="24" cy="24" r="23" className="fill-primary" />
      <circle cx="24" cy="24" r="19.5" fill="none" stroke="#fff" strokeWidth="1.25" />
      {/* Two towers and a lower block on one ground line. */}
      <path
        d="M13 33V22h6v11M20.5 33V13l7 3.5V33M29 33V20h6v13M11 33h26"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
