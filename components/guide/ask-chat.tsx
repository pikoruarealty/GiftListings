'use client';

/**
 * Questions and answers, kept on this device for a day (lib/chat-history). Links open in a new tab so they stay. Drawn the
 * same on the chat's own page and, with `panel`, in the floating chat.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Mic, RotateCcw, Square, SquarePen } from 'lucide-react';
import { CallLink, WhatsAppLink } from '@/components/project/contact-links';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { ProjectRow } from '@/components/ui/project-row';
import { askAssistantAction, type AssistantReply } from '@/data/assistant-actions';
import { Link, usePathname } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { TypedText } from './typed-text';
import { useDictation } from './use-dictation';
import { cn } from '@/lib/utils';
import { addTurn, chatSnapshot, newChat, NO_CHAT, subscribeChat } from '@/lib/chat-history';
import type { Language } from '@/lib/config/consent';

type Reply = Extract<AssistantReply, { ok: true }>;
/** A question still waiting for its answer, or one that got none. Not kept on the device. */
interface Pending {
  question: string;
  problem: string | null;
  epoch: number;
}

const STARTERS = [
  'What is the difference between SEZ and DTA?',
  'What does carpet area mean?',
  'Show me 2 BHK homes near the metro',
];

const NEW_TAB = 'text-primary underline';
/** What the assistant says, on the left; the visitor's question answers it from the right. */
const SAID =
  'bubble-in max-w-[92%] self-start rounded-lg rounded-bl-xs bg-surface-container-low px-md py-[12px] text-body-md whitespace-pre-line text-on-surface';

function Answered({
  reply,
  terms,
  typing,
  onStep,
  onDone,
}: {
  reply: Reply;
  terms: Record<string, string>;
  /** Just arrived: written out, with its sources and buildings after the last word. */
  typing: boolean;
  onStep: () => void;
  onDone: () => void;
}) {
  const t = useT();
  const text = reply.offTopic
    ? t('I can only help with GIFT City, its property and this site.')
    : reply.text || t('I can’t answer that here. Our advisor can.');
  return (
    <div className="flex flex-col gap-md">
      <p className={SAID}>
        {typing ? <TypedText text={text} onStep={onStep} onDone={onDone} /> : text}
      </p>
      {typing ? null : <Sources reply={reply} terms={terms} />}
    </div>
  );
}

/** What an answer rests on and leads to. */
function Sources({ reply, terms }: { reply: Reply; terms: Record<string, string> }) {
  const t = useT();
  return (
    <div className="bubble-in flex flex-col gap-md empty:hidden">
      {reply.guide.length ? (
        <p className="text-body-sm text-on-surface-variant">
          {t('From the guide:')}{' '}
          {reply.guide.map((id, i) => (
            <span key={id}>
              {i ? ', ' : ''}
              <Link href={`/guide/${id}`} target="_blank" className={NEW_TAB}>
                {terms[id]}
              </Link>
            </span>
          ))}
        </p>
      ) : null}
      {reply.projects.length ? (
        <ul className="flex flex-col gap-sm">
          {reply.projects.map((project) => (
            <li key={project.id}>
              <ProjectRow project={project} />
            </li>
          ))}
        </ul>
      ) : null}
      {reply.search ? (
        <p>
          <Link
            href={reply.search}
            target="_blank"
            className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary"
          >
            {t('See all matches')}
            <ArrowRight className="size-4" aria-hidden="true" />
            <span className="sr-only"> ({t('opens in a new tab')})</span>
          </Link>
        </p>
      ) : null}
      {!reply.offTopic && (reply.advisor || !reply.text) ? (
        <div className="flex flex-wrap gap-sm">
          <CallLink />
          <WhatsAppLink message="Hello, I have a question about GIFT City." />
        </div>
      ) : null}
    </div>
  );
}

