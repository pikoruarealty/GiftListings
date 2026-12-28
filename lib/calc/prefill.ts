/** What a calculator already knows when opened from a project's page. */
import type { ProjectDetail } from '@/data/types';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import { chargeRows } from './project-charges';

export function prefillFrom(
  slug: string,
  project: ProjectDetail,
  unitId?: string,
): { values?: Record<string, string>; rows?: Record<string, string>[] } {
  const units = project.configurations;
  const unit = units.find((u) => u.id === unitId) ?? units[0];
  const text = (n: number | null | undefined) => (n == null ? '' : String(Math.round(n)));
  const home = unit ? MODE_UNIT_KINDS.residential.includes(unit.unitKind) : true;
  const stage = project.stage === 'ready_to_move' ? 'ready' : 'under';

  if (slug === 'price-sheet') {
    return {
      values: {
        type: home ? 'home' : 'commercial',
        stage,
        rate: text(unit?.ratePerSqftInr),
        area: text(unit?.superBuiltUpAreaSqft ?? unit?.carpetAreaSqft),
        carpet: unit?.areaIsCarpet ? text(unit.carpetAreaSqft) : '',
      },
      ...(project.charges.length ? { rows: chargeRows(project.charges) } : {}),
    };
  }
  if (slug === 'buy-or-rent') {
    return {
      values: {
        price: text(unit?.priceMinInr),
        rent: text(unit?.rentMinInr),
      },
    };
  }
  if (slug === 'payment-schedule') {
    const plan = project.paymentPlans[0];
    return {
      values: { price: text(unit?.priceMinInr) },
      ...(plan?.installments.length
        ? {
            rows: plan.installments.map((i) => ({
              label: i.milestone,
              percent: String(i.percent),
            })),
          }
        : {}),
    };
  }
  return {};
}
