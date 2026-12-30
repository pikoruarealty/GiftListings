import type { Metadata } from 'next';
import { X } from 'lucide-react';
import { getDeveloperRepository, getBlockRepository, getProjectRepository } from '@/data';
import { AlertPrompt } from '@/components/alerts/alert-prompt';
import { BackHeader } from '@/components/layout/back-header';
import { BriefStage } from '@/components/requirements/brief-stage';
import { HeaderTone } from '@/components/requirements/header-tone';
import { Spread } from '@/components/requirements/spread';
import { ChipLink } from '@/components/ui/chip';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { RateNote } from '@/components/ui/money';
import { getT } from '@/i18n/server';
import { activeFilters } from '@/lib/active-filters';
import { alertChannels } from '@/lib/alerts/config';
import { commuteText } from '@/lib/commute-labels';
import {
  listingsHref,
  parseListingsParams,
  requirementsHref,
  toProjectQuery,
  type RawParams,
} from '@/lib/listings-params';
import { pageMetadata } from '@/lib/seo/metadata';
import type { ProjectSummary } from '@/data/types';

type Props = { searchParams: Promise<RawParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = await searchParams;
  return pageMetadata({
    title: 'Large and custom spaces in GIFT City',
    description:
      'Say how much space you need and what matters, and see the GIFT City buildings that fit.',
    path: '/requirements',
    // An answered page is one visitor's search, not a page of its own.
    noindex: Object.keys(raw).length > 0,
    follow: true,
  });
}

/** The size was reached by putting units or floors together. */
const addsUp = (points: ProjectSummary['match']) =>
  !!points?.some((p) => p.ask === 'area' && (p.fit?.kind === 'units' || p.fit?.kind === 'floors'));

/** Its only answer is part of a whole floor. */
const isPart = (points: ProjectSummary['match']) =>
  !!points?.some((p) => p.ask === 'area' && p.fit?.kind === 'part');

/** A short piece of the address, shown back to the visitor. */
const shown = (value: RawParams[string]) => (typeof value === 'string' ? value.slice(0, 200) : '');

/** Answers the form has no question for: a typed sentence set them, so they can be removed. */
const EXTRA = /^(q|block-|developer|commute|amenity-|rera|photos|stage-(?!ready_to_move))/;
/** GIFT City is small: every match shows at once. */
const EVERY = 500;

