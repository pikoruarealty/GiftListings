/**
 * GujRERA's registration certificate (Form C) by its document id. The regulator
 * serves it as a download; `/api/v1/rera/certificate/{uid}` passes it through to
 * open in the browser's PDF viewer instead (owner, 2026-10-15).
 */
const ORIGIN = 'https://gujrera.gujarat.gov.in';

/** A certificate's document id: letters and digits only (as `gujrera.ts` reads it). */
export const CERTIFICATE_UID = /^[A-Za-z0-9]{16,200}$/;

export const certificateSourceUrl = (uid: string): string => `${ORIGIN}/vdms/download/${uid}`;

/** Where a reader opens the certificate: through our viewer route when the stored
 * link is GujRERA's certificate path, else the stored link as it is. */
export const certificateViewUrl = (certificateUrl: string): string => {
  const match = /^https:\/\/gujrera\.gujarat\.gov\.in\/vdms\/download\/([A-Za-z0-9]{16,200})$/.exec(
    certificateUrl,
  );
  return match ? `/api/v1/rera/certificate/${match[1]}` : certificateUrl;
};
