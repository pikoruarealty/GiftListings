import { FiledLine } from '@/components/inventory/filed-line';
import { Rate } from '@/components/ui/area-text';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { RateNote } from '@/components/ui/money';
import type { FiledFigures, GroupRate, ReraRegistrationOpen } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { formatDate, formatInteger } from '@/lib/format';
import { USE_LABEL } from '@/lib/inventory';
import { ProjectSection } from './project-section';

interface Row extends GroupRate {
  key: string;
  label: React.ReactNode;
}

function RateTable({ caption, first, rows }: { caption: string; first: string; rows: Row[] }) {
  const t = useT();
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-body-md">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-outline-variant text-body-sm text-on-surface-variant">
            <th scope="col" className="py-sm pr-md font-medium">
              {first}
            </th>
            <th scope="col" className="py-sm pr-md text-right font-medium">
              {t('Units')}
            </th>
            <th scope="col" className="py-sm text-right font-medium">
              {t('Middle rate')}
            </th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-outline-variant last:border-b-0">
              <th scope="row" className="py-md pr-md font-normal text-on-surface">
                {row.label}
              </th>
              <td className="py-md pr-md text-right">{formatInteger(row.units)}</td>
              <td className="py-md text-right font-semibold text-on-surface">
                <Rate ratePerSqftInr={row.midPerSqftInr} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A year's cell: the year the filing was sent in stops at the filing's date. */
function Year({ year, use, filedOn }: { year: number; use: GroupRate['use']; filedOn: string }) {
  const t = useT();
  const partly = year === Number(filedOn.slice(0, 4));
  return (
    <>
      {year}
      <span className="block text-body-sm text-on-surface-variant">
        {t(USE_LABEL[use])}
        {partly ? `, ${t('up to {date}', { date: localWords(formatDate(filedOn), t) ?? '' })}` : ''}
      </span>
    </>
  );
}

function Filing({ figures, name }: { figures: FiledFigures; name: string | null }) {
  const t = useT();
  const { sales, estimates, filedOn } = figures;
  const Sub = name ? 'h4' : 'h3';
  return (
    <div className="flex flex-col gap-md">
      {name ? <h3 className="text-title-lg break-all text-on-surface">{name}</h3> : null}
      <FiledLine filedOn={filedOn} checkedOn={figures.checkedOn} old={figures.old} />

      {sales.length ? (
        <div>
          <Sub className="text-title-md text-on-surface">{t('Past sale rates')}</Sub>
          <RateTable
            caption={t('Past sale rates')}
            first={t('Agreements in')}
            rows={sales.map((s) => ({
              ...s,
              key: `${s.use}-${s.year}`,
              label: <Year year={s.year} use={s.use} filedOn={filedOn} />,
            }))}
          />
        </div>
      ) : null}

      {estimates.length ? (
        <div>
          <Sub className="text-title-md text-on-surface">
            {t('Developer’s estimate for units not booked')}
          </Sub>
          <p className="max-w-[60ch] text-body-sm text-on-surface-variant">
            {t('What the developer filed these units may bring in. It is not an asking price.')}
          </p>
          <RateTable
            caption={t('Developer’s estimate for units not booked')}
            first={t('Use')}
            rows={estimates.map((e) => ({ ...e, key: e.use, label: t(USE_LABEL[e.use]) }))}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Money as filed with GujRERA, for groups of units. Never a price, a change or a forecast. */
export function RatesSection({
  figures,
  registrations,
}: {
  figures: FiledFigures[];
  registrations: ReraRegistrationOpen[];
}) {
  const t = useT();
  const nameOf = (number: string) => {
    const phase = registrations.find((r) => r.registrationNo === number)?.phaseLabel;
    return phase ?? number;
  };
  return (
    <ProjectSection id="rates" title={t('Rates filed with GujRERA')}>
      <p className="max-w-[60ch] text-body-md text-on-surface">
        {t(
          'Each rate is the middle one per carpet area: half the units were higher, half lower. None is an asking price.',
        )}
      </p>
      {figures.map((filing) => (
        <Filing
          key={`${filing.registrationNo}-${filing.filedOn}`}
          figures={filing}
          name={figures.length > 1 ? nameOf(filing.registrationNo) : null}
        />
      ))}
      <div className="flex flex-col gap-xs">
        {figures.some((f) => f.sales.length) ? (
          <p className="max-w-[70ch] text-body-sm text-on-surface-variant">
            {t(
              'Sale rates count units the filing shows as booked, with an agreement date. A year with fewer than five is left out.',
            )}
          </p>
        ) : null}
        <RateNote />
        <DisclaimerLine
          text={t(
            'Figures from the developer’s filing, not an offer or a forecast. This is not investment advice.',
          )}
        />
      </div>
    </ProjectSection>
  );
}
