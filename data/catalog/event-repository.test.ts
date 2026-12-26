import { describe, expect, it } from 'vitest';
import { mockCatalog } from '../mock/catalog';
import type { GiftEvent } from '../types';
import { createEventRepository } from './event-repository';

const event = (id: string, startsOn: string, endsOn: string): GiftEvent => ({
  id,
  title: id,
  summary: '',
  startsOn,
  endsOn,
  venue: null,
  organiser: null,
  url: null,
  sourceName: 'test',
  sourceUrl: null,
  checkedOn: '2026-12-26',
});

describe('events', () => {
  const events = createEventRepository(async () => ({
    ...mockCatalog,
    events: [
      event('later', '2027-02-01', '2027-02-02'),
      event('over', '2026-12-01', '2026-12-25'),
      event('running', '2026-12-25', '2026-12-26'),
    ],
  }));

  it('lists what is running or to come, the soonest first', async () => {
    const list = await events.listUpcoming('2026-12-26');
    expect(list.map((e) => e.id)).toEqual(['running', 'later']);
  });
});
