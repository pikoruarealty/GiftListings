/**
 * Site visit hours, India time.
 * MOCK-DATA: assumed hours, to be confirmed by PIKORUA.
 */
export const VISIT_HOURS = {
  /** First and last slot, as minutes after midnight. */
  openMin: 10 * 60,
  closeMin: 18 * 60,
  stepMin: 30,
  /** A slot must be at least this far from now. */
  noticeMin: 60,
  daysAhead: 14,
  /** 0 = Sunday. Days with no visits. */
  closedWeekdays: [] as number[],
};