export function AskChat({
  language,
  terms,
  panel = false,
  open = true,
}: {
  language: Language;
  terms: Record<string, string>;
  /** Inside the floating chat, which gives its sides 24px for the input's rule to cross. */
  panel?: boolean;
  /** False while the floating chat is closed: the microphone is let go. */
  open?: boolean;
}) {
  const t = useT();
  const path = usePathname();
  const chat = useSyncExternalStore(subscribeChat, chatSnapshot, () => NO_CHAT);
  const [pending, setPending] = useState<Pending | null>(null);
  const [text, setText] = useState('');
  const last = useRef<HTMLLIElement>(null);
  // The one answer being written out; a stored one shows whole.
  const [fresh, setFresh] = useState<{ epoch: number; index: number } | null>(null);
  // Once the visitor scrolls for themselves, stop following the words.
  const scrolled = useRef(false);
  const follow = () => {
    if (!scrolled.current) last.current?.scrollIntoView({ block: 'start' });
  };
  const stopFollowing = () => {
    scrolled.current = true;
  };

  // A new chat leaves behind whatever the old one was waiting for.
  const waiting = pending?.epoch === chat.epoch ? pending : null;
  const busy = !!waiting && !waiting.problem;
  const turns = [
    ...chat.turns.map((turn) => ({ ...turn, problem: null as string | null })),
    ...(waiting ? [{ ...waiting, reply: null }] : []),
  ];
  // The chat's own page is not a thing to ask about.
  const project = /^\/projects\/[^/]+$/.test(path);
  const starters = project ? ['Tell me about this building', ...STARTERS.slice(0, 2)] : STARTERS;

  const dictation = useDictation(language, (heard) => setText(heard.slice(0, 500)));
  const { cancel } = dictation;
  useEffect(() => {
    if (!open) cancel();
  }, [open, cancel]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    cancel();
    const { epoch } = chat;
    const history = chat.turns.flatMap((turn) =>
      turn.reply.text ? [{ question: turn.question, answer: turn.reply.text }] : [],
    );
    setText('');
    scrolled.current = false;
    setFresh(null);
    setPending({ question: q, problem: null, epoch });
    requestAnimationFrame(() => last.current?.scrollIntoView({ block: 'start' }));
    let result: AssistantReply;
    try {
      result = await askAssistantAction(q, history, language, path + window.location.search);
    } catch {
      result = { ok: false, problem: 'Something went wrong. Please try again, or call us.' };
    }
    if (chatSnapshot().epoch !== epoch) return;
    if (result.ok) {
      addTurn({ question: q, reply: result });
      setFresh({ epoch, index: chatSnapshot().turns.length - 1 });
      setPending(null);
    } else setPending({ question: q, problem: result.problem, epoch });
  };

  return (
    <div className="flex min-h-full flex-col gap-lg pt-lg">
      {!panel && turns.length ? (
        <button
          type="button"
          onClick={newChat}
          className="inline-flex min-h-[44px] items-center gap-sm self-start text-label-lg text-primary"
        >
          <SquarePen className="size-4" aria-hidden="true" />
          {t('New chat')}
        </button>
      ) : null}
      {/* The greeting leads until there is a conversation to read. */}
      {turns.length ? null : (
        <div className="bubble-in">
          <p className="text-headline-md text-on-surface">{t('How can I help?')}</p>
          <p className="mt-sm text-body-md text-on-surface-variant">
            {t('Ask about GIFT City, its buildings or property terms.')}
          </p>
        </div>
      )}

      {turns.length ? (
        <ol className="flex flex-col gap-lg pb-md" aria-live="polite">
          {turns.map((turn, i) => (
            <li
              key={i}
              ref={i === turns.length - 1 ? last : undefined}
              onWheel={stopFollowing}
              onTouchMove={stopFollowing}
              className={cn('flex flex-col gap-md', panel ? 'scroll-mt-md' : 'scroll-mt-[80px]')}
            >
              <p className="bubble-in max-w-[85%] self-end rounded-lg rounded-br-xs bg-primary px-md py-[12px] text-body-md text-on-primary">
                <span className="sr-only">{t('You asked:')} </span>
                {turn.question}
              </p>
              {turn.reply ? (
                <Answered
                  reply={turn.reply}
                  terms={terms}
                  typing={fresh?.epoch === chat.epoch && fresh.index === i}
                  onStep={follow}
                  onDone={() => setFresh(null)}
                />
              ) : null}
              {turn.problem ? (
                <>
                  <p role="alert" className={cn(SAID, 'text-danger')}>
                    {t(turn.problem)}
                  </p>
                  <button
                    type="button"
                    onClick={() => void ask(turn.question)}
                    className="bubble-in inline-flex min-h-[44px] items-center gap-sm self-start rounded-md border border-outline px-md text-label-lg text-primary hover:bg-primary-tint"
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    {t('Try again')}
                  </button>
                </>
              ) : null}
              {!turn.reply && !turn.problem ? (
                <p className={cn(SAID, 'flex h-[48px] items-center gap-[5px]')}>
                  <span className="sr-only">{t('Looking…')}</span>
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      aria-hidden="true"
                      className="typing-dot size-[7px] rounded-full bg-on-surface-variant opacity-40"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-auto">
          <p className="text-label-md text-on-surface-variant">{t('Try asking')}</p>
          <ul className="mt-sm divide-y divide-outline-variant">
            {starters.map((starter, i) => (
              <li
                key={starter}
                className="bubble-in"
                style={{ animationDelay: `${120 + i * 80}ms` }}
              >
                <button
                  type="button"
                  onClick={() => ask(t(starter))}
                  className="flex min-h-[56px] w-full items-center justify-between gap-md py-[12px] text-left text-body-sm text-on-surface hover:text-primary"
                >
                  {t(starter)}
                  <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
        className={cn(
          'sticky bottom-0 border-t border-outline-variant bg-surface pt-md',
          // Its own space below, plus room for a phone's home bar.
          'pb-[calc(var(--spacing-md)+env(safe-area-inset-bottom))]',
          turns.length ? 'mt-auto' : null,
          panel && '-mx-lg px-lg',
        )}
      >
        <div className="flex items-center gap-sm rounded-full border border-outline-variant bg-surface-container-lowest py-[5px] pr-[5px] pl-lg focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
          <label htmlFor="ask-input" className="sr-only">
            {t('Your question')}
          </label>
          <input
            id="ask-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
            placeholder={t(dictation.listening ? 'Listening…' : 'Your question')}
            className="min-h-[44px] min-w-0 flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
          {dictation.supported ? (
            <button
              type="button"
              aria-label={t(dictation.listening ? 'Stop listening' : 'Speak your question')}
              aria-pressed={dictation.listening}
              onClick={() => (dictation.listening ? dictation.stop() : dictation.start(text))}
              className={cn(
                'inline-flex size-[44px] shrink-0 items-center justify-center rounded-full',
                dictation.listening
                  ? 'animate-pulse bg-danger text-on-primary motion-reduce:animate-none'
                  : 'text-on-surface-variant hover:bg-surface-container-low',
              )}
            >
              {dictation.listening ? (
                <Square className="size-4 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="size-5" aria-hidden="true" />
              )}
            </button>
          ) : null}
          <button
            type="submit"
            disabled={busy || !text.trim()}
            aria-label={t('Ask')}
            className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full bg-primary text-on-primary hover:bg-primary-hover disabled:bg-surface-container-low disabled:text-on-surface-variant"
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div aria-live="polite" className="mt-md text-center text-label-sm">
          {dictation.problem || dictation.listening ? (
            <p className={dictation.problem ? 'text-danger' : 'text-on-surface-variant'}>
              {t(
                dictation.problem ??
                  'Listening. Your browser may send the audio to its speech service.',
              )}
            </p>
          ) : (
            <DisclaimerLine
              text={t(
                'Answers come from our guide and listings. They can be wrong and are not investment advice.',
              )}
              newTab
              className="mx-auto text-label-sm"
            />
          )}
        </div>
      </form>
    </div>
  );
}
