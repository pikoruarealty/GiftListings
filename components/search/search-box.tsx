'use client';

import { ArrowRight, Search } from 'lucide-react';
import { useT } from '@/i18n/t';
import { cn } from '@/lib/utils';

/** The one text search box: a name, or a sentence about what is wanted. */
export function SearchBox({
  value,
  onChange,
  onSubmit,
  inputRef,
  busy = false,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  busy?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className={cn(
        'flex items-center gap-sm rounded-lg border border-outline-variant bg-surface-container-lowest pl-md focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
      <label htmlFor="search-input" className="sr-only">
        {t('Search projects, developers and blocks')}
      </label>
      <input
        id="search-input"
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('Try “3 BHK near metro under 1.5 Cr”')}
        enterKeyHint="search"
        autoComplete="off"
        className="min-h-[48px] min-w-0 flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        aria-label={t('Search')}
        className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-md text-primary hover:bg-primary-tint focus-visible:outline-offset-[-2px] disabled:opacity-50"
      >
        <ArrowRight className="size-5" aria-hidden="true" />
      </button>
    </form>
  );
}
