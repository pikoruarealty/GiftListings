/**
 * Structured, redacted logging for server code that wants a log line of its own
 * (`docs/production-readiness.md`: no log line may carry a phone number, a one-time
 * code, an exact price, a token or a secret).
 *
 * One JSON object per line on stdout (info, warn) or stderr (error), so the host's
 * log collector can parse it. Redaction is by field name AND by value shape, so a
 * secret that arrives under an unexpected key, or inside an error message, is
 * still masked.
 */

export type LogLevel = 'info' | 'warn' | 'error';

const SENSITIVE_KEY =
  /phone|otp|passcode|password|secret|token|authorization|cookie|api[-_]?key|private[-_]?key|price|budget|session[-_]?(token|id|cookie)|credential|dsn/i;

const REDACTED = '[redacted]';

/** A phone-like run of digits (optionally with +, spaces, dashes or brackets). */
const PHONE_LIKE = /(?<![\w.])\+?\d[\d\s().-]{8,16}\d(?![\w.])/g;
const BEARER = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const URL_CREDENTIALS = /(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/@:]+:[^\s/@]+@/gi;

/** `+919876543210` becomes `+91••••••3210`: enough to recognise, not to dial. */
export const maskPhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return REDACTED;
  const keep = digits.slice(-4);
  const prefix = phone.trim().startsWith('+') ? `+${digits.slice(0, 2)}` : '';
  return `${prefix}${'•'.repeat(Math.max(digits.length - 4 - (prefix ? 2 : 0), 2))}${keep}`;
};

/** A calendar date or timestamp prefix looks like a long digit run but is not a number to hide. */
const DATE_LIKE = /^\d{4}-\d{2}-\d{2}/;

export const redactString = (value: string): string =>
  value
    .replace(URL_CREDENTIALS, `$1${REDACTED}@`)
    .replace(BEARER, `Bearer ${REDACTED}`)
    .replace(PHONE_LIKE, (match) => {
      const digits = match.replace(/\D/g, '').length;
      // A phone number has at least ten digits; a date never counts as one.
      if (digits < 10 || DATE_LIKE.test(match)) return match;
      return maskPhone(match);
    });

export const redact = (value: unknown, depth = 0): unknown => {
  if (depth > 6) return REDACTED;
  if (typeof value === 'string') return redactString(value);
  if (value instanceof Error) {
    return { name: value.name, message: redactString(value.message) };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY.test(key) ? REDACTED : redact(item, depth + 1);
    }
    return out;
  }
  return value;
};

export const formatLogLine = (
  level: LogLevel,
  event: string,
  fields: Record<string, unknown> = {},
  now: Date = new Date(),
): string =>
  JSON.stringify({
    time: now.toISOString(),
    level,
    event,
    ...(redact(fields) as Record<string, unknown>),
  });

export const log = (level: LogLevel, event: string, fields: Record<string, unknown> = {}): void => {
  const line = formatLogLine(level, event, fields);
  if (level === 'error') console.error(line);
  else console.log(line);
};

const FAILED_QUERY = /^Failed query:/;

/**
 * What may be logged about a thrown error: its name, a database error code when there
 * is one, and its message only when the message cannot carry data. A Drizzle query
 * error's message is the SQL and every bound value (an enquiry message, a review, a
 * stated budget, an email), so it is replaced (pre-launch audit F-07). Never log the
 * error object itself: its `cause`, `query` and `params` carry the same values.
 */
export const errorSummary = (error: unknown): { name: string; code?: string; message: string } => {
  if (!(error instanceof Error)) return { name: 'NonError', message: '' };
  const withCode = (value: unknown): string | undefined => {
    const code = (value as { code?: unknown } | null)?.code;
    return typeof code === 'string' ? code.slice(0, 20) : undefined;
  };
  const code = withCode(error) ?? withCode(error.cause);
  const message = FAILED_QUERY.test(error.message)
    ? 'Failed query (statement and values withheld)'
    : redactString(error.message).slice(0, 300);
  return { name: error.name, ...(code ? { code } : {}), message };
};
