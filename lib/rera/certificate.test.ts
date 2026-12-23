import { describe, expect, it } from 'vitest';
import { certificateViewUrl, CERTIFICATE_UID } from './certificate';

describe('opening the RERA certificate in the browser', () => {
  it("routes GujRERA's certificate download through the viewer route", () => {
    expect(
      certificateViewUrl('https://gujrera.gujarat.gov.in/vdms/download/abcDEF1234567890'),
    ).toBe('/api/v1/rera/certificate/abcDEF1234567890');
  });

  it('leaves any other link as it is, and accepts only letters and digits as an id', () => {
    expect(certificateViewUrl('https://example.com/cert.pdf')).toBe('https://example.com/cert.pdf');
    expect(CERTIFICATE_UID.test('abcDEF1234567890')).toBe(true);
    expect(CERTIFICATE_UID.test('../../etc/passwd0000')).toBe(false);
  });
});
