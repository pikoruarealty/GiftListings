export type Cell = string | number | null;

/** A cell starting like a formula is quoted as text: campaign tags come from anyone's link. */
const cell = (value: Cell): string => {
  if (value === null) return '';
  const text = String(value);
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const toCsv = (rows: Cell[][]): string =>
  rows.map((row) => row.map(cell).join(',')).join('\r\n');
