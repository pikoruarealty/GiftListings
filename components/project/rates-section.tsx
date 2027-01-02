'use client';

import { useState } from 'react';
import { FiledLine } from '@/components/inventory/filed-line';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { RateNote } from '@/components/ui/money';
import { SegmentedControl } from '@/components/ui/segmented-control';
import type { FiledFigures, InventoryUse, ReraRegistrationOpen } from '@/data/types';
import { useT } from '@/i18n/t';
import { USE_LABEL } from '@/lib/inventory';
import { ProjectSection } from './project-section';
import { SalesGraphs } from './sales-graphs';

function Filing({ figures, name }: { figures: FiledFigures; name: string | null }) {
  const t = useT();
  const { uses, filedOn } = figures;
  const [chosen, setChosen] = useState<InventoryUse>(uses[0]!.use);
  const use = uses.find((u) => u.use === chosen) ?? uses[0]!;
  return (
    <div className="flex flex-col gap-md">
      {name ? <h3 className="text-title-lg break-all text-on-surface">{name}</h3> : null}
      <FiledLine filedOn={filedOn} checkedOn={figures.checkedOn} old={figures.old} />
      {uses.length > 1 ? (
        <SegmentedControl
          label={t('Kind of unit')}
          className="self-start"
          options={uses.map((u) => ({ value: u.use, label: t(USE_LABEL[u.use]) }))}
          value={use.use}
          onChange={setChosen}
        />
      ) : (
        <p className="text-title-sm text-on-surface">{t(USE_LABEL[use.use])}</p>
      )}
      <SalesGraphs key={use.use} use={use} filedOn={filedOn} level={name ? 'h4' : 'h3'} />
    </div>
  );
}

/** Agreements as filed with GujRERA, drawn for groups of units. Never a price or a forecast. */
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
    <ProjectSection id="rates" title={t('Bookings and rates over time')}>
      <p className="max-w-[60ch] text-body-md text-on-surface">
        {t(
          'Drawn from the booked units in the developer’s filing with GujRERA. None of these is an asking price.',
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
