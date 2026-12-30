'use client';

/**
 * The assistant on every public screen: a round button at the bottom right that opens a small chat
 * over the page. The page stays usable, and the conversation is kept on this device for a day.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { MessageCircleQuestion, SquarePen, X } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { usePathname } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { chatSnapshot, newChat, NO_CHAT, subscribeChat } from '@/lib/chat-history';
import type { Language } from '@/lib/config/consent';
import { parseChoice, rawChoice } from '@/lib/privacy-choice';
import { cn } from '@/lib/utils';

// The chat loads the first time it is opened.
const AskChat = dynamic(() => import('@/components/guide/ask-chat').then((m) => m.AskChat), {
  ssr: false,
});

/** The chat's own page, and screens that are one picture or document from edge to edge. */
const HIDDEN = /^\/guide\/ask$|^\/projects\/[^/]+\/(gallery|view)(\/|$)/;
/** The screens with the bottom tab bar (app/(tabs)). */
const TAB_SCREENS = ['/', '/search', '/blocks', '/saved', '/menu'];

/** Seconds of browsing before the button is introduced, and days before it is again. */
const TELL_AFTER = 8;
const AGAIN_AFTER_DAYS = 30;

const toldLately = (at: string | null) =>
  !!at && Date.now() - Date.parse(at) < AGAIN_AFTER_DAYS * 86_400_000;

/** Something else is asking for attention, or the visitor is typing. */
const busy = () =>
  !!document.querySelector('dialog[open], [aria-modal="true"], [data-finder-offer]') ||
  !!document.activeElement?.matches('input, select, textarea');

/** Where the button sits, clear of whatever else holds the bottom of this screen. */
function lift(path: string): string {
  // The map's credit runs along its foot and must stay readable.
  if (path === '/blocks') {
    return 'bottom-[calc(var(--tab-bar-height)+env(safe-area-inset-bottom)+28px)] lg:bottom-10';
  }
  if (TAB_SCREENS.includes(path)) {
    return 'bottom-[calc(var(--tab-bar-height)+env(safe-area-inset-bottom)+12px)] lg:bottom-lg';
  }
  // The unit viewer's bar stays at the foot on every width, taller on phones once a unit is picked.
  if (/^\/projects\/[^/]+\/units$/.test(path)) {
    return 'bottom-[calc(150px+env(safe-area-inset-bottom))] lg:bottom-[112px]';
  }
  // A project's action bar, and a calculator's answer bar, on phones.
  if (/^\/(projects|calculators)\/[^/]+$/.test(path)) {
    return 'bottom-[calc(81px+env(safe-area-inset-bottom))] lg:bottom-lg';
  }
  // The question buttons pinned to the foot of the requirements page on phones.
  if (path === '/requirements') {
    return 'bottom-[calc(148px+env(safe-area-inset-bottom))] lg:bottom-lg';
  }
  return 'bottom-[calc(16px+env(safe-area-inset-bottom))] lg:bottom-lg';
}

