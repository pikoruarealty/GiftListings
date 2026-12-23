/** Reading admin form values. Input is still checked: a signed-in form can be wrong too. */

export class InputError extends Error {}

export function text(form: FormData, name: string, max = 200): string | null {
  return (
    String(form.get(name) ?? '')
      .trim()
      .slice(0, max) || null
  );
}

export function need(form: FormData, name: string, label: string, max = 200): string {
  const value = text(form, name, max);
  if (!value) throw new InputError(`${label} is needed.`);
  return value;
}

/** "1,25,00,000" and "" both read as expected: a whole or decimal number, or null. */
export function num(form: FormData, name: string, label: string): number | null {
  const raw = text(form, name)?.replaceAll(',', '');
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) throw new InputError(`${label} must be a number.`);
  return value;
}

export function int(form: FormData, name: string, label: string): number | null {
  const value = num(form, name, label);
  if (value != null && !Number.isInteger(value)) {
    throw new InputError(`${label} must be a whole number.`);
  }
  return value;
}

export function date(form: FormData, name: string, label: string): string | null {
  const value = text(form, name);
  if (value && (!/^\d{4}-\d\d-\d\d$/.test(value) || Number.isNaN(Date.parse(value)))) {
    throw new InputError(`${label} must be a date.`);
  }
  return value;
}

export function oneOf<T extends string>(
  form: FormData,
  name: string,
  allowed: readonly T[],
  label: string,
): T {
  const value = text(form, name) as T | null;
  if (!value || !allowed.includes(value)) throw new InputError(`Pick a ${label}.`);
  return value;
}

/** The ids of ticked boxes named "<prefix><id>": each box needs its own name. */
export function ticked(form: FormData, prefix: string): string[] {
  return [...form.keys()].filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length));
}

/** One entry a line, blank lines dropped. */
export function lines(form: FormData, name: string): string[] {
  return String(form.get(name) ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 100);
}

export interface SpecGroup {
  title: string;
  lines: string[];
}

/** Specifications as text: groups split by a blank line, the first line of each its title. */
export function parseSpecifications(value: string): SpecGroup[] {
  return value
    .replaceAll('\r\n', '\n')
    .split(/\n\s*\n/)
    .flatMap((block) => {
      const [title, ...rest] = block
        .split('\n')
        .map((line) => line.trim().replace(/^[-•]\s*/, ''))
        .filter(Boolean);
      return title && rest.length ? [{ title, lines: rest }] : [];
    });
}

export const specificationsText = (groups: SpecGroup[]): string =>
  groups.map((g) => [g.title, ...g.lines].join('\n')).join('\n\n');

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'project'
  );
}
