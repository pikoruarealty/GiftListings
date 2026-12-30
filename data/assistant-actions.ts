'use server';

/**
 * A visitor's question to the assistant. The server stores nothing: the conversation is kept on the
 * visitor's device for a day (lib/chat-history).
 */
import { headers } from 'next/headers';
import { assistantOn, createAssistant, type Turn } from '@/lib/ai/assistant';
import { isLanguage } from '@/lib/config/consent';
import { listingsHref, parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import { merge } from '@/lib/match/understand';
import { parseSentence, type Understood } from '@/lib/match/parse';
import { matchWording } from '@/lib/match/wording';
import { LARGE_SQFT } from '@/lib/space';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { readKnowledge } from './assistant-knowledge';
import { describePage, describeProject, namedIn } from './assistant-page';
import { getBlockRepository, getDeveloperRepository, getProjectRepository } from './index';
import type { ProjectSummary } from './types';

const ask = createAssistant();
/** One visitor cannot spend the day's budget. */
const perTenMinutes = createRateLimiter(10, 10 * 60_000);
const perDay = createRateLimiter(40, 24 * 60 * 60_000);
const CARDS = 3;
/** How many buildings the model is told about when a size is asked for. */
const SIZED = 8;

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
      /** Not about GIFT City: the page shows its own refusal. */
      offTopic?: boolean;
    }
  | { ok: false; problem: string };

/** What matches the filters the question asked for, else the nearest. */
async function matching(found: Understood, repository = getProjectRepository(), count = CARDS) {
  const params = merge(parseListingsParams({}), found);
  const blocks = await Promise.all(
    params.blockSlugs.map((slug) => getBlockRepository().getBySlug(slug, params.mode)),
  );
  const developer = params.developerSlug
    ? await getDeveloperRepository().getBySlug(params.developerSlug)
    : null;
  const page = await repository.list({
    ...toProjectQuery(params, {
      blockIds: blocks.flatMap((b) => (b ? [b.id] : [])),
      developerId: developer?.id,
    }),
    page: 1,
    pageSize: count,
  });
  return {
    projects: page.items.length ? page.items : (page.closest ?? []).slice(0, count),
    href: listingsHref(params),
  };
}

/** The matcher's own words on a size asked for, so the model never does sums about floors. */
async function sizeAnswers(found: Understood, repository: ReturnType<typeof getProjectRepository>) {
  if (found.minAreaSqft == null) return '';
  // A size that large is an office or a shop, whether or not the words said so.
  const mode = found.mode ?? (found.minAreaSqft >= LARGE_SQFT ? 'commercial' : undefined);
  const { projects } = await matching({ ...found, mode }, repository, SIZED);
  return projects
    .map((p) => {
      const { fits, differs } = matchWording(p.match ?? []);
      return `${p.slug} | ${p.name}: ${[...fits, ...differs].join('; ')}`;
    })
    .join('\n');
}

export async function askAssistantAction(
  question: string,
  history: Turn[],
  language: string,
  /** The address of the screen they are on, without the language. */
  page = '/',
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
  const english = getProjectRepository({ english: true });
  const developers = getDeveloperRepository({ english: true });
  const [knowledge, viewing] = await Promise.all([
    readKnowledge(english, developers),
    describePage(page, english, developers),
  ]);
  // The last question too: "how many lifts has it" follows one that named the building.
  const slugs = namedIn(
    `${past.at(-1)?.question ?? ''} ${question}`,
    knowledge.vocabulary.projects,
    knowledge.slugs,
  );
  const named = (await Promise.all(slugs.map((slug) => english.getBySlug(slug))))
    .flatMap((p) => (p ? [describeProject(p)] : []))
    .join('\n\n');
  const matches = await sizeAnswers(
    parseSentence(String(question).slice(0, 500), knowledge.vocabulary),
    english,
  );
  const asked = await ask(
    String(question),
    past,
    { ...knowledge, viewing, named, matches },
    language,
  );

  if ('problem' in asked) {
    if (asked.problem === 'off_topic') {
      return {
        ok: true,
        text: '',
        guide: [],
        projects: [],
        search: null,
        advisor: false,
        offTopic: true,
      };
    }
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
  const mentioned = answer.projects.length
    ? (await Promise.all(answer.projects.map((slug) => projects.getBySlug(slug)))).flatMap((p) =>
        p ? [p.id] : [],
      )
    : [];
  const cited = await projects.getSummariesByIds(mentioned);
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
