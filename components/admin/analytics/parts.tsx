'use client';

/** The shapes the Analytics screens are drawn from. */
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export function Part({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <VStack gap={3}>
      <VStack gap={1}>
        <Heading level={2}>{title}</Heading>
        {note ? <Text color="secondary">{note}</Text> : null}
      </VStack>
      {children}
    </VStack>
  );
}

export function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text color="secondary">{label}</Text>
        <Heading level={2}>{value}</Heading>
        {note ? <Text type="supporting">{note}</Text> : null}
      </VStack>
    </Card>
  );
}

export interface Column {
  header: string;
  value: string | number;
}

export interface FigureRow {
  id: string;
  label: string;
  href?: string;
  columns: Column[];
}

/**
 * A table where there is room, the same figures as a list on a phone. `narrow` is always the
 * list: a table in a column of the page runs into its neighbour.
 */
export function Figures({
  head,
  rows,
  empty,
  narrow,
}: {
  head: string;
  rows: FigureRow[];
  empty: string;
  narrow?: boolean;
}) {
  if (!rows.length) return <Text color="secondary">{empty}</Text>;
  const columns = rows[0]!.columns.map((c) => c.header);
  const label = (r: FigureRow) =>
    r.href ? <Link href={r.href}>{r.label}</Link> : <Text>{r.label}</Text>;
  return (
    <>
      <div className={narrow ? undefined : 'lg:hidden'}>
        <List hasDividers>
          {rows.map((r) => (
            <ListItem
              key={r.id}
              // In the label, which wraps: a description is cut to one line.
              label={
                <VStack gap={0}>
                  {label(r)}
                  <Text type="supporting">
                    {r.columns.map((c) => `${c.header} ${c.value}`).join(' · ')}
                  </Text>
                </VStack>
              }
            />
          ))}
        </List>
      </div>
      <div className={narrow ? 'hidden' : 'max-lg:hidden'}>
        <Table
          data={rows.map((r) => ({
            id: r.id,
            row: r,
            ...Object.fromEntries(r.columns.map((c, i) => [`c${i}`, c.value])),
          }))}
          idKey="id"
          columns={[
            {
              key: 'row',
              header: head,
              renderCell: (r: Record<string, unknown>) => label(r.row as FigureRow),
            },
            ...columns.map((header, i) => ({ key: `c${i}`, header })),
          ]}
          emptyState={<EmptyState title={empty} />}
        />
      </div>
    </>
  );
}

/** One bar per value, the tallest the full height. Each names itself on hover and to a reader. */
export function Columns({
  values,
  names,
  unit,
  every = 1,
}: {
  values: number[];
  names: string[];
  unit: string;
  /** Label one column in this many. */
  every?: number;
}) {
  const most = Math.max(1, ...values);
  return (
    <ol className="flex h-[160px] items-end gap-[2px]">
      {values.map((value, i) => (
        <li
          key={names[i]}
          title={`${names[i]}: ${value} ${unit}`}
          className="flex h-full min-w-0 flex-1 flex-col justify-end gap-xs"
        >
          <span className="sr-only">
            {names[i]}: {value} {unit}
          </span>
          <span
            aria-hidden="true"
            className="min-h-[2px] rounded-t-sm bg-primary"
            style={{ height: `${(value / most) * 100}%` }}
          />
          <span aria-hidden="true" className="h-4 overflow-visible text-[11px] whitespace-nowrap">
            {i % every === 0 ? names[i] : ''}
          </span>
        </li>
      ))}
    </ol>
  );
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Day by hour: darker means more visits. */
export function WeekHeat({ cells }: { cells: number[][] }) {
  const most = Math.max(1, ...cells.flat());
  return (
    <table className="w-full table-fixed border-separate border-spacing-[2px]">
      <caption className="sr-only">Visits by day of week and hour, India time</caption>
      <tbody>
        {cells.map((hours, day) => (
          <tr key={WEEKDAYS[day]}>
            <th scope="row" className="w-10 text-left text-[11px] font-normal">
              {WEEKDAYS[day]}
            </th>
            {hours.map((n, hour) => (
              <td
                key={hour}
                title={`${WEEKDAYS[day]} ${hour}:00: ${n} visits`}
                className="h-5 rounded-[2px] bg-surface-container-high p-0"
              >
                <span
                  aria-hidden="true"
                  className="block size-full rounded-[2px] bg-primary"
                  style={{ opacity: n / most }}
                />
                <span className="sr-only">
                  {hour}:00, {n}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
