import { describe, expect, it } from 'vitest';
import type { ConstructionReading } from '@/data/types';
import {
  blocksOf,
  changesSince,
  createProgressSource,
  historyOf,
  lastFiling,
  percentOf,
} from './progress';

const UID_A = 'A'.repeat(50);
const UID_B = 'B'.repeat(50);
const UID_PAPER = 'P'.repeat(50);

/** Shaped like a filing, with nothing real in it. */
const form = {
  progressReport: 42.55,
  engineerName: 'Someone',
  formOneAList: [
    {
      blockName: 'A',
      blockProgress: 40.04,
      noOfFloors: 30,
      excavationWrokDone: '100',
      plinthWorkDone: '54',
      slabsWorkDone: '61.29',
      externalDetail: 'NA',
      plumbingWorkDone: '0',
      plumbingProposedFlag: false,
      photoDocList: [
        { photoExternalUId: UID_A, photoExternalRemarks: 'Front', photoApprovalsUId: UID_PAPER },
        { fhotoUId: 'C'.repeat(50), photoName: '8023_325581_250925_150036.jpg' },
      ],
    },
  ],
};

const reading = (patch: Partial<ConstructionReading> = {}): ConstructionReading => ({
  quarter: 'Q-3',
  periodEndsOn: '2026-09-30',
  filedOn: '2026-10-05',
  percent: 40,
  blocks: [{ name: 'A', percent: 40, floors: 30, stages: [{ key: 'slabs', percent: 50 }] }],
  history: [],
  completionDate: '2030-12-31',
  ...patch,
});

describe('GujRERA progress', () => {
  it('reads percentages filed as numbers or text, and nothing else', () => {
    expect([percentOf('61.29'), percentOf(0), percentOf(100.4), percentOf('NA')]).toEqual([
      61.3,
      0,
      null,
      null,
    ]);
  });

  it('keeps each stage that is filed and proposed', () => {
    expect(blocksOf(form)).toEqual([
      {
        name: 'A',
        percent: 40,
        floors: 30,
        stages: [
          { key: 'excavation', percent: 100 },
          { key: 'plinth', percent: 54 },
          { key: 'slabs', percent: 61.3 },
        ],
      },
    ]);
  });

  it('takes the last filing sent in, not the quarters still to come', () => {
    const row = (quarterName: string, endDate: string, submittedOn: string | null) => ({
      quarterName,
      endDate: `${endDate}T23:59:59`,
      submittedOn: submittedOn && `${submittedOn}T10:00:00`,
      status: submittedOn ? 'SUBMITTED' : 'INACTIVE',
    });
    const rows = [
      row('Q-14', '2026-03-31', '2026-04-06'),
      row('Q-24', '2028-09-30', null),
      row('Q-E', '2028-12-31', '2026-06-30'),
      row('BWA-1', '2026-09-29', '2026-08-28'),
    ];
    expect(lastFiling(rows, new Date('2026-12-28'))).toEqual({
      quarter: 'Q-E',
      periodEndsOn: null,
      filedOn: '2026-06-30',
    });
    expect(lastFiling(rows.slice(0, 2), new Date('2026-12-28'))).toMatchObject({
      quarter: 'Q-14',
      periodEndsOn: '2026-03-31',
    });
  });

  it('puts the history in order, with the final filing in the month it was sent', () => {
    const rows = [
      { qtr_name: 'January 2029', project_progress: 100 },
      { qtr_name: 'October 2026', project_progress: 10.48 },
      { qtr_name: 'July 2024', project_progress: 0.11 },
    ];
    expect(historyOf(rows, new Date('2026-12-28'))).toEqual([
      { month: '2024-07', percent: 0.1 },
      { month: '2026-10', percent: 10.5 },
    ]);
    expect(historyOf(rows, new Date('2026-12-28'), '2026-11-02').at(-1)).toEqual({
      month: '2026-11',
      percent: 100,
    });
  });

  it('reads a filing and its photos, leaving out the papers', async () => {
    const replies: [RegExp, unknown][] = [
      [/get-qtr-form-details/, { formOneId: 7 }],
      [/byformone-id/, form],
      [
        /getprojectqtrs/,
        [
          {
            quarterName: 'Q-2',
            endDate: '2026-09-30T23:59:59',
            submittedOn: '2026-10-05T10:00:00',
            status: 'SUBMITTED',
          },
        ],
      ],
      [/getproject-details/, { projectDetail: { completionDate: '2031-04-30T00:00:00' } }],
      [/get-project-progress/, []],
      [/photos-by-name/, { photoList: [UID_B, ''] }],
    ];
    const source = createProgressSource(async (url) => {
      const data = replies.find(([path]) => path.test(url))![1];
      return new Response(JSON.stringify({ data }));
    }, 0);
    const found = await source.read('123');
    expect(found.photos).toEqual([
      { uid: UID_A, caption: 'Front' },
      { uid: 'C'.repeat(50), caption: null },
      { uid: UID_B, caption: null },
    ]);
    expect(found.reading).toMatchObject({
      quarter: 'Q-2',
      percent: 42.6,
      completionDate: '2031-04-30',
    });
    expect(JSON.stringify(found)).not.toContain('Someone');
  });

  it('calls news only what moved', () => {
    const before = reading();
    expect(changesSince(null, before, 0)).toEqual({ construction: true, completion: null });
    expect(changesSince(before, reading({ percent: 40.5 }), 0).construction).toBe(false);
    expect(changesSince(before, reading({ percent: 42 }), 0).construction).toBe(true);
    expect(changesSince(before, before, 1).construction).toBe(true);
    const slabs = reading({
      blocks: [{ name: 'A', percent: 40, floors: 30, stages: [{ key: 'slabs', percent: 58 }] }],
    });
    expect(changesSince(before, slabs, 0).construction).toBe(true);
    expect(changesSince(before, reading({ completionDate: '2031-06-30' }), 0).completion).toEqual({
      from: '2030-12-31',
      to: '2031-06-30',
    });
  });
});
