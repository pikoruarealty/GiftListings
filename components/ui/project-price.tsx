import { PRICE_ON_REQUEST } from '@/lib/format';
import { monthlyLine } from '@/lib/project';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { cn } from '@/lib/utils';
import type { Mode, OfferMode, ProjectSummary } from '@/data/types';
import { Monthly, MoneyRange } from './money';
import { useT } from '@/i18n/t';

/**
 * A listing's price in one place: the sale price, or the monthly amount when the list is for rent
 * or lease or there is nothing to buy. A figure is larger than "on request", so the listings that
 * do have a price stand out.
 */
export function ProjectPrice({
  project,
  mode,
  offer,
  className,
}: {
  project: Pick<ProjectSummary, 'priceMinInr' | 'priceMaxInr' | 'monthly' | 'offerModes'>;
  mode: Mode;
  offer?: OfferMode;
  className?: string;
}) {
  const t = useT();
  const renting = offer && offer !== 'buy' ? offer : null;
  const rent = renting ? project.monthly[renting] : null;
  const sale = project.priceMinInr != null;
  const anyMonthly = Object.values(project.monthly).some(Boolean);

  const lead = renting ? (
    rent ? (
      <>
        <MoneyRange min={rent.minInr} max={rent.maxInr} />
        <span className="text-body-sm text-on-surface-variant">
          {' '}
          {t('{offer} per month', { offer: t(OFFER_MODE_LABEL[renting]) })}
        </span>
      </>
    ) : null
  ) : sale ? (
    <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
  ) : anyMonthly && monthlyLine(project, mode) ? (
    <Monthly project={project} mode={mode} />
  ) : null;
  const also = !renting && sale && anyMonthly && monthlyLine(project, mode);

  return (
    <div className={className}>
      <p
        className={cn(
          'tabular-nums',
          lead ? 'text-title-lg text-on-surface' : 'text-title-sm text-on-surface',
        )}
      >
        {lead ?? t(PRICE_ON_REQUEST)}
      </p>
      {also ? (
        <p className="text-body-sm text-on-surface-variant tabular-nums">
          <Monthly project={project} mode={mode} />
        </p>
      ) : null}
    </div>
  );
}
