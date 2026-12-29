import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { useT } from '@/i18n/t';

/** Said wherever unit figures show. */
export function UnitsNote() {
  const t = useT();
  return (
    <DisclaimerLine
      text={t(
        'As the developer filed with GujRERA. Not booked is not an offer for sale, and resales do not show. This is not investment advice.',
      )}
    />
  );
}
