import { describe, expect, it } from 'vitest';
import { browsingStats, type StatsEvent } from './browsing-stats';

const event = (minute: number, visit: string, over: Partial<StatsEvent> = {}): StatsEvent => ({
  at: new Date(Date.UTC(2026, 11, 30, 10, minute)),
  visitor: `person-${visit}`,
  visit,
  name: 'view',
  screen: 'home',
  item: null,
  source: null,
  device: 'phone',
  ...over,
});
const project = { screen: 'project', item: 'regalia' } as const;

describe('browsingStats', () => {
  const stats = browsingStats([
    // Looks, opens a form, sends it.
    event(1, 'a', { source: 'google.com' }),
    event(2, 'a', project),
    event(3, 'a', { ...project, name: 'form' }),
    event(4, 'a', { ...project, name: 'code' }),
    event(5, 'a', { ...project, name: 'sent' }),
    // Asks for a code and gives up.
    event(1, 'b', project),
    event(2, 'b', { ...project, name: 'form' }),
    event(3, 'b', { ...project, name: 'code' }),
    // Looks around and leaves from the search.
    event(1, 'c', { device: 'computer' }),
    event(2, 'c', { screen: 'search', device: 'computer' }),
  ]);

  it('counts each step within the one before', () => {
    expect(stats.funnel.map((s) => s.visits)).toEqual([3, 2, 2, 1]);
    expect(stats.codeNotSent).toBe(1);
  });

  it('says where those who sent nothing left from', () => {
    expect(stats.leftOn).toEqual([
      { key: 'project', visits: 1 },
      { key: 'search', visits: 1 },
    ]);
  });

  it('counts each project', () => {
    expect(stats.projects).toEqual([{ slug: 'regalia', views: 2, visitors: 2, forms: 2, sent: 1 }]);
  });

  it('counts where visits came from and on what', () => {
    expect(stats.sources).toEqual([
      { key: 'direct or not known', visits: 2 },
      { key: 'google.com', visits: 1 },
    ]);
    expect(stats.devices).toEqual([
      { key: 'phone', visits: 2 },
      { key: 'computer', visits: 1 },
    ]);
  });
});
