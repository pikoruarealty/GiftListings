import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { CONSENT } from '@/lib/config/consent';
import { LEGAL_PAGE_BODY, LEGAL_PAGES, type LegalSlug } from '@/lib/config/legal';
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

export default async function LegalPage({ params }: Props) {
  const page = find((await params).slug);
  if (!page) notFound();
  return (
    <>
      <BackHeader title={page.title} backHref="/menu" />
      <div className="mx-auto w-full max-w-[760px] px-lg py-xl lg:px-8">
        <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: page.title }]} />
        <h1 className="mt-md text-headline-lg text-on-surface">{page.title}</h1>
        <p className="mt-xs text-label-md text-on-surface-variant">{CONSENT.draftNotice}</p>
        <div className="mt-lg flex flex-col gap-md">
          {LEGAL_PAGE_BODY[page.slug as LegalSlug].map((para, i) => (
            <p key={i} className="text-body-md text-on-surface">
              {para}
            </p>
          ))}
        </div>
        <nav aria-label="Other legal pages" className="mt-2xl">
          <LinkRows className="-mx-lg lg:mx-0">
            {LEGAL_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <LinkRow key={p.slug} href={`/legal/${p.slug}`} title={p.title} />
            ))}
          </LinkRows>
        </nav>
      </div>
    </>
  );
}
