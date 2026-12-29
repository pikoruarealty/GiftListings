import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';

/** Said wherever unit figures show. */
export function UnitsNote() {
  const t = useT();
  return (
    <p className="max-w-[70ch] text-body-sm text-on-surface-variant">
      {t(
        'As the developer filed with GujRERA. Not booked is not an offer for sale, and resales do not show. This is not investment advice.',
      )}{' '}
      <Link
        href="/legal/disclaimer"
        className="text-primary underline underline-offset-4 hover:text-primary-hover"
      >
        {t('Disclaimer')}
      </Link>
    </p>
  );
}
