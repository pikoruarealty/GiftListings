'use server';

/**
 * A visitor's question to the assistant. Nothing is stored: the conversation lives in the
 * visitor's page and is gone when it is closed.
 */
import { headers } from 'next/headers';
import { assistantOn, createAssistant, type Turn } from '@/lib/ai/assistant';
import { isLanguage } from '@/lib/config/consent';
import { listingsHref, parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import { merge } from '@/lib/match/understand';
import type { Understood } from '@/lib/match/parse';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { readKnowledge } from './assistant-knowledge';
import { getBlockRepository, getDeveloperRepository, getProjectRepository } from './index';
import type { ProjectSummary } from './types';

const ask = createAssistant();
/** One visitor cannot spend the day's budget. */
const perTenMinutes = createRateLimiter(10, 10 * 60_000);
const perDay = createRateLimiter(40, 24 * 60 * 60_000);
const CARDS = 3;

export type AssistantReply =
  | {
      ok: true;
      /** Empty when the model's answer broke a rule and is not shown. */
      text: string;
      guide: string[];
      projects: ProjectSummary[];
      /** The listing page with the filters the question asked for. */
      search: string | null;
      advisor: boolean;
    }
  | { ok: false; problem: string };

/** What matches the filters the question asked for, else the nearest. */
async function matching(found: Understood) {
  const params = merge(parseListingsParams({}), found);
  const blocks = await Promise.all(
    params.blockSlugs.map((slug) => getBlockRepository().getBySlug(slug, params.mode)),
  );
  const developer = params.developerSlug
    ? await getDeveloperRepository().getBySlug(params.developerSlug)
    : null;
  const page = await getProjectRepository().list({
    ...toProjectQuery(params, {
      blockIds: blocks.flatMap((b) => (b ? [b.id] : [])),
      developerId: developer?.id,
    }),
    page: 1,
    pageSize: CARDS,
  });
  return {
    projects: page.items.length ? page.items : (page.closest ?? []).slice(0, CARDS),
    href: listingsHref(params),
  };
}

export async function askAssistantAction(
  question: string,
  history: Turn[],
  language: string,
): Promise<AssistantReply> {
  const failed = 'Something went wrong. Please try again, or call us.';
  if (!assistantOn() || !isLanguage(language)) return { ok: false, problem: failed };
  const caller = callerKey(await headers());
  if (caller && !(perTenMinutes.allow(caller) && perDay.allow(caller))) {
    return { ok: false, problem: 'Too many tries. Please wait a while and try again.' };
  }

  const past = (Array.isArray(history) ? history : [])
    .filter((t) => typeof t?.question === 'string' && typeof t?.answer === 'string')
    .slice(-4);
  const projects = getProjectRepository();
  // The model is given the English facts; the cards are in the visitor's language.
  const knowledge = await readKnowledge(
    getProjectRepository({ english: true }),
    getDeveloperRepository({ english: true }),
  );
  const asked = await ask(String(question), past, knowledge, language);

  if ('problem' in asked) {
    if (asked.problem === 'withheld') {
      return {
        ok: true,
        text: '',
        guide: [],
        projects: [],
        search: null,
        advisor: true,
      };
    }
    return {
      ok: false,
      problem:
        asked.problem === 'busy'
          ? 'The assistant is busy today. Please call or message us.'
          : failed,
    };
  }

  const { answer } = asked;
  const found = answer.search ? await matching(answer.search) : null;
  const named = answer.projects.length
    ? (await Promise.all(answer.projects.map((slug) => projects.getBySlug(slug)))).flatMap((p) =>
        p ? [p.id] : [],
      )
    : [];
  const cited = await projects.getSummariesByIds(named);
  // What the answer names first, then what matches, without repeats.
  const cards = [...cited, ...(found?.projects ?? [])].filter(
    (p, i, all) => all.findIndex((q) => q.id === p.id) === i,
  );
  return {
    ok: true,
    text: answer.text,
    guide: answer.guide,
    projects: cards.slice(0, CARDS),
    search: found?.href ?? null,
    advisor: answer.advisor,
  };
}
