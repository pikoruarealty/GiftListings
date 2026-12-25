/** A payment plan's steps as the admin types them. Shared by the form's running total and the server. */

export interface PaymentStep {
  percent: number;
  milestone: string;
  dueNote: string | null;
}

/** Percentages added up, to two decimals; what is not a number counts as nothing. */
export function stepsTotal(percents: (string | number)[]): number {
  const sum = percents.reduce<number>((total, p) => total + (Number(p) || 0), 0);
  return Math.round(sum * 100) / 100;
}

/**
 * The steps from the form's three lists, row by row. Empty rows are dropped. Answers with what
 * is wrong, in words for the screen, unless every step is complete and they add up to 100.
 */
export function readSteps(
  percents: string[],
  milestones: string[],
  notes: string[],
): { steps: PaymentStep[] } | { error: string } {
  const rows = percents.map((percent, i) => ({
    percent: percent.trim(),
    milestone: (milestones[i] ?? '').trim().slice(0, 160),
    note: (notes[i] ?? '').trim().slice(0, 160),
  }));
  const steps: PaymentStep[] = [];
  for (const [i, row] of rows.entries()) {
    if (!row.percent && !row.milestone && !row.note) continue;
    const percent = Number(row.percent);
    if (!row.percent || !Number.isFinite(percent) || percent <= 0 || percent > 100) {
      return { error: `Step ${i + 1}: give a percent above 0, up to 100.` };
    }
    if (!row.milestone) return { error: `Step ${i + 1}: say what the payment is for.` };
    steps.push({ percent, milestone: row.milestone, dueNote: row.note || null });
  }
  const total = stepsTotal(steps.map((s) => s.percent));
  if (total !== 100) return { error: `The steps add up to ${total}%. They must reach 100%.` };
  return { steps };
}