export default async function RequirementsPage({ searchParams }: Props) {
  const raw = await searchParams;
  // Offices and shops only (user, 2026-12-29): homes are searched from Home and the listings.
  const p = parseListingsParams({ ...raw, mode: 'commercial' });
  p.bedrooms = [];
  const asked = p.offer != null;
  const projects = getProjectRepository();
  const options = await projects.listFilterOptions(p.mode);
  const unused = shown(raw.unused);

  const [blocks, developer] = await Promise.all([
    Promise.all(p.blockSlugs.map((slug) => getBlockRepository().getBySlug(slug, p.mode))),
    p.developerSlug ? getDeveloperRepository().getBySlug(p.developerSlug) : null,
  ]);
  const query = {
    ...toProjectQuery(p, {
      blockIds: blocks.flatMap((b) => (b ? [b.id] : [])),
      developerId: developer?.id,
    }),
    page: 1,
    pageSize: EVERY,
  };
  let found = await projects.list(query);
  // Words that name nothing would hide everything: they are set aside, and said to be.
  let ignored = '';
  if (p.q && found.textUnmatched) {
    ignored = p.q;
    p.q = undefined;
    found = await projects.list({ ...query, text: undefined });
  }

  const t = await getT();
  const items = found.total ? found.items : (found.closest ?? []);
  // A part of a floor is a question for an owner: it is not counted as something that fits.
  const toAsk = found.total ? items.filter((i) => isPart(i.match)).length : 0;
  const fit = found.total - toAsk;
  // The window opens on the sharpest pictures; a building without one comes last.
  const sharpness = (p: (typeof items)[number]) =>
    p.heroImage ? (p.heroImage.width ?? 1) * (p.heroImage.height ?? 1) : 0;
  const pictured = [...items].sort((a, b) => sharpness(b) - sharpness(a));
  const extras = activeFilters(p, options, 'sqft', undefined, t).filter((f) => EXTRA.test(f.key));
  const channels = alertChannels();
  // The filters alone: an alert does not keep the order or the typed words.
  const alertQuery = listingsHref({ ...p, asked: undefined, page: 1 }).split('?')[1] ?? '';
  const notChecked = [unused, ignored].filter(Boolean).join(', ');

  return (
    <>
      <BackHeader title={t('Large and custom spaces')} backHref="/" />
      <HeaderTone>
        <BriefStage params={p} options={options} projects={pictured} exact={found.total} />
      </HeaderTone>

      {asked ? (
        <section
          id="matches"
          aria-labelledby="matches-heading"
          className="mx-auto w-full max-w-[1280px] scroll-mt-[80px] px-5 py-12 lg:px-8 lg:py-24"
        >
          <h2
            id="matches-heading"
            className="text-[34px] leading-[1.1] font-light tracking-[-0.025em] text-on-surface lg:text-[52px]"
          >
            {fit
              ? t(fit === 1 ? '{count} project fits' : '{count} projects fit', { count: fit })
              : toAsk
                ? t(
                    toAsk === 1 ? '{count} project to ask about' : '{count} projects to ask about',
                    {
                      count: toAsk,
                    },
                  )
                : t(items.length ? 'These come the closest' : 'No projects listed yet')}
          </h2>
          {!found.total && items.some((i) => i.match?.some((m) => m.met !== true)) ? (
            <p className="mt-sm text-body-md text-on-surface-variant">
              {t('Each says what differs.')}
            </p>
          ) : null}
          {fit && toAsk ? (
            <p className="mt-sm text-body-md text-on-surface-variant">
              {t('Also shown: {count} where we can ask an owner.', { count: toAsk })}
            </p>
          ) : null}
          {items.some((i) => addsUp(i.match)) ? (
            <p className="mt-xs text-body-sm text-on-surface-variant">
              {t('Sizes add up units or floors. It does not mean they are free together.')}
            </p>
          ) : null}
          {notChecked ? (
            <p className="mt-xs text-body-sm text-on-surface-variant">
              {t('Not checked: {words}.', { words: notChecked })}
            </p>
          ) : null}
          {extras.length ? (
            <ul aria-label={t('Also applied')} className="mt-md flex flex-wrap gap-sm">
              {extras.map((f) => (
                <li key={f.key}>
                  <ChipLink
                    href={requirementsHref(parseListingsParams(fromHref(f.href, p.mode)))}
                    aria-label={t('Remove {name}', { name: f.label })}
                  >
                    {f.label}
                    <X className="size-4" aria-hidden="true" />
                  </ChipLink>
                </li>
              ))}
            </ul>
          ) : null}
          <RateNote className="mt-sm" />
          {(channels.whatsapp || channels.email) && !found.total ? (
            <AlertPrompt query={alertQuery} channels={channels} />
          ) : null}
          <div className="mt-10 flex flex-col gap-12 lg:mt-16 lg:gap-24">
            {items.map((project, i) => (
              <Spread
                key={project.id}
                project={project}
                offer={p.offer}
                flip={i % 2 === 1}
                commuteNote={
                  p.commute && project.journey
                    ? commuteText(project.journey, p.commute.travelMode, p.commute.to.name, t)
                    : null
                }
              />
            ))}
          </div>
          {items.length ? (
            <DisclaimerLine
              text={t(
                'A match is what fits your search, not a recommendation or investment advice.',
              )}
              className="mt-12 text-body-sm"
            />
          ) : null}
        </section>
      ) : null}
    </>
  );
}

/** A removed filter's /listings address, read back as this page's answers. */
function fromHref(href: string, mode: string): RawParams {
  return { mode, ...Object.fromEntries(new URLSearchParams(href.split('?')[1])) };
}
