/** The usual spans the sliders cover. A figure outside them can still be typed. */
export const RANGE = {
  price: { min: 1_000_000, max: 100_000_000, step: 100_000 },
  loan: { min: 100_000, max: 50_000_000, step: 100_000 },
  savings: { min: 0, max: 50_000_000, step: 100_000 },
  income: { min: 25_000, max: 2_000_000, step: 5_000 },
  rent: { min: 5_000, max: 500_000, step: 1_000 },
  rate: { min: 3_000, max: 25_000, step: 100 },
  area: { min: 200, max: 10_000, step: 10 },
  interest: { min: 6, max: 15, step: 0.05 },
  years: { min: 1, max: 30, step: 1 },
  downPayment: { min: 10, max: 90, step: 5 },
  share: { min: 10, max: 70, step: 5 },
  yearly: { min: 0, max: 15, step: 0.5 },
  selling: { min: 0, max: 5, step: 0.5 },
};
