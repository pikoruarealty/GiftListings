import { describe, expect, it } from 'vitest';
import { adProblem, adSizeOf, adState } from './ads';

const ad = {
  advertiser: 'A Furniture Shop',
  caption: 'Desks for new offices',
  alt: 'A desk',
  url: 'https://shop.example/desks',
  places: ['news' as const],
  startsOn: '2027-01-10',
  endsOn: '2027-01-20',
};

describe('a sponsored banner', () => {
  it('shows only while it is on, within its dates', () => {
    const on = { ...ad, active: true };
    expect(adState(on, '2027-01-09')).toBe('later');
    expect(adState(on, '2027-01-10')).toBe('running');
    expect(adState(on, '2027-01-20')).toBe('running');
    expect(adState(on, '2027-01-21')).toBe('ended');
    expect(adState({ ...on, active: false }, '2027-01-15')).toBe('off');
  });

  it('is known by its picture’s shape', () => {
    expect(adSizeOf({ width: 1200, height: 400 })).toBe('wide');
    expect(adSizeOf({ width: 1200, height: 200 })).toBe('strip');
    expect(adSizeOf({ width: 800, height: 800 })).toBe('square');
    expect(adSizeOf({ width: 600, height: 1200 })).toBe('tall');
  });

  it('needs a safe link, a place, dates in order and wording the site publishes', () => {
    expect(adProblem(ad)).toBeNull();
    expect(adProblem({ ...ad, url: 'http://shop.example' })).toMatch(/https/);
    expect(adProblem({ ...ad, url: 'javascript:alert(1)' })).toMatch(/https/);
    expect(adProblem({ ...ad, places: [] })).toMatch(/where/);
    expect(adProblem({ ...ad, endsOn: '2027-01-01' })).toMatch(/ends before/);
    expect(adProblem({ ...ad, caption: '12% yield' })).toMatch(/never publishes/);
  });
});
