'use client';

/** Accept, Reject and Choose, drawn alike: saying no is as easy as saying yes. */
import { Link, usePathname } from '@/i18n/navigation';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/** The screens with the bottom tab bar (app/(tabs)). */
const TAB_SCREENS = ['/', '/search', '/blocks', '/saved', '/menu'];

/** Sits above a phone's bottom bar, so navigation and Call stay usable before an answer. */
function lift(path: string): string {
  if (TAB_SCREENS.includes(path)) {
    return 'bottom-[calc(var(--tab-bar-height)+env(safe-area-inset-bottom))] lg:bottom-0';
  }
  // A project page's own action bar is 69px tall.
  if (/^\/projects\/[^/]+$/.test(path)) {
    return 'bottom-[calc(69px+env(safe-area-inset-bottom))] lg:bottom-0';
  }
  return 'bottom-0 pb-safe';
}

export function ConsentBanner({
  onAnswer,
  onChoose,
}: {
  onAnswer: (accepted: boolean) => void;
  onChoose: () => void;
}) {
  const t = useT();
  const path = usePathname();
  return (
    <section
      aria-label={t('Cookies and storage')}
      className={cn(
        'fixed inset-x-0 z-50 border-t border-outline-variant bg-surface-container-lowest shadow-raised',
        lift(path),
      )}
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-sm px-5 py-md lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:px-8">
        <p className="text-body-sm text-on-surface">
          {t(
            'This site keeps what you save on your device. May it also note which advert or website brought you here, and what you look at, for how long and what you tap? If you send us a request, we see that record with it.',
          )}{' '}
          <Link href="/legal/cookies" className="text-primary underline">
            {t('Cookie policy')}
          </Link>
        </p>
        <div className="grid shrink-0 grid-cols-3 gap-sm lg:w-[26rem]">
          <Button variant="secondary" className="px-sm" onClick={() => onAnswer(true)}>
            <Check className="size-4" aria-hidden="true" />
            {t('Accept')}
          </Button>
          <Button variant="secondary" className="px-sm" onClick={() => onAnswer(false)}>
            <X className="size-4" aria-hidden="true" />
            {t('Reject')}
          </Button>
          <Button variant="secondary" className="px-sm" onClick={onChoose}>
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            {t('Choose')}
          </Button>
        </div>
      </div>
    </section>
  );
}
