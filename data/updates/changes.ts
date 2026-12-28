/**
 * What a publish changed that a follower would want to hear: the price, rent or lease, the
 * completion date, the building becoming ready. Each is drafted for a person to publish.
 */
import { todayInIndia } from '@/lib/dates';
import type { LiveCopy } from '../db/live';
import * as store from '../db/updates';
import type { AmountRange, UpdateData } from '../types';

type Unit = LiveCopy['configurations'][number];

function span(amounts: [number, number][]): AmountRange | null {
  return amounts.length
    ? {
        minInr: Math.min(...amounts.map((a) => a[0])),
        maxInr: Math.max(...amounts.map((a) => a[1])),
      }
    : null;
}

const saleRange = (units: Unit[]) =>
  span(
    units.flatMap((u): [number, number][] =>
      u.offerModes.includes('buy') && !u.priceOnRequest && u.priceMinInr != null
        ? [[u.priceMinInr, u.priceMaxInr ?? u.priceMinInr]]
        : [],
    ),
  );

const monthlyRange = (units: Unit[], offer: 'rent' | 'lease') =>
  span(
    units.flatMap((u): [number, number][] =>
      u.offerModes.includes(offer) && u.rentMinInr != null
        ? [[u.rentMinInr, u.rentMaxInr ?? u.rentMinInr]]
        : [],
    ),
  );

const same = (a: AmountRange | null, b: AmountRange | null) =>
  a?.minInr === b?.minInr && a?.maxInr === b?.maxInr;

export function publishedChanges(before: LiveCopy, after: LiveCopy): UpdateData[] {
  const changes: UpdateData[] = [];
  const ranges = [
    ['price', saleRange],
    ['rent', (units: Unit[]) => monthlyRange(units, 'rent')],
    ['lease', (units: Unit[]) => monthlyRange(units, 'lease')],
  ] as const;
  for (const [kind, of] of ranges) {
    const [from, to] = [of(before.configurations), of(after.configurations)];
    // A price taken down is not news to send.
    if (to && !same(from, to)) changes.push({ kind, from, to });
  }
  const [was, now] = [before.project, after.project];
  if (now.possessionDate && was.possessionDate && now.possessionDate !== was.possessionDate) {
    changes.push({ kind: 'completion', from: was.possessionDate, to: now.possessionDate });
  }
  if (now.stage === 'ready_to_move' && was.stage !== 'ready_to_move') {
    changes.push({ kind: 'ready' });
  }
  return changes;
}

export async function draftPublishedChanges(projectId: string, before: LiveCopy, after: LiveCopy) {
  for (const data of publishedChanges(before, after)) {
    await store.saveDraft({ projectId, data, asOf: todayInIndia() });
  }
}
