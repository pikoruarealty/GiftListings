/** Every calculator, in the order the index shows them. */
import { areaCalc } from './area';
import { priceSheetCalc, scheduleCalc, taxesCalc } from './buying';
import { affordCalc, emiCalc, prepayCalc } from './money';
import { buyOrRentCalc, rentCostCalc, rentalReturnCalc } from './renting';
import type { Calculator } from './types';

export const CALCULATORS: Calculator[] = [
  priceSheetCalc,
  taxesCalc,
  scheduleCalc,
  emiCalc,
  affordCalc,
  prepayCalc,
  buyOrRentCalc,
  rentCostCalc,
  rentalReturnCalc,
  areaCalc,
];

export const CALCULATOR_GROUPS: Record<Calculator['group'], string> = {
  buy: 'Price and taxes',
  loan: 'Home loan',
  rent: 'Rent and return',
  tools: 'Tools',
};

export const calculatorBySlug = (slug: string) => CALCULATORS.find((c) => c.slug === slug);
