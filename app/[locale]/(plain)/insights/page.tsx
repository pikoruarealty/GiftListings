import type { Metadata } from 'next';
import { Layers } from 'lucide-react';
import { getInsightsRepository } from '@/data';
import { BookingList, Shortlists } from '@/components/insights/booking';
import { IfscaNumbers, ReportFigures, SideTotals } from '@/components/insights/figures';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ModeTabs } from '@/components/ui/mode-tabs';
import type { Mode } from '@/data/types';
import { Link } from '@/i18n/navigation';
import { getT } from '@/i18n/server';
import { totalsOf } from '@/lib/insights';
import type { RawParams } from '@/lib/listings-params';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { searchParams: Promise<RawParams> };

const modeOf = (params: RawParams): Mode =>
  params.mode === 'commercial' ? 'commercial' : 'residential';

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const mode = modeOf(await searchParams);
  return pageMetadata({
    title: 'GIFT City insights: bookings and figures',
    description:
      'How much of each GIFT City project is booked, as filed with GujRERA, and GIFT IFSC figures with their sources and dates.',
    path: '/insights',
    noindex: mode !== 'residential',
    follow: true,
  });
}

export default async function InsightsPage({ searchParams }: Props) {
  const mode = modeOf(await searchParams);
  const repo = getInsightsRepository();
  const [{ rows, shortlists }, ifsca, reports, t] = await Promise.all([
    repo.getBooking(mode),
    repo.getIfsca(),
    repo.listReportFigures(mode),
    getT(),
  ]);
  const totals = totalsOf(rows);

  return (
    <>
      <BackHeader title={t('Insights')} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Insights') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-lg">
          {t('GIFT City insights')}
        </h1>
        <p className="max-w-[60ch] text-body-md text-on-surface-variant lg:mt-xs">
          {t('Booking figures for projects and numbers about GIFT City, each with its date.')}
        </p>
        <p className="mt-sm max-w-[70ch] text-body-sm text-on-surface-variant">
          {t(
            'Figures are as the named source gave them, on the date shown. This is not investment advice, and says nothing about future prices or returns.',
          )}{' '}
          <Link
            href="/legal/disclaimer"
            className="text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            {t('Disclaimer')}
          </Link>
        </p>

        <ModeTabs
          mode={mode}
          hrefFor={(m) => (m === 'commercial' ? '/insights?mode=commercial' : '/insights')}
          className="mt-lg"
        />
        {rows.length ? (
          <>
            {totals ? <SideTotals totals={totals} /> : null}
            <Shortlists lists={shortlists} mode={mode} />
            <BookingList rows={rows} mode={mode} />
            <LinkButton
              href={mode === 'commercial' ? '/units?mode=commercial' : '/units'}
              variant="secondary"
              className="mt-lg"
            >
              <Layers className="size-4" aria-hidden="true" />
              {t('Search units')}
            </LinkButton>
          </>
        ) : (
          <div className="mt-lg">
            <EmptyState title={t('No project here has a unit list yet.')} />
          </div>
        )}

        {/* About businesses in the financial centre, so beside offices only (user, 2026-12-29). */}
        {mode === 'commercial' && ifsca?.figures.length ? <IfscaNumbers reading={ifsca} /> : null}
        {reports.length ? <ReportFigures figures={reports} /> : null}
      </div>
    </>
  );
}
