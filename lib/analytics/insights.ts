/**
 * A few plain sentences about what the figures show, each with where to look for the visitors
 * behind it (ported from PropCompare). Rule-built from the same numbers as the tables.
 */
import type { Dashboard } from './dashboard';
import { duration, percent } from './format';

export interface Insight {
  text: string;
  /** A visitors list narrowed to what the sentence is about, or null. */
  query: string | null;
}

const MAX = 5;
const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`;
const people = (n: number) => `${n} ${n === 1 ? 'visitor' : 'visitors'}`;

export function insightsOf(data: Dashboard, name: (slug: string) => string): Insight[] {
  const found: Insight[] = [];

  // Where most stop: the biggest fall between one step and the next.
  let worst = -1;
  data.funnel.forEach((step, i) => {
    if (step.stopped >= 2 && (worst < 0 || step.stopped > data.funnel[worst]!.stopped)) worst = i;
  });
  if (worst >= 0) {
    const step = data.funnel[worst]!;
    found.push({
      text: `The biggest fall is after “${step.label}”: ${people(step.stopped)} went no further.`,
      query: `stopped=${step.key}`,
    });
  }

  const top = data.projects[0];
  if (top && top.views >= 2) {
    found.push({
      text: `${name(top.slug)} is viewed most (${times(top.views)})${
        top.medianSeconds ? `, for a median of ${duration(top.medianSeconds)}` : ''
      }.`,
      query: `project=${top.slug}`,
    });
  }

  const unasked = data.projects.find((p) => p.views >= 5 && !p.sent);
  if (unasked) {
    found.push({
      text: `${name(unasked.slug)} was opened ${times(unasked.views)} and nobody has sent a request for it.`,
      query: `project=${unasked.slug}`,
    });
  }

  if (data.codeNotSent >= 2) {
    found.push({
      text: `${data.codeNotSent} visits asked for a one-time code and sent nothing.`,
      query: 'stopped=form',
    });
  }

  const source = data.sources[0];
  if (source && data.overview.visitors >= 3) {
    found.push({
      text: `${percent(source.visitors, data.overview.visitors)} of visitors came from ${source.key}.`,
      query: `source=${encodeURIComponent(source.key)}`,
    });
  }

  const phone = data.devices.find((d) => d.key === 'phone');
  if (phone && data.overview.visitors >= 3) {
    found.push({
      text: `${percent(phone.visitors, data.overview.visitors)} of visitors use a phone.`,
      query: 'device=phone',
    });
  }

  return found.slice(0, MAX);
}
