'use client';

/** Questions and answers, kept only in this page. Links open in a new tab so they stay. */
import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CallLink, WhatsAppLink } from '@/components/project/contact-links';
import { Chip } from '@/components/ui/chip';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { ProjectRow } from '@/components/ui/project-row';
import { askAssistantAction, type AssistantReply } from '@/data/assistant-actions';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import type { Language } from '@/lib/config/consent';

type Reply = Extract<AssistantReply, { ok: true }>;
interface Shown {
  question: string;
  reply: Reply | null;
  problem: string | null;
}

const STARTERS = [
  'What is the difference between SEZ and DTA?',
  'What does carpet area mean?',
  'Show me 2 BHK homes near the metro',
];

const NEW_TAB = 'text-primary underline';

function Answered({ reply, terms }: { reply: Reply; terms: Record<string, string> }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-sm">
      <p className="text-body-md whitespace-pre-line text-on-surface">
        {reply.text || t('I can’t answer that here. Our advisor can.')}
      </p>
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
      {reply.advisor || !reply.text ? (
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
}: {
  language: Language;
  terms: Record<string, string>;
}) {
  const t = useT();
  const [turns, setTurns] = useState<Shown[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const last = useRef<HTMLLIElement>(null);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    const history = turns.flatMap((turn) =>
      turn.reply?.text ? [{ question: turn.question, answer: turn.reply.text }] : [],
    );
    setText('');
    setBusy(true);
    setTurns((all) => [...all, { question: q, reply: null, problem: null }]);
    requestAnimationFrame(() => last.current?.scrollIntoView({ block: 'start' }));
    let result: AssistantReply;
    try {
      result = await askAssistantAction(q, history, language);
    } catch {
      result = { ok: false, problem: 'Something went wrong. Please try again, or call us.' };
    }
    setTurns((all) =>
      all.map((turn, i) =>
        i === all.length - 1
          ? {
              ...turn,
              reply: result.ok ? result : null,
              problem: result.ok ? null : result.problem,
            }
          : turn,
      ),
    );
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-lg">
      <p className="mt-sm text-body-md text-on-surface-variant">
        {t(
          'Answers come from our guide and listings. Nothing is saved. Do not type your name or number.',
        )}
      </p>

      {turns.length ? (
        <ol className="flex flex-col gap-lg" aria-live="polite">
          {turns.map((turn, i) => (
            <li
              key={i}
              ref={i === turns.length - 1 ? last : undefined}
              className="flex scroll-mt-[80px] flex-col gap-sm border-t border-outline-variant pt-md"
            >
              <p className="max-w-[85%] self-end rounded-lg bg-primary-container px-md py-sm text-body-md text-on-primary-container">
                <span className="sr-only">{t('You asked:')} </span>
                {turn.question}
              </p>
              {turn.reply ? <Answered reply={turn.reply} terms={terms} /> : null}
              {turn.problem ? (
                <p role="alert" className="text-body-md text-danger">
                  {t(turn.problem)}
                </p>
              ) : null}
              {!turn.reply && !turn.problem ? (
                <p className="text-body-md text-on-surface-variant">{t('Looking…')}</p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <div className="flex flex-wrap gap-sm">
          {STARTERS.map((starter) => (
            <Chip
              key={starter}
              onClick={() => ask(t(starter))}
              className="py-xs text-left whitespace-normal"
            >
              {t(starter)}
            </Chip>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
        className="sticky bottom-0 bg-surface py-sm pb-safe"
      >
        <div className="flex items-center gap-sm rounded-lg border border-outline-variant bg-surface-container-lowest pl-md focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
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
            placeholder={t('Your question')}
            className="min-h-[48px] min-w-0 flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            aria-label={t('Ask')}
            className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-md text-primary hover:bg-primary-tint focus-visible:outline-offset-[-2px] disabled:opacity-50"
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
        {/* Stays in view beside every answer. */}
        <DisclaimerLine
          text={t('Answers can be wrong and are not investment advice.')}
          newTab
          className="mt-xs text-label-md"
        />
      </form>
    </div>
  );
}
