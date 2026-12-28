/** One shape for every calculator: what it asks, and what it answers. */
import type { CalcRates, RateGroup } from '@/lib/config/calc-rates';
import type { Values } from '@/i18n/key';

/** A line of English, translated on screen; `values` fill its {places}. */
export type Words = string | { text: string; values: Values };

export type Value =
  { inr: number } | { pct: number } | { count: number } | { sqft: number } | { words: Words };

export interface Row {
  label: Words;
  cells: Value[];
  note?: Words;
  strong?: boolean;
}

export interface Table {
  title: string;
  columns?: string[];
  rows: Row[];
}

export interface Result {
  headline?: { label: string; value: Value };
  tables: Table[];
  /** What the figure leaves out. */
  excluded?: Words[];
  notes?: Words[];
}

export interface Option {
  value: string;
  label: string;
}

export type Unit = 'percent' | 'sqft' | 'perSqft' | 'monthly' | 'months' | 'years';

export interface Field {
  key: string;
  label: string;
  /** 'switch' answers 'yes' or 'no'; 'choice' is two or three options side by side. */
  kind: 'money' | 'number' | 'choice' | 'switch';
  initial?: string;
  hint?: Words;
  options?: Option[];
  optional?: boolean;
  showIf?: (input: Input) => boolean;
  /** Shown in the box, so the label need not say it. */
  unit?: Unit;
  /** The usual range, for a slider under the box. */
  slider?: { min: number; max: number; step: number };
  /** A small whole number set by minus and plus. */
  stepper?: { min: number; max: number };
}

/** Rows the visitor adds to: developer charges, payment stages. */
export interface ListSpec {
  key: string;
  title: string;
  addLabel: string;
  /** Heads the columns marked `more`. */
  moreLabel?: string;
  columns: {
    key: string;
    label: string;
    kind: 'text' | 'number' | 'choice' | 'switch';
    options?: Option[];
    /** Rarely changed: shown only when asked for. */
    more?: boolean;
    /** May depend on the row, e.g. ₹ per sq ft or percent. */
    unit?: (row: Record<string, string>) => Unit | undefined;
  }[];
  initial: Record<string, string>[];
  /** What a row added by the visitor starts as. */
  blank: Record<string, string>;
}

export interface Input {
  values: Record<string, string>;
  rows: Record<string, string>[];
}

export interface Calculator {
  slug: string;
  title: string;
  /** One line under the title and on the index. */
  about: string;
  group: 'buy' | 'loan' | 'rent' | 'tools';
  fields: (rates: CalcRates) => Field[];
  list?: ListSpec;
  /** Null until enough has been entered. */
  compute: (input: Input, rates: CalcRates) => Result | null;
  /** Whose figures the answer rests on. */
  sources: RateGroup[];
}

/** "1,25,00,000" as typed; null when empty or not a number. */
export function amount(value: string | undefined): number | null {
  const raw = value?.replaceAll(',', '').replaceAll('₹', '').trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
