import { useT } from '@/i18n/t';
import { formatInteger } from '@/lib/format';

/**
 * How much of a project is booked. The words carry the figures; the bar only pictures them, the
 * same way the floor drawing does: booked filled, not booked outlined.
 */
export function BookedBar({ booked, total }: { booked: number; total: number }) {
  const t = useT();
  const share = total ? Math.round((booked / total) * 100) : 0;
  return (
    <div className="flex min-w-0 flex-col gap-xs">
      <div
        aria-hidden="true"
        className="flex h-[10px] w-full overflow-hidden rounded-full border border-primary bg-surface-container-lowest"
      >
        <div className="bg-indigo" style={{ width: `${share}%` }} />
      </div>
      <p className="text-body-sm text-on-surface-variant tabular-nums">
        {t('{booked} of {total} booked', {
          booked: formatInteger(booked),
          total: formatInteger(total),
        })}
      </p>
    </div>
  );
}
