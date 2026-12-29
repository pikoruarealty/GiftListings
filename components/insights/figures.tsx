import { ExternalLink } from 'lucide-react';
import type { ReportFigure } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { formatDate, formatInteger } from '@/lib/format';
import { IFSCA_FIGURES, IFSCA_URL, type IfscaReading } from '@/lib/ifsca';
import type { totalsOf } from '@/lib/insights';

const LINK =
  'inline-flex min-h-[44px] items-center gap-xs text-body-sm text-primary underline underline-offset-4 hover:text-primary-hover';

function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  const t = useT();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">({t('opens in a new tab')})</span>
    </a>
  );
}

/** One side's booking totals across the projects listed here, from their GujRERA filings. */
export function SideTotals({ totals }: { totals: NonNullable<ReturnType<typeof totalsOf>> }) {
  const t = useT();
  const items = [
    [t('Projects'), totals.projects],
    [t('Units filed'), totals.units],
    [t('Booked'), totals.booked],
    [t('Not booked'), totals.notBooked],
  ] as const;
  return (
    <section aria-label={t('Totals')} className="mt-lg">
      <dl className="grid grid-cols-2 gap-x-lg md:grid-cols-4 lg:gap-x-xl">
        {items.map(([label, figure]) => (
          <div key={label} className="flex flex-col border-b border-outline-variant py-lg">
            <dt className="order-2 text-body-sm text-on-surface">{label}</dt>
            <dd className="order-1 text-headline-md text-on-surface tabular-nums">
              {formatInteger(figure)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-sm text-body-sm text-on-surface-variant">
        {t('Across the projects listed here, from GujRERA filings dated {date} or later.', {
          date: localWords(formatDate(totals.filedFrom), t) ?? '',
        })}
      </p>
    </section>
  );
}

/** IFSCA's own figures, each with IFSCA's period, and the day we read them. */
export function IfscaNumbers({ reading }: { reading: IfscaReading }) {
  const t = useT();
  const words = (text: string) => localWords(text, t) ?? '';
  return (
    <section aria-labelledby="ifsc" className="mt-10 lg:mt-14">
      <h2 id="ifsc" className="text-headline-md text-on-surface">
        {t('GIFT IFSC in numbers')}
      </h2>
      <p className="mt-xs max-w-[70ch] text-body-md text-on-surface-variant">
        {t('About the financial centre inside GIFT City, not about property.')}
      </p>
      <dl className="mt-lg grid grid-cols-2 gap-x-lg border-b border-outline-variant md:grid-cols-3 lg:grid-cols-5 lg:gap-x-xl">
        {reading.figures.map((figure) => (
          <div key={figure.key} className="flex flex-col border-t border-outline-variant py-lg">
            <dt className="order-2 text-body-sm text-on-surface">
              {t(IFSCA_FIGURES[figure.key].label)}
            </dt>
            <dd className="order-1 text-headline-md text-on-surface tabular-nums">
              {figure.value}
            </dd>
            <dd className="order-3 text-body-sm text-on-surface-variant">
              {figure.basis === 'during'
                ? t('During {period}', { period: words(figure.period) })
                : t('As on {date}', { date: words(figure.period) })}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-sm flex flex-wrap items-center gap-x-md text-body-sm text-on-surface-variant">
        {t('Source: {name}. Read on {date}.', {
          name: 'IFSCA',
          date: words(formatDate(reading.readOn) ?? ''),
        })}
        <SourceLink href={IFSCA_URL}>ifsca.gov.in</SourceLink>
      </p>
    </section>
  );
}

/** Figures a person typed from a named report, each credited, linked and dated. */
export function ReportFigures({ figures }: { figures: ReportFigure[] }) {
  const t = useT();
  return (
    <section aria-labelledby="reports" className="mt-10 lg:mt-14">
      <h2 id="reports" className="text-headline-md text-on-surface">
        {t('From published reports')}
      </h2>
      <ul className="mt-lg border-t border-outline-variant">
        {figures.map((figure) => (
          <li
            key={figure.id}
            className="grid gap-xs border-b border-outline-variant py-lg md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-xl"
          >
            <p className="text-headline-md text-on-surface tabular-nums">{figure.value}</p>
            <div>
              <p className="text-body-md text-on-surface">{figure.label}</p>
              <p className="flex flex-wrap items-center gap-x-md text-body-sm text-on-surface-variant">
                <SourceLink href={figure.sourceUrl}>{figure.sourceName}</SourceLink>
                {t('Dated {date}', { date: localWords(formatDate(figure.asOf), t) ?? '' })}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
