import { describe, expect, it } from 'vitest';
import { errorSummary, formatLogLine, maskPhone, redact, redactString } from './log';

describe('log redaction', () => {
  it('masks all but the last four digits of a phone number', () => {
    expect(maskPhone('+919876543210')).toBe('+91••••••3210');
    expect(maskPhone('9876543210')).toBe('••••••3210');
    expect(maskPhone('123')).toBe('[redacted]');
  });

  it('masks phone-like numbers inside free text', () => {
    const text = redactString('OTP failed for +91 98765 43210 just now');
    expect(text).not.toContain('98765');
    expect(text).toContain('3210');
  });

  it('leaves dates and counts alone', () => {
    expect(redactString('through 2026-09-30, 12345 rows')).toBe('through 2026-09-30, 12345 rows');
    expect((redact({ sessions: 4, sessionToken: 'x' }) as Record<string, unknown>).sessions).toBe(
      4,
    );
  });

  it('redacts by key name, however nested', () => {
    const out = redact({
      ok: 1,
      phoneNumber: '+919876543210',
      nested: { code: 'x', otpCode: '123456', apiKey: 'k', price: 1234567 },
      list: [{ token: 'abc' }],
    }) as {
      ok: number;
      phoneNumber: string;
      nested: { otpCode: string; apiKey: string; price: string };
      list: { token: string }[];
    };
    expect(out.ok).toBe(1);
    expect(out.phoneNumber).toBe('[redacted]');
    expect(out.nested.otpCode).toBe('[redacted]');
    expect(out.nested.apiKey).toBe('[redacted]');
    expect(out.nested.price).toBe('[redacted]');
    expect(out.list[0].token).toBe('[redacted]');
  });

  it('strips credentials from connection strings and bearer tokens', () => {
    expect(redactString('postgres://propcompare:hunter2@db:5432/propcompare')).not.toContain(
      'hunter2',
    );
    expect(redactString('Authorization: Bearer abc.def.ghi')).not.toContain('abc.def');
  });

  it("keeps an error's message but not its stack", () => {
    const line = formatLogLine('error', 'job_failed', {
      error: new Error('boom for +919876543210'),
    });
    expect(line).not.toContain('919876543210');
    expect(line).toContain('boom');
    expect(JSON.parse(line).level).toBe('error');
  });
});

describe('errorSummary (pre-launch audit F-07)', () => {
  // Drizzle's query error carries the SQL and every bound value in its message, so an
  // enquiry message, a stated budget or an email would reach the log on any failure.
  const queryError = () => {
    const pg = Object.assign(new Error('invalid input syntax for type uuid'), {
      code: '22P02',
    });
    return Object.assign(
      new Error(
        'Failed query: insert into "enquiries" ("message") values ($1)\nparams: call me on my office line, budget 45000000, me@example.com',
      ),
      { name: 'DrizzleQueryError', cause: pg },
    );
  };

  it("keeps the error's name and database code, never the query or its values", () => {
    const summary = errorSummary(queryError());
    expect(summary).toEqual({
      name: 'DrizzleQueryError',
      code: '22P02',
      message: 'Failed query (statement and values withheld)',
    });
    expect(JSON.stringify(summary)).not.toMatch(/45000000|example\.com|office/);
  });

  it('keeps an ordinary message, redacted', () => {
    expect(errorSummary(new Error('call +919825012345 now')).message).not.toContain('9825012345');
  });

  it('copes with something that is not an Error', () => {
    expect(errorSummary('text').name).toBe('NonError');
  });
});