export function ChatLauncher({
  language,
  terms,
}: {
  language: Language;
  terms: Record<string, string>;
}) {
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // Stays mounted once opened, so closing it does not lose a question on its way.
  const [used, setUsed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);
  const { assistantToldAt, store } = useDevice();
  const [telling, setTelling] = useState(false);
  const seconds = useRef(0);
  const hidden = HIDDEN.test(path);
  const kept = useSyncExternalStore(subscribeChat, chatSnapshot, () => NO_CHAT).turns.length;

  useEffect(() => {
    if (used || telling || hidden) return;
    const timer = window.setInterval(() => {
      // No choice about cookies yet means the banner is up, over this corner.
      if (document.visibilityState !== 'visible' || !parseChoice(rawChoice())) return;
      seconds.current += 1;
      if (seconds.current < TELL_AFTER || busy() || toldLately(assistantToldAt)) return;
      store.noteAssistantTold();
      setTelling(true);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [used, telling, hidden, assistantToldAt, store]);

  const start = () => {
    setTelling(false);
    setUsed(true);
    setOpen(true);
  };

  useEffect(() => {
    // Into the panel on opening, not the box: on a phone that would raise the keyboard at once.
    if (open) panel.current?.focus();
    else if (wasOpen.current) button.current?.focus();
    wasOpen.current = open;
  }, [open]);

  if (hidden) return null;

  return (
    <>
      {open ? null : (
        <div
          className={cn(
            'pointer-events-none fixed right-md z-[35] flex flex-col items-end gap-sm *:pointer-events-auto lg:right-lg',
            lift(path),
          )}
        >
          {telling ? (
            <aside
              data-assistant-teaser
              aria-label={t('Ask about GIFT City')}
              className="bubble-in relative w-[min(19rem,calc(100vw-32px))] rounded-lg border border-outline-variant bg-surface-container-lowest p-md shadow-raised"
            >
              <p className="pr-10 text-title-sm text-on-surface">{t('Have a question?')}</p>
              <p className="mt-xs text-body-sm text-on-surface-variant">
                {t('Our AI assistant can answer about GIFT City and its buildings.')}
              </p>
              <Button onClick={start} aria-haspopup="dialog" className="mt-sm">
                <MessageCircleQuestion className="size-4" aria-hidden="true" />
                {t('Ask now')}
              </Button>
              <button
                type="button"
                aria-label={t('Close')}
                onClick={() => setTelling(false)}
                className="absolute top-xs right-xs inline-flex size-[44px] items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </aside>
          ) : null}
          <button
            ref={button}
            type="button"
            data-track="assistant"
            aria-label={t('Ask about GIFT City')}
            aria-haspopup="dialog"
            onClick={start}
            className="inline-flex size-[56px] items-center justify-center rounded-full bg-primary text-on-primary shadow-raised transition-[scale,opacity] duration-300 ease-out hover:scale-105 hover:bg-primary-hover active:scale-95 starting:scale-50 starting:opacity-0"
          >
            <MessageCircleQuestion className="size-6" aria-hidden="true" />
          </button>
        </div>
      )}
      {used ? (
        <section
          ref={panel}
          role="dialog"
          aria-label={t('Ask about GIFT City')}
          tabIndex={-1}
          data-open={open}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          className={cn(
            'fixed inset-x-sm bottom-[calc(8px+env(safe-area-inset-bottom))] z-[45] flex h-[min(44rem,88svh)] flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface shadow-raised outline-none',
            'lg:inset-x-auto lg:right-lg lg:bottom-lg lg:h-[min(46rem,calc(100svh-48px))] lg:w-[480px]',
            // Grows out of the corner its button was in, and goes back into it.
            'origin-bottom-right ease-[cubic-bezier(0.16,1,0.3,1)] starting:translate-y-4 starting:scale-90 starting:opacity-0',
            // Visibility is eased only on closing: opening must be visible at once to take focus.
            open
              ? 'visible transition-[opacity,translate,scale] duration-300'
              : 'invisible translate-y-4 scale-90 opacity-0 transition-[opacity,translate,scale,visibility] duration-200',
          )}
        >
          <div className="on-dark flex items-center gap-md bg-indigo py-md pr-sm pl-lg text-on-primary">
            <span className="flex size-[40px] shrink-0 items-center justify-center rounded-full bg-on-primary/15">
              <MessageCircleQuestion className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-title-sm">{t('Ask about GIFT City')}</h2>
              <p className="mt-[2px] text-label-md text-on-indigo-variant">{t('AI assistant')}</p>
            </div>
            {kept ? (
              <button
                type="button"
                aria-label={t('New chat')}
                title={t('New chat')}
                onClick={newChat}
                className="-mr-md inline-flex size-[44px] shrink-0 items-center justify-center rounded-md hover:bg-white/10"
              >
                <SquarePen className="size-5" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={t('Close')}
              onClick={() => setOpen(false)}
              className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-md hover:bg-white/10"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-lg">
            <AskChat language={language} terms={terms} panel open={open} />
          </div>
        </section>
      ) : null}
    </>
  );
}
