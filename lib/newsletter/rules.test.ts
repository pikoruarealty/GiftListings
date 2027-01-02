import { describe, expect, it } from 'vitest';
import { inSendingHours, isEnough, pick, verdict, type Candidates } from './rules';

const story = (n: number) => ({
  id: `n${n}`,
  title: `Story ${n}`,
  publisher: 'Paper',
  url: `https://paper.example/${n}`,
  date: '2027-01-01',
});

const none: Candidates = { projects: [], articles: [], events: [], news: [], rules: [] };

const building = {
  id: 'p1',
  name: 'Tower',
  slug: 'tower',
  developer: 'Developer',
  blockNo: 15,
  zoneNo: 1,
};

describe('what goes into the newsletter', () => {
  it('takes the newest headlines and passes the rest over for good', () => {
    const { content, covered } = pick({ ...none, news: [1, 2, 3, 4, 5, 6, 7, 8].map(story) });
    expect(content.news).toHaveLength(6);
    expect(content.news[0]).not.toHaveProperty('id');
    expect(covered).toHaveLength(8);
  });

  it('keeps articles, events and buildings it had no room for', () => {
    const article = (n: number) => ({ id: `a${n}`, title: 'A', summary: '', slug: `a-${n}` });
    const { covered, projectIds } = pick({
      ...none,
      articles: [1, 2, 3, 4].map(article),
      projects: [building],
    });
    expect(covered).toEqual(['a1', 'a2', 'a3']);
    expect(projectIds).toEqual(['p1']);
  });

  it('needs an article, a building or three headlines', () => {
    const of = (candidates: Partial<Candidates>) =>
      isEnough(pick({ ...none, ...candidates }).content);
    expect(of({})).toBe(false);
    expect(of({ news: [story(1), story(2)] })).toBe(false);
    expect(of({ news: [story(1), story(2)], rules: [story(3)] })).toBe(true);
    expect(of({ projects: [building] })).toBe(true);
  });
});

describe('when the newsletter goes', () => {
  const content = pick({ ...none, projects: [building] }).content;
  const ask = (change: Partial<Parameters<typeof verdict>[0]>) =>
    verdict({ content, lastOn: null, today: '2027-01-20', readers: 1, paused: false, ...change });

  it('goes when there is something new, readers, and a fortnight has passed', () => {
    expect(ask({}).send).toBe(true);
    expect(ask({ lastOn: '2027-01-06' }).send).toBe(true);
  });

  it('says why it waits', () => {
    expect(ask({ paused: true }).reason).toMatch(/Paused/);
    expect(ask({ readers: 0 }).reason).toMatch(/No one/);
    expect(ask({ lastOn: '2027-01-07' }).reason).toMatch(/no earlier than/);
    expect(ask({ content: pick(none).content }).reason).toMatch(/Not enough/);
  });

  it('is sent in the day, India time', () => {
    // 03:30 UTC is 9:00 in India; 13:30 UTC is 7 pm.
    expect(inSendingHours(new Date('2027-01-20T03:29:00Z'))).toBe(false);
    expect(inSendingHours(new Date('2027-01-20T03:30:00Z'))).toBe(true);
    expect(inSendingHours(new Date('2027-01-20T13:29:00Z'))).toBe(true);
    expect(inSendingHours(new Date('2027-01-20T13:30:00Z'))).toBe(false);
  });
});
