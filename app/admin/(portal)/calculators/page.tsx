import { Page } from '@/components/admin/page';
import { RatesView } from '@/components/admin/rates-view';
import { requireAdmin } from '@/data/auth/session';
import { getCalcRates } from '@/data/calc-rates';

export const metadata = { title: 'Calculator rates' };

export default async function CalculatorRatesPage() {
  await requireAdmin();
  return (
    <Page
      title="Calculator rates"
      lead="The government rates the calculators use. A change shows on the site at once."
    >
      <RatesView rates={await getCalcRates()} />
    </Page>
  );
}
