import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LegalSections } from '@/components/legal/legal-sections';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { CONSENT_VERSION, DRAFT_NOTICE, LANGUAGES, wording } from '@/lib/config/consent';
import { LEGAL_PAGE_BODY, LEGAL_PAGES, LEGAL_UPDATED, type LegalSlug } from '@/lib/config/legal';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => LEGAL_PAGES.find((p) => p.slug === slug);

export function generateStaticParams() {
  return LEGAL_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = find((await params).slug);
  if (!page) return {};
  return pageMetadata({
    title: page.title,
    description: `${page.title} for GIFT Listings.`,
    path: `/legal/${page.slug}`,
  });
}

/** The words on the two boxes today, in every language. */
function CurrentWording() {
  return (
    <section className="flex flex-col gap-md">
      <h2 className="text-title-lg text-on-surface">The wording now (version {CONSENT_VERSION})</h2>
      {LANGUAGES.map(({ code, name }) => {
        const text = wording(code);
        return (
          <div key={code} lang={code} className="flex flex-col gap-xs">
            <h3 className="text-title-sm text-on-surface">{name}</h3>
            <ul className="list-disc pl-xl text-body-md text-on-surface">
              <li>{text.contact}</li>
              <li>{text.offers}</li>
            </ul>
            <p className="text-body-sm text-on-surface-variant">{text.notice}</p>
          </div>
        );
      })}
    </section>
  );
}

export default async function LegalPage({ params }: Props) {
  const page = find((await params).slug);
  if (!page) notFound();
  return (
    <>
      <BackHeader title={page.title} backHref="/menu" />
      <div className="mx-auto w-full max-w-[760px] px-lg py-xl lg:px-8">
        <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: page.title }]} />
        <h1 className="mt-md text-headline-lg text-on-surface">{page.title}</h1>
        <p className="mt-xs text-label-md text-on-surface-variant">
          {DRAFT_NOTICE} Last changed {formatDate(LEGAL_UPDATED)}.
        </p>
        <div className="mt-lg flex flex-col gap-xl">
          <LegalSections sections={LEGAL_PAGE_BODY[page.slug as LegalSlug]} />
          {page.slug === 'consent' ? <CurrentWording /> : null}
        </div>
        <nav aria-label="Other legal pages" className="mt-2xl">
          <LinkRows className="-mx-lg lg:mx-0">
            <LinkRow href="/your-data" title="Your data" />
            {LEGAL_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <LinkRow key={p.slug} href={`/legal/${p.slug}`} title={p.title} />
            ))}
          </LinkRows>
        </nav>
      </div>
    </>
  );
}
