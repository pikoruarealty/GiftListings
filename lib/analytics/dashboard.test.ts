import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';
import { change, dashboardOf, demandBy } from './dashboard';
import { insightsOf } from './insights';
import { journeyOf, listVisitors, type StoredEvent } from './visitors';

const event = (minute: number, who: string, over: Partial<StoredEvent> = {}): StoredEvent => ({
  at: new Date(Date.UTC(2026, 11, 30, 10, minute)),
  visitor: who,
  visit: `visit-${who}`,
  name: 'view',
  screen: 'home',
  item: null,
  action: null,
  seconds: null,
  source: null,
  device: 'phone',
  ...over,
});
const project = { screen: 'project', item: 'regalia' } as const;
const range = { from: new Date('2026-12-28T10:00:00Z'), to: new Date('2026-12-30T12:00:00Z') };

const events = [
  // Looks, saves, opens a form, sends it.
  event(1, 'a', { source: 'google.com' }),
  event(2, 'a', project),
  event(3, 'a', { ...project, name: 'time', seconds: 90 }),
  event(4, 'a', { ...project, name: 'click', action: 'save' }),
  event(5, 'a', { ...project, name: 'form', action: 'quotation' }),
  event(6, 'a', { ...project, name: 'code' }),
  event(7, 'a', { ...project, name: 'sent', action: 'quotation' }),
  // Asks for a code and gives up.
  event(1, 'b', project),
  event(2, 'b', { ...project, name: 'time', seconds: 30 }),
  event(3, 'b', { ...project, name: 'form' }),
  event(4, 'b', { ...project, name: 'code' }),
  // Looks around and leaves from the search.
  event(1, 'c', { device: 'computer' }),
  event(2, 'c', { screen: 'search', device: 'computer' }),
  // Time alone is the tail of an earlier visit, not a visit.
  event(50, 'd', { ...project, name: 'time', seconds: 5 }),
];
const data = dashboardOf(events, range);

describe('dashboardOf', () => {
  it('counts visitors, visits and median times', () => {
    expect(data.overview).toMatchObject({
      visitors: 3,
      visits: 3,
      projectViews: 2,
      sent: 1,
      medianVisitSeconds: 60,
      medianProjectSeconds: 60,
    });
  });

  it('counts each step within the one before, and who stopped there', () => {
    expect(data.funnel.map((s) => [s.visitors, s.stopped])).toEqual([
      [3, 1],
      [2, 0],
      [2, 0],
      [2, 1],
      [1, 0],
    ]);
    expect(data.codeNotSent).toBe(1);
    expect(data.leftOn).toEqual([
      { key: 'project', visits: 1 },
      { key: 'search', visits: 1 },
    ]);
  });

  it('counts projects, taps and where visitors came from', () => {
    expect(data.projects).toMatchObject([
      { slug: 'regalia', views: 2, visitors: 2, medianSeconds: 60, saves: 1, forms: 2, sent: 1 },
    ]);
    expect(data.taps).toEqual([{ action: 'save', taps: 1, visitors: 1 }]);
    expect(data.sources).toEqual([
      { key: 'direct or not known', visitors: 2, sent: 0 },
      { key: 'google.com', visitors: 1, sent: 1 },
    ]);
  });

  it('keeps every day of the period and each visit in its India hour', () => {
    expect(data.days.map((d) => d.day)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30']);
    expect(data.days[2]).toMatchObject({ visitors: 3, visits: 3, sent: 1 });
    expect(data.hours[15]).toBe(3);
  });

  it('groups projects for demand', () => {
    expect(demandBy(events, () => 'Sobha')).toEqual([
      { key: 'Sobha', visitors: 2, sent: 1, projects: 1 },
    ]);
  });

  it('says what stands out', () => {
    const lines = insightsOf(data, () => 'Regalia').map((i) => i.text);
    expect(lines).toContain('Regalia is viewed most (2 times), for a median of 1m 00s.');
    expect(change(4, 2)).toBe('up 100% on the period before');
  });
});

describe('visitors', () => {
  it('narrows the list by how far they got and what they looked at', () => {
    expect(listVisitors(events).map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(listVisitors(events, { stopped: 'form' }).map((r) => r.id)).toEqual(['b']);
    expect(listVisitors(events, { project: 'regalia', reached: 'sent' })).toMatchObject([
      { id: 'a', seconds: 90, taps: 1, viewed: ['regalia'] },
    ]);
  });

  it('tells one visitor’s history in words', () => {
    const told = journeyOf(events, 'a', () => 'Regalia')!.visits[0]!.events.map((e) => e.text);
    expect(told).toContain('Spent 1m 30s on Regalia');
    expect(told).toContain('Tapped “Save” on Regalia');
    expect(told).toContain('Sent a request (Request quotation) for Regalia');
    expect(journeyOf(events, 'nobody', (s) => s)).toBeNull();
  });
});

describe('toCsv', () => {
  it('keeps a campaign tag from being read as a formula', () => {
    expect(toCsv([['=1+1', 'a,b', 3, null]])).toBe('\'=1+1,"a,b",3,');
  });
});
