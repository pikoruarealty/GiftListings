/**
 * Whose word goes on the site with no one approving it (user, 2026-12-31): the government and the
 * bodies that run GIFT City. Their headlines may name taxes, which is what a circular is about.
 */
const OFFICIAL = ['gov.in', 'nic.in', 'rbi.org.in', 'giftgujarat.in', 'vibrantgujarat.com'];

export function isOfficial(url: string): boolean {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  return OFFICIAL.some((domain) => host === domain || host.endsWith(`.${domain}`));
}
