import { TriangleAlert } from 'lucide-react';
import { BookedBar } from '@/components/inventory/booked-bar';
import { ProjectLink } from '@/components/ui/project-link';
import type { InventoryRow, Mode } from '@/data/types';
import { useT } from '@/i18n/t';
import { localPlace, localWords } from '@/i18n/words';
import { formatDate, formatInteger } from '@/lib/format';
import type { Shortlist, ShortlistKey } from '@/lib/insights';
import { STAGE_LABEL } from '@/lib/rules';

/** A group's name and rule on the left, its projects beside it (`LinkSection`'s shape). */
function Group({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mt-10 grid gap-md lg:mt-14 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12"
    >
      <div>
        <h2 id={id} className="text-headline-md text-on-surface">
          {title}
        </h2>
        {note ? <p className="mt-xs text-body-md text-on-surface-variant">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** `brief` leaves out the developer and place, already said higher up. */
function Name({ row, mode, brief }: { row: InventoryRow; mode: Mode; brief?: boolean }) {
  const t = useT();
  const { project } = row;
  return (
    <div className="min-w-0">
      <h3 className="text-title-lg text-on-surface">
        <ProjectLink
          slug={project.slug}
          mode={mode}
          className="inline-flex min-h-[44px] items-center hover:text-primary hover:underline"
        >
          {project.name}
        </ProjectLink>
      </h3>
      {brief ? null : (
        <p className="text-body-sm text-on-surface-variant">
          {project.developer.name} · {localPlace(project.block.name, t)} ·{' '}
          {t(STAGE_LABEL[project.stage])}
        </p>
      )}
    </div>
  );
}

const useDate = () => {
  const t = useT();
  return (day: string) => localWords(formatDate(day), t) ?? '';
};

/** Why a project is on a list, in figures, with the filing they come from. */
function Reason({ list, row }: { list: ShortlistKey; row: InventoryRow }) {
  const t = useT();
  const date = useDate();
  const values = {
    count: formatInteger(row.notBooked),
    booked: formatInteger(row.booked),
    total: formatInteger(row.total),
  };
  return (
    <p className="text-title-md text-on-surface tabular-nums md:pt-[10px]">
      {list === 'mostly_booked'
        ? t('{booked} of {total} booked', values)
        : t('{count} of {total} units not booked', values)}
      <span className="block text-body-sm font-normal text-on-surface-variant">
        {t('Filed {date}', { date: date(row.filedOn) })}
      </span>
    </p>
  );
}

const ROWS = 'border-t border-outline-variant';
const ROW = 'grid gap-sm border-b border-outline-variant py-lg md:grid-cols-2 md:gap-xl';
const BRIEF =
  'grid gap-xs border-b border-outline-variant py-md md:grid-cols-2 md:items-center md:gap-xl';

export function Shortlists({ lists, mode }: { lists: Shortlist[]; mode: Mode }) {
  const t = useT();
  return lists.map((list) => (
    <Group key={list.key} id={list.key} title={t(list.title)} note={t(list.rule)}>
      <ul className={ROWS}>
        {list.rows.map((row) => (
          <li key={row.project.id} className={ROW}>
            <Name row={row} mode={mode} />
            <Reason list={list.key} row={row} />
          </li>
        ))}
      </ul>
    </Group>
  ));
}

/** Every project's booked share, by name. Old filings are kept apart and said to be old. */
export function BookingList({ rows, mode }: { rows: InventoryRow[]; mode: Mode }) {
  const t = useT();
  const date = useDate();
  const list = (items: InventoryRow[]) => (
    <ul className={ROWS}>
      {items.map((row) => (
        <li key={row.project.id} className={BRIEF}>
          <Name row={row} mode={mode} brief />
          <div className="flex min-w-0 flex-col gap-xs">
            <BookedBar booked={row.booked} total={row.total} />
            <p className="text-body-sm text-on-surface-variant">
              {t('Filed {date}', { date: date(row.filedOn) })}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
  const old = rows.filter((r) => r.old);
  const current = rows.filter((r) => !r.old);

  return (
    <Group id="booked" title={t('How much is booked')}>
      <div className="flex min-w-0 flex-col gap-xl">
        {current.length ? list(current) : null}
        {old.length ? (
          <div>
            <p className="mb-sm flex items-start gap-xs text-body-sm text-on-caution-container">
              <TriangleAlert className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
              {t('These filings are over a year old: bookings may have changed since.')}
            </p>
            {list(old)}
          </div>
        ) : null}
      </div>
    </Group>
  );
}
