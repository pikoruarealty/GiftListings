import { describe, expect, it } from 'vitest';
import { readSteps, stepsTotal } from './payment-steps';

describe('payment plan steps', () => {
  it('adds percentages without rounding noise', () => {
    expect(stepsTotal(['33.3', '33.3', '33.4'])).toBe(100);
    expect(stepsTotal(['10', '', 'x'])).toBe(10);
  });

  it('keeps complete rows in order and drops empty ones', () => {
    expect(readSteps(['10', '', '90'], ['Booking', '', 'Possession'], ['', '', 'on keys'])).toEqual(
      {
        steps: [
          { percent: 10, milestone: 'Booking', dueNote: null },
          { percent: 90, milestone: 'Possession', dueNote: 'on keys' },
        ],
      },
    );
  });

  it.each([
    [['50'], ['Booking'], 'add up to 50%'],
    [['60', '60'], ['A', 'B'], 'add up to 120%'],
    [[''], [''], 'add up to 0%'],
    [['100'], [''], 'say what'],
    [['abc'], ['Booking'], 'percent above 0'],
    [['-10', '110'], ['A', 'B'], 'percent above 0'],
  ])('refuses %j %j', (percents, milestones, message) => {
    expect(readSteps(percents, milestones, [])).toEqual({
      error: expect.stringContaining(message),
    });
  });
});
