/**
 * The GIFT City guide: terms and rules in plain words, each with where it comes from and the day
 * that source was read. The assistant answers from this and from the published listings only.
 * See docs/gift-city.md before changing a fact. Never add a duty, return or ownership claim; tax
 * explainers (`tax.ts`) name no rate and wait for a professional's review.
 *
 * MOCK-DATA: the Hindi and Gujarati are to be read by a native speaker before launch.
 */
import { BUSINESS } from './business';
import { BUYING } from './buying';
import { CITY } from './city';
import { INVESTORS } from './investors';
import { REFERENCE } from './reference';
import { RUNNING } from './running';
import { TAX } from './tax';
import type { GuideEntry, GuideGroup, Words } from './types';

export type { GuideEntry, GuideGroup, GuideSource, Words } from './types';
export { parseBody, type Block } from './parse';

export const GUIDE_GROUPS: Record<GuideGroup, Words> = {
  city: { en: 'The city', hi: 'शहर', gu: 'શહેર' },
  business: { en: 'Doing business', hi: 'कारोबार', gu: 'ધંધો' },
  buying: { en: 'Buying and leasing', hi: 'ख़रीद और लीज़', gu: 'ખરીદી અને લીઝ' },
  investors: {
    en: 'NRI and international investors',
    hi: 'NRI और विदेशी निवेशक',
    gu: 'NRI અને વિદેશી રોકાણકારો',
  },
  tax: { en: 'Tax and regulation', hi: 'कर और नियम', gu: 'કર અને નિયમો' },
  running: { en: 'Services and charges', hi: 'सेवाएँ और शुल्क', gu: 'સેવાઓ અને શુલ્ક' },
  reference: { en: 'Questions and terms', hi: 'सवाल और शब्दावली', gu: 'પ્રશ્નો અને શબ્દાવલિ' },
};

export const GUIDE: GuideEntry[] = [
  ...CITY,
  ...BUSINESS,
  ...BUYING,
  ...INVESTORS,
  ...TAX,
  ...RUNNING,
  ...REFERENCE,
];

/** What a visitor may read: an explainer still waiting for review stays off the live site. */
export const visibleGuide = (live = process.env.NODE_ENV === 'production'): GuideEntry[] =>
  live ? GUIDE.filter((entry) => entry.review !== 'needed') : GUIDE;
