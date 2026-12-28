/** A developer's charges on a project, as entered in the admin, and as the price sheet reads them. */
import type { ProjectCharge } from '@/data/types';
import type { ChargeBasis, ChargeTax } from './price';

export const BASIS_LABEL: Record<ChargeBasis, string> = {
  sqft: '₹ per sq ft',
  fixed: '₹ in all',
  percent: '% of basic price',
};

export const TAX_LABEL: Record<ChargeTax, string> = {
  unit: 'As on the unit',
  service: 'At the service rate',
  none: 'No GST',
};

/** As the price sheet's rows. A charge with no figure stays, and is listed as not counted. */
export const chargeRows = (charges: ProjectCharge[]): Record<string, string>[] =>
  charges.map((c) => ({
    label: c.label,
    basis: c.basis,
    amount: c.amount == null ? '' : String(c.amount),
    tax: c.tax,
    agreement: c.inAgreement ? 'yes' : 'no',
  }));
