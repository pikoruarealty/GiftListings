import { describe, expect, it } from 'vitest';
import { publishProblems, reraProblem, type ReraFacts } from './publish';

const facts = (over: Partial<ReraFacts> = {}): ReraFacts => ({
  registrations: 0,
  exemption: null,
  stage: 'ready_to_move',
  offers: [['lease']],
  ...over,
});

describe('publishing rules', () => {
  it('needs a registration or a reason', () => {
    expect(reraProblem(facts())).toMatch('RERA registration');
    expect(reraProblem(facts({ registrations: 1, stage: 'under_construction' }))).toBeNull();
  });

  it('holds the project to its reason', () => {
    const completed = facts({ exemption: 'completed_building', offers: [['buy', 'lease']] });
    expect(reraProblem(completed)).toBeNull();
    expect(reraProblem({ ...completed, stage: 'under_construction' })).toMatch('Ready to move');

    const lease = facts({ exemption: 'lease_only', stage: 'under_construction' });
    expect(reraProblem(lease)).toBeNull();
    expect(reraProblem({ ...lease, offers: [['lease'], ['buy', 'lease']] })).toMatch('to buy');
  });

  it('lists everything missing', () => {
    expect(publishProblems({ ...facts({ offers: [] }), overview: '' })).toHaveLength(3);
    expect(publishProblems({ ...facts({ registrations: 1 }), overview: 'A tower.' })).toEqual([]);
  });
});
