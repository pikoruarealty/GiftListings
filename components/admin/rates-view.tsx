'use client';

import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Link } from '@astryxdesign/core/Link';
import { VStack } from '@astryxdesign/core/VStack';
import { saveRatesAction } from '@/data/admin/rate-actions';
import type { CalcRates, RateGroup, RateKey } from '@/lib/config/calc-rates';
import { ActionForm, DateField, Field } from './form';

const GROUPS: { group: RateGroup; title: string; fields: [RateKey, string][] }[] = [
  {
    group: 'duty',
    title: 'Stamp duty and registration',
    fields: [
      ['stampDutyPct', 'Stamp duty (%)'],
      ['registrationPct', 'Registration fee (%)'],
      ['womanRegistrationPct', 'Registration in a woman’s name alone (%)'],
    ],
  },
  {
    group: 'gst',
    title: 'GST on units under construction',
    fields: [
      ['gstAffordablePct', 'Affordable home (%)'],
      ['gstHomePct', 'Other home (%)'],
      ['affordableMaxInr', 'Affordable up to price (₹)'],
      ['affordableMaxCarpetSqft', 'Affordable up to carpet (sq ft)'],
      ['gstCommercialPct', 'Office or shop (%)'],
      ['gstShopInHomesPct', 'Shop in a residential project (%)'],
      ['gstOtherPct', 'Services billed apart (%)'],
    ],
  },
  {
    group: 'tds',
    title: 'TDS on a purchase',
    fields: [
      ['tdsPct', 'TDS (%)'],
      ['tdsFromInr', 'From a price of (₹)'],
    ],
  },
  {
    group: 'loan',
    title: 'Home loans',
    fields: [
      ['ltvSmallPct', 'Lent on the smallest loans (%)'],
      ['ltvSmallUptoInr', 'Smallest loans up to (₹)'],
      ['ltvMidPct', 'Lent on middle loans (%)'],
      ['ltvMidUptoInr', 'Middle loans up to (₹)'],
      ['ltvLargePct', 'Lent above that (%)'],
      ['interestPct', 'Starting interest rate (%)'],
      ['loanYears', 'Starting loan years'],
    ],
  },
  {
    group: 'rent',
    title: 'GST on rent',
    fields: [['gstCommercialRentPct', 'Commercial rent (%)']],
  },
];

export function RatesView({ rates }: { rates: CalcRates }) {
  return (
    <ActionForm action={saveRatesAction} submit="Save rates">
      {GROUPS.map(({ group, title, fields }) => (
        <VStack key={group} gap={3}>
          <Heading level={2}>{title}</Heading>
          <Grid columns={{ minWidth: 220 }} gap={3}>
            {fields.map(([key, label]) => (
              <Field
                key={key}
                label={label}
                name={key}
                defaultValue={rates[key]}
                inputMode="decimal"
                required
              />
            ))}
          </Grid>
          <Grid columns={{ minWidth: 220 }} gap={3}>
            <Field
              label="Source"
              name={`${group}.name`}
              defaultValue={rates.sources[group].name}
              required
            />
            <Field
              label="Source's address"
              name={`${group}.url`}
              type="url"
              defaultValue={rates.sources[group].url}
              required
            />
            <DateField
              label="Checked on"
              name={`${group}.checkedOn`}
              defaultValue={rates.sources[group].checkedOn}
            />
          </Grid>
          <Link href={rates.sources[group].url} isExternalLink>
            Open the source
          </Link>
        </VStack>
      ))}
    </ActionForm>
  );
}
