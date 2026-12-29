import { Layers } from 'lucide-react';
import { BookedBar } from '@/components/inventory/booked-bar';
import { FiledLine } from '@/components/inventory/filed-line';
import { UnitsNote } from '@/components/inventory/units-note';
import { Area } from '@/components/ui/area-text';
import { LinkButton } from '@/components/ui/button';
import type { ProjectInventory, SizeBandCount } from '@/data/types';
import { useT } from '@/i18n/t';
import { formatInteger } from '@/lib/format';
import { USE_LABEL } from '@/lib/inventory';
import { ProjectSection } from './project-section';

function BandSize({ band }: { band: SizeBandCount }) {
  const t = useT();
  if (!band.maxSqft) {
    return (
      <>
        <Area sqft={band.minSqft} /> {t('and above')}
      </>
    );
  }
  return (
    <>
      {band.minSqft ? (
        <>
          <Area sqft={band.minSqft} /> {t('to')}{' '}
        </>
      ) : (
        <>{t('Under')} </>
      )}
      <Area sqft={band.minSqft ? band.maxSqft : band.maxSqft + 1} />
    </>
  );
}

/** How much of the project is booked, by size. No unit numbers: those are behind the code. */
export function BookingSection({ slug, counts }: { slug: string; counts: ProjectInventory }) {
  const t = useT();
  return (
    <ProjectSection
      id="booking"
      title={t('Booking status')}
      aside={t('{count} not booked', {
        count: formatInteger(counts.bands.reduce((sum, b) => sum + b.notBooked, 0)),
      })}
    >
      <div className="flex max-w-[28rem] flex-col gap-sm">
        <BookedBar booked={counts.booked} total={counts.total} />
      </div>
      <FiledLine filedOn={counts.filedOn} checkedOn={counts.checkedOn} old={counts.old} />

      <div className="relative overflow-x-auto">
        <table className="w-full text-left text-body-md">
          <caption className="sr-only">{t('Units by carpet area')}</caption>
          <thead>
            <tr className="border-b border-outline-variant text-body-sm text-on-surface-variant">
              <th scope="col" className="py-sm pr-md font-medium">
                {t('Carpet area')}
              </th>
              <th scope="col" className="py-sm pr-md text-right font-medium">
                {t('Units')}
              </th>
              <th scope="col" className="py-sm text-right font-medium">
                {t('Not booked')}
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {counts.bands.map((band) => (
              <tr
                key={`${band.use}-${band.minSqft}`}
                className="border-b border-outline-variant last:border-b-0"
              >
                <th scope="row" className="py-md pr-md font-normal text-on-surface">
                  <BandSize band={band} />
                  <span className="block text-body-sm text-on-surface-variant">
                    {t(USE_LABEL[band.use])}
                  </span>
                </th>
                <td className="py-md pr-md text-right">{formatInteger(band.total)}</td>
                <td className="py-md text-right font-semibold text-on-surface">
                  {formatInteger(band.notBooked)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <LinkButton href={`/projects/${slug}/units`} variant="secondary" className="self-start">
        <Layers className="size-4" aria-hidden="true" />
        {t('See floor by floor')}
      </LinkButton>
      <UnitsNote />
    </ProjectSection>
  );
}
