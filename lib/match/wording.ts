/** A project's answer to a search, in words: what fits, and what differs. */
import { formatArea, formatDistanceKm, formatInr, formatMonthYear } from '@/lib/format';
import { STAGE_LABEL, UNIT_KIND_LABEL } from '@/lib/rules';
import type { AreaUnit, FloorAreaBasis, MatchPoint, OfferMode } from '@/data/types';
import { english, type Values } from '@/i18n/key';
import { localPlace, localWords } from '@/i18n/words';
import { FEATURES } from './features';
import { HANDOVERS } from './handover';

/** A translator; code with no visitor's language writes English. */
type T = (text: string, values?: Values) => string;

export const NOT_OFFERED: Record<OfferMode, string> = {
  buy: 'Not for sale',
  rent: 'Not for rent',
  lease: 'Not for lease',
};

const PART_LINE: Record<FloorAreaBasis, string> = {
  carpet: 'The whole floor is {size}. We can ask the owner about part of it',
  built_up: 'The whole floor is {size} built-up. We can ask the owner about part of it',
  super_built_up: 'The whole floor is {size} super built-up. We can ask the owner about part of it',
  not_stated:
    'The whole floor is {size}, not stated as carpet area. We can ask the owner about part of it',
};

export interface MatchWording {
  /** What was asked and is there. */
  fits: string[];
  /** What was asked and is not, or is not known. */
  differs: string[];
}

export function matchWording(
  points: MatchPoint[],
  t: T = english,
  money: (amountInr: number) => string = formatInr,
  unit: AreaUnit = 'sqft',
): MatchWording {
  const fits: string[] = [];
  const differs: string[] = [];
  const homes = (list: number[]) => `${list.join(', ')} BHK`;

  for (const p of points) {
    switch (p.ask) {
      case 'offer':
        if (p.met === false) differs.push(t(NOT_OFFERED[p.offer]));
        if (p.met === null) differs.push(t('Unit types not listed'));
        break;
      case 'bedrooms':
        if (p.met) fits.push(homes(p.wanted.filter((b) => p.have.includes(b))));
        else if (p.met === false && p.have.length) {
          differs.push(t('{have}, not {wanted}', { have: homes(p.have), wanted: homes(p.wanted) }));
        } else differs.push(t('Bedrooms not listed'));
        break;
      case 'kind': {
        const names = p.wanted.map((k) => t(UNIT_KIND_LABEL[k])).join(', ');
        if (p.met) fits.push(names);
        else differs.push(t('{what}: not listed', { what: names }));
        break;
      }
      case 'budget':
        if (p.met) fits.push(t('Within your budget'));
        else if (p.met === null) differs.push(t('Price on request: may not fit your budget'));
        else if (p.fromInr != null) {
          const amount = money(p.fromInr);
          differs.push(
            t('Outside your budget: from {amount}', {
              amount: p.monthly ? t('{amount} / month', { amount }) : amount,
            }),
          );
        }
        break;
      case 'area': {
        const size = (sqft: number) => ({ size: localWords(formatArea(sqft, unit), t) });
        const most = Math.max(p.largestSqft ?? 0, p.floorSqft ?? 0);
        const fit = p.fit;
        if (fit?.kind === 'space') fits.push(t('Size fits'));
        else if (fit?.kind === 'units') {
          fits.push(t('{size} across units on one floor', size(fit.sqft)));
        } else if (fit?.kind === 'floors') {
          fits.push(
            fit.floors === 1
              ? t('The whole floor is {size}', size(fit.sqft))
              : t('{count} whole floors come to {size}', { count: fit.floors, ...size(fit.sqft) }),
          );
        } else if (fit?.kind === 'part') {
          // A question for the owner: never said to be offered or free.
          differs.push(t(PART_LINE[fit.basis], size(fit.floorSqft)));
        } else if (fit?.kind === 'larger') {
          differs.push(t('Smallest space {size}, more than you asked', size(fit.sqft)));
        } else if (p.wantedSqft && most && most < p.wantedSqft) {
          const onFloor = most === p.floorSqft && most !== p.largestSqft;
          differs.push(
            t(onFloor ? 'Largest floor adds up to {size}' : 'Largest unit {size}', size(most)),
          );
        } else if (p.fromSqft) differs.push(t('Sizes from {size}', size(p.fromSqft)));
        else differs.push(t('Sizes not listed'));
        break;
      }
      case 'handover':
        if (p.met) fits.push(t(HANDOVERS[p.wanted]));
        else if (p.met === false) differs.push(p.have.map((h) => t(HANDOVERS[h])).join(', '));
        else differs.push(t('Handover not stated'));
        break;
      case 'stage':
        (p.met ? fits : differs).push(t(STAGE_LABEL[p.stage]));
        break;
      case 'block':
        (p.met ? fits : differs).push(localPlace(p.block, t));
        break;
      case 'developer':
        if (!p.met) differs.push(t('By {name}', { name: p.developer }));
        break;
      case 'zone':
        if (!p.met) {
          differs.push(
            p.zone === 'unknown'
              ? t('Zone not confirmed')
              : t('In the {zone} zone', { zone: p.zone.toUpperCase() }),
          );
        }
        break;
      case 'possession':
        if (p.met === false) {
          const date = localWords(formatMonthYear(p.date), t) ?? '';
          differs.push(t('Possession {date}', { date }));
        }
        if (p.met === null) differs.push(t('Possession date not listed'));
        break;
      case 'amenity':
      case 'feature': {
        const what = t(p.ask === 'amenity' ? p.name : FEATURES[p.feature]);
        if (p.met) fits.push(what);
        else if (p.met === false) differs.push(t('{what}: not listed', { what }));
        else differs.push(t('Amenities not listed'));
        break;
      }
      case 'metro': {
        if (p.km == null) {
          differs.push(t('Metro distance not known'));
          break;
        }
        const distance = localWords(formatDistanceKm(p.km), t);
        (p.met ? fits : differs).push(t('{distance} from metro', { distance }));
        break;
      }
      case 'rera':
        if (!p.met) differs.push(t('Not on RERA'));
        break;
      case 'photos':
        if (!p.met) differs.push(t('No photos yet'));
        break;
    }
  }
  return { fits: [...new Set(fits)], differs: [...new Set(differs)] };
}
