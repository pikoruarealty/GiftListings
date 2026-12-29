/**
 * An update in words, the same on the project page, in an email and on WhatsApp. `money` draws an
 * amount (the page shows it in the visitor's currency; messages in rupees).
 */
import type { AmountRange, FollowTopic, StageKey, UpdateData, UpdateKind } from '@/data/types';
import { formatDate, formatMonthYear } from '@/lib/format';
import type { T } from '@/i18n/t';
import { localWords } from '@/i18n/words';

export const STAGE_NAME: Record<StageKey, string> = {
  excavation: 'Excavation',
  plinth: 'Foundation',
  podium: 'Podium',
  stilt: 'Stilt floor',
  slabs: 'Floor slabs',
  internal: 'Walls and flooring inside',
  plumbing: 'Plumbing',
  plaster: 'Plaster',
  sanitary: 'Bathroom fittings',
  staircases: 'Staircases',
  external: 'Outer walls and facade',
  terrace: 'Terrace',
  lifts: 'Lifts',
  installations: 'Pumps, electrics and fittings',
};

/** The topic a follower ticks for each kind; a note reaches everyone. */
export const TOPIC_OF: Record<UpdateKind, FollowTopic | null> = {
  construction: 'construction',
  completion: 'construction',
  ready: 'construction',
  price: 'price',
  rent: 'rent',
  lease: 'rent',
  note: null,
};

export const wanted = (kind: UpdateKind, topics: FollowTopic[]) => {
  const topic = TOPIC_OF[kind];
  return topic === null || topics.includes(topic);
};

export interface UpdateText {
  title: string;
  /** One sentence or two; a note's own words. */
  body: string;
}

export function describeUpdate(
  data: UpdateData,
  t: T,
  money: (amountInr: number) => string,
): UpdateText {
  const day = (date: string) => localWords(formatDate(date), t) ?? date;
  const amounts = (range: AmountRange) =>
    range.minInr === range.maxInr
      ? money(range.minInr)
      : `${money(range.minInr)} – ${money(range.maxInr)}`;

  switch (data.kind) {
    case 'construction': {
      const { percent, previousPercent } = data;
      const title = t('Construction update');
      if (percent === null) return { title, body: t('New site photos.') };
      if (percent >= 100) return { title, body: t('Construction is complete (100%).') };
      return {
        title,
        body:
          previousPercent !== null && Math.round(previousPercent) < Math.round(percent)
            ? t('{percent}% built, up from {previous}%.', {
                percent: Math.round(percent),
                previous: Math.round(previousPercent),
              })
            : t('{percent}% built.', { percent: Math.round(percent) }),
      };
    }
    case 'completion':
      return {
        title: t('Completion date changed'),
        body: data.from
          ? t('Now expected {to}, earlier {from}.', { to: day(data.to), from: day(data.from) })
          : t('Now expected {to}.', { to: day(data.to) }),
      };
    case 'ready':
      return { title: t('Ready to move'), body: t('It is now listed as ready to move.') };
    case 'price':
      return {
        title: t(data.from ? 'Price changed' : 'Price listed'),
        body: data.from
          ? t('Now {now}, earlier {earlier}.', {
              now: amounts(data.to),
              earlier: amounts(data.from),
            })
          : t('Price: {price}.', { price: amounts(data.to) }),
      };
    case 'rent':
    case 'lease': {
      const changed = !!data.from;
      return {
        title: t(
          data.kind === 'rent'
            ? changed
              ? 'Rent changed'
              : 'Now offered on rent'
            : changed
              ? 'Lease amount changed'
              : 'Now offered on lease',
        ),
        body: t('{amount} / month', { amount: amounts(data.to) }),
      };
    }
    case 'note':
      return { title: data.title, body: data.body };
  }
}

/** "Figures for October 2026", for the history list. */
export const monthName = (month: string, t: T) =>
  localWords(formatMonthYear(`${month}-01`), t) ?? month;
