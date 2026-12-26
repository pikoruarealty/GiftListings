/** What buying a unit comes to: the developer's price and charges, then the government's. */
import type { CalcRates } from '@/lib/config/calc-rates';

export type ChargeBasis = 'sqft' | 'percent' | 'fixed';
/** 'unit': taxed as the unit is. 'service': billed apart, at the service rate. */
export type ChargeTax = 'unit' | 'service' | 'none';

export interface Charge {
  label: string;
  basis: ChargeBasis;
  /** Rupees per sq ft, percent of the basic price, or rupees. Null: not known, so not counted. */
  amount: number | null;
  tax: ChargeTax;
  /** Part of the price written in the sale agreement, which duty and TDS are charged on. */
  inAgreement: boolean;
}

export interface Purchase {
  ratePerSqft: number;
  areaSqft: number;
  /** Decides the lower GST rate on an affordable home; unknown means the usual rate. */
  carpetSqft: number | null;
  commercial: boolean;
  underConstruction: boolean;
  /** A shop or office in a mostly residential project. */
  shopInHomes: boolean;
  womanBuyer: boolean;
  charges: Charge[];
}

export interface PriceSheet {
  basic: number;
  charges: (Charge & { inr: number })[];
  /** Charges with no figure. */
  unpriced: string[];
  agreementValue: number;
  /** Paid to the developer, before GST. */
  toDeveloper: number;
  gstPct: number;
  gstOnUnit: number;
  gstOnServices: number;
  stampDuty: number;
  registrationPct: number;
  registration: number;
  total: number;
  /** Kept back from the price, not added to it. */
  tds: number;
}

const rupees = (n: number) => Math.round(n);

export function priceSheet(buy: Purchase, rates: CalcRates): PriceSheet {
  const basic = rupees(buy.ratePerSqft * buy.areaSqft);
  const charges = buy.charges.flatMap((c) =>
    c.amount
      ? [
          {
            ...c,
            inr: rupees(
              c.basis === 'sqft'
                ? c.amount * buy.areaSqft
                : c.basis === 'percent'
                  ? (basic * c.amount) / 100
                  : c.amount,
            ),
          },
        ]
      : [],
  );
  const sum = (keep: (c: (typeof charges)[number]) => boolean) =>
    charges.filter(keep).reduce((total, c) => total + c.inr, 0);
  const agreementValue = basic + sum((c) => c.inAgreement);
  const toDeveloper = basic + sum(() => true);

  const affordable =
    buy.carpetSqft != null &&
    buy.carpetSqft <= rates.affordableMaxCarpetSqft &&
    agreementValue <= rates.affordableMaxInr;
  // A finished building, with its completion certificate, carries no GST.
  const gstPct = !buy.underConstruction
    ? 0
    : buy.commercial
      ? buy.shopInHomes
        ? rates.gstShopInHomesPct
        : rates.gstCommercialPct
      : affordable
        ? rates.gstAffordablePct
        : rates.gstHomePct;
  const gstOnUnit = rupees(((basic + sum((c) => c.tax === 'unit')) * gstPct) / 100);
  const gstOnServices = rupees((sum((c) => c.tax === 'service') * rates.gstOtherPct) / 100);

  const stampDuty = rupees((agreementValue * rates.stampDutyPct) / 100);
  const registrationPct = buy.womanBuyer ? rates.womanRegistrationPct : rates.registrationPct;
  const registration = rupees((agreementValue * registrationPct) / 100);
  return {
    basic,
    charges,
    unpriced: buy.charges.filter((c) => !c.amount && c.label).map((c) => c.label),
    agreementValue,
    toDeveloper,
    gstPct,
    gstOnUnit,
    gstOnServices,
    stampDuty,
    registrationPct,
    registration,
    total: toDeveloper + gstOnUnit + gstOnServices + stampDuty + registration,
    tds: agreementValue >= rates.tdsFromInr ? rupees((agreementValue * rates.tdsPct) / 100) : 0,
  };
}
