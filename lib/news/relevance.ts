/** What is about GIFT City, and what may be announcing an event there. */

/** Not the bare word "gift", and not a bank's "IFSC code". */
const ABOUT = [
  /\bGIFT[\s-]*(City|IFSC|SEZ|Nifty)\b/i,
  /\bIFSCA\b/,
  /\bGIFTCL\b/,
  /\bInternational Financial Services Cent(re|er)s? Authority\b/i,
  /\bGujarat International Finance Tec/i,
];

export const aboutGiftCity = (text: string): boolean => ABOUT.some((p) => p.test(text));

const EVENT =
  /\b(summit|conference|conclave|expo|exhibition|forum|seminar|symposium|hackathon|festival|marathon|webinar|roadshow|workshop|convention|meetup)s?\b/i;

export const mayBeEvent = (text: string): boolean => EVENT.test(text);
