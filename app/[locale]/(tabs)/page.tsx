import type { Metadata } from 'next';
import {
  getBlockRepository,
  getDeveloperRepository,
  getEventRepository,
  getProjectRepository,
} from '@/data';
import { BlockCard } from '@/components/home/block-card';
import { CommercialTowerCard } from '@/components/home/commercial-tower-card';
import { DeveloperSpotlight } from '@/components/home/developer-spotlight';
import { FeaturedCarousel, type HeroSlide } from '@/components/home/featured-carousel';
import { HomeHeader } from '@/components/home/home-header';
import { HomeSection, ScrollRow } from '@/components/home/home-section';
import { NewLaunchCard } from '@/components/home/new-launch-card';
import { NEAR_METRO_KM, QuickTiles } from '@/components/home/quick-tiles';
import { SearchCard } from '@/components/home/search-card';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { EventCard } from '@/components/ui/event-card';
import { FALLBACK_IMAGE } from '@/components/ui/project-image';
import { ProjectRow } from '@/components/ui/project-row';
import { SectionDivider } from '@/components/ui/section-divider';
import { monogram } from '@/lib/placeholders';
import { blockZoneTag } from '@/lib/blocks';
import { todayInIndia } from '@/lib/dates';
import { parseMode } from '@/lib/rules';
import { siteJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { unitTypesText } from '@/lib/project';
import { getT } from '@/i18n/server';
import { localPlace } from '@/i18n/words';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City property listings',
    description: 'Browse residential and commercial projects across GIFT City, Gandhinagar.',
    path: '/',
  });

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const mode = parseMode((await searchParams).mode);
  const t = await getT();
  const projects = getProjectRepository();
  const [featured, launches, ready, towers, blocks, devs, options, popular, metro] =
    await Promise.all([
      projects.listFeatured(mode),
      projects.listNewLaunches(mode, 4),
      projects.list({ mode, stages: ['ready_to_move'], pageSize: 2 }),
      projects.list({ mode: 'commercial', pageSize: 2 }),
      getBlockRepository().listBlocks(mode),
      getDeveloperRepository().list(),
      projects.listFilterOptions(mode),
      projects.listPopularSearches(mode),
      projects.list({ mode, maxMetroKm: NEAR_METRO_KM, pageSize: 1 }),
    ]);

  // Until someone picks featured projects, the banner shows what is published.
  const banner = featured.length
    ? featured.map((f) => f.project)
    : (await projects.list({ mode, pageSize: 4 })).items;

  const today = todayInIndia();
  const events = (await getEventRepository().listUpcoming(today)).slice(0, 3);

  const slides: HeroSlide[] = banner.map((p) => ({
    slug: p.slug,
    name: p.name,
    priceMinInr: p.priceMinInr,
    priceMaxInr: p.priceMaxInr,
    locationText: `${localPlace(p.block.name, t)} · ${unitTypesText(p.unitTypes, t)}`,
    hasRera: !!p.reraRegistrationNo,
    imageUrl: p.heroImage?.url ?? FALLBACK_IMAGE,
    imageAlt: p.heroImage?.altText ?? p.name,
  }));

  const topBlocks = await Promise.all(
    blocks
      .filter((b) => b.projectCount > 0)
      .sort((a, b) => b.projectCount - a.projectCount)
      .slice(0, 3)
      .map(async (block) => ({
        block,
        // The same rule as the block map: what the projects in the block say.
        tag: blockZoneTag(await getBlockRepository().listProjects(block.id, mode), mode),
      })),
  );

  const spotlight = await Promise.all(
    devs.slice(0, 3).map(async (d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      monogram: monogram(d.name),
      projectCount: d.publishedProjectCount,
      projects: (await getDeveloperRepository().listProjects(d.id)).slice(0, 2).map((p) => ({
        slug: p.slug,
        name: p.name,
        priceMinInr: p.priceMinInr,
      })),
    })),
  );

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <HomeHeader />
      <h1 className="sr-only">{t('GIFT City property listings')}</h1>
      <FeaturedCarousel key={`hero-${mode}`} slides={slides} mode={mode} />
      <SearchCard
        key={`search-${mode}`}
        mode={mode}
        blocks={options.blocks}
        zones={options.zones}
        popular={popular}
      />
      <QuickTiles mode={mode} stages={options.stages} nearMetro={metro.total > 0} />
      <SectionDivider />

      {launches.length ? (
        <>
          <HomeSection title={t('New launches')} href={`/listings?mode=${mode}&stage=new_launch`}>
            <ScrollRow className={launches.length > 1 ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}>
              {launches.map((p) => (
                <NewLaunchCard key={p.id} project={p} mode={mode} />
              ))}
            </ScrollRow>
          </HomeSection>
          <SectionDivider />
        </>
      ) : null}

      <HomeSection
        title={t('Blocks')}
        tone="tint"
        href={`/blocks?mode=${mode}`}
        hrefLabel={t('Block map')}
      >
        <ScrollRow className="lg:grid-cols-3">
          {topBlocks.map(({ block, tag }) => (
            <BlockCard key={block.id} block={block} mode={mode} tag={tag} />
          ))}
        </ScrollRow>
      </HomeSection>
      <SectionDivider />

      <HomeSection title={t('Commercial towers')} href="/listings?mode=commercial">
        <ScrollRow className="lg:grid-cols-2">
          {towers.items.map((p) => (
            <CommercialTowerCard key={p.id} project={p} mode={mode} />
          ))}
        </ScrollRow>
      </HomeSection>
      <SectionDivider />

      {ready.items.length ? (
        <>
          <HomeSection
            title={t('Ready to move')}
            tone="warm"
            padContent
            badge={<Badge tone="positive">{t('Immediate')}</Badge>}
          >
            <div className="flex flex-col gap-md lg:grid lg:grid-cols-2 lg:gap-6">
              {ready.items.map((p) => (
                <ProjectRow key={p.id} project={p} mode={mode} />
              ))}
            </div>
          </HomeSection>
          <SectionDivider />
        </>
      ) : null}

      {events.length ? (
        <>
          <HomeSection title={t('Events in GIFT City')} href="/events" padContent>
            <div className="grid gap-md lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} today={today} compact />
              ))}
            </div>
          </HomeSection>
          <SectionDivider />
        </>
      ) : null}

      <HomeSection title={t('Developers')} href="/developers" padContent>
        <DeveloperSpotlight developers={spotlight} mode={mode} />
      </HomeSection>
    </>
  );
}
