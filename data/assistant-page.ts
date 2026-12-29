/**
 * The screen a visitor is on, described for the assistant so "this building" means something.
 * Server only. The address comes from the browser, so none of its own words reach the model:
 * each part is looked up in our lists, or is a number or a known value.
 */
import { calculatorBySlug } from '@/lib/calc';
import { GUIDE } from '@/lib/config/guide';
import { formatArea } from '@/lib/format';
import { parseListingsParams } from '@/lib/listings-params';
import { OFFER_MODE_LABEL, UNIT_KIND_LABEL } from '@/lib/rules';
import { listingLine } from './assistant-knowledge';
import type { DeveloperRepository } from './repositories/developer-repository';
import type { ProjectRepository } from './repositories/project-repository';
import type { ProjectDetail } from './types';

const MORE_CHARS = 2500;

/** What the project's own page says beyond its one line in the list. */
function more(p: ProjectDetail): string {
  // The list line names only the first unit types: the range says how large they go.
  const sizes =
    p.areaMinSqft != null &&
    `Unit sizes run from ${formatArea(p.areaMinSqft, 'sqft')} to ${formatArea(p.areaMaxSqft ?? p.areaMinSqft, 'sqft')}. Give this range, never one size alone.`;
  const unmet = p.criteria.filter((c) => !c.met).map((c) => c.title);
  const stamp = unmet.length
    ? `Not GCD Certified. Still missing: ${unmet.join(', ')}.`
    : 'GCD Certified.';
  return [
    sizes,
    stamp,
    p.overview && `About: ${p.overview}`,
    p.highlights.length && `Highlights: ${p.highlights.join('; ')}`,
    p.amenities.length && `Amenities: ${p.amenities.map((a) => a.label).join(', ')}`,
    p.nearbyPlaces.length && `Nearby: ${p.nearbyPlaces.map((n) => n.name).join(', ')}`,
    ...p.specifications.map((s) => `${s.title}: ${s.lines.join('; ')}`),
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, MORE_CHARS);
}

/** The filters of a list, from known values only: never the words typed in its search box. */
function filters(query: URLSearchParams): string {
  const p = parseListingsParams(Object.fromEntries(query));
  return [
    p.mode === 'commercial' ? 'commercial (offices and shops)' : 'residential (homes)',
    p.offer && `to ${OFFER_MODE_LABEL[p.offer].toLowerCase()}`,
    p.bedrooms.length && `${p.bedrooms.filter(Number.isInteger).join(', ')} BHK`,
    p.kinds.length && p.kinds.flatMap((k) => UNIT_KIND_LABEL[k] ?? []).join(', '),
    p.minAreaSqft && `at least ${Number(p.minAreaSqft)} sq ft`,
    p.maxPriceInr && `budget up to Rs ${Number(p.maxPriceInr)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** Everything the project's page says, for the page being read or a project a question names. */
export const describeProject = (p: ProjectDetail) => `${listingLine(p)}\n${more(p)}`;

/** The projects a question names, longest name first so "GIFT One Tower" is not also "One". */
export function namedIn(text: string, names: string[], slugs: string[]): string[] {
  const said = text.toLowerCase();
  return names
    .map((name, i) => ({ name: name.toLowerCase(), slug: slugs[i]! }))
    .filter(({ name }) => name.length > 2 && said.includes(name))
    .sort((a, b) => b.name.length - a.name.length)
    .slice(0, 2)
    .map(({ slug }) => slug);
}

export async function describePage(
  page: string,
  projects: ProjectRepository,
  developers: DeveloperRepository,
): Promise<string | null> {
  const { pathname, searchParams } = new URL(String(page).slice(0, 1000), 'http://site');
  const [, section, slug] = pathname.split('/');

  if (section === 'projects' && slug) {
    const p = await projects.getBySlug(slug);
    return p ? `The page of one project.\n${describeProject(p)}` : null;
  }
  if (section === 'developers' && slug) {
    const d = await developers.getBySlug(slug);
    return d ? `The page of the developer ${d.name}. ${d.about ?? ''}`.slice(0, MORE_CHARS) : null;
  }
  if (section === 'blocks' && slug) {
    const block = /^block-(\d+)-zone-(\d+)$/.exec(slug);
    return block ? `The page of Block ${block[1]}, Zone ${block[2]}.` : null;
  }
  if (section === 'guide' && slug) {
    const entry = GUIDE.find((e) => e.id === slug && e.group !== 'tax');
    return entry ? `The guide page [${entry.id}] ${entry.term.en}.` : null;
  }
  if (section === 'calculators' && slug) {
    const calculator = calculatorBySlug(slug);
    return calculator ? `The calculator "${calculator.title}".` : null;
  }
  if (section === 'listings') return `A list of projects: ${filters(searchParams)}.`;
  if (section === 'requirements') {
    searchParams.set('mode', 'commercial');
    return `The page for large offices and custom needs: ${filters(searchParams)}.`;
  }
  if (section === 'blocks') return 'The city map of blocks.';
  return section ? null : 'The home page.';
}
