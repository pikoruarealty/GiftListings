/**
 * Reads a sentence like "3 bhk near metro under 1.5 cr with pool" into filters, by fixed rules.
 * English, Hindi, Gujarati, and Hindi or Gujarati typed in English letters. Each rule takes the
 * words it explains; whatever is left is reported, so a caller can tell how much was understood.
 */
import { LANDMARKS } from '@/lib/config/gift-city';
import { areaToSqft, type AreaUnit } from '@/lib/units/measurements';
import type { Mode, OfferMode, Place, Stage, UnitKind } from '@/data/types';
import type { Feature } from './features';

/** The names a sentence can point at, from what is published. */
export interface Vocabulary {
  blocks: { slug: string; blockNo: number }[];
  developers: { slug: string; name: string }[];
  projects: string[];
}

export interface Understood {
  mode?: Mode;
  offer?: OfferMode;
  kinds: UnitKind[];
  bedrooms: number[];
  minPriceInr?: number;
  maxPriceInr?: number;
  minAreaSqft?: number;
  maxAreaSqft?: number;
  stages: Stage[];
  blockSlugs: string[];
  developerSlug?: string;
  zone?: 'sez' | 'dta';
  maxMetroKm?: number;
  possessionYear?: number;
  features: Feature[];
  reraOnly: boolean;
  /** A well-known place asked to be near to. */
  near?: Place;
  /** A project named in full. */
  projectName?: string;
  /** Words no rule explains. */
  rest: string[];
  /** Phrases turned down ("no pool"), which no filter can express. */
  skipped: string[];
}

const LETTER = '\\p{L}\\p{M}\\p{N}';
const START = `(?<![${LETTER}])`;
const END = `(?![${LETTER}])`;

/** One spelling for what people type many ways: no nukta, Latin digits, no grouping commas. */
export function normalise(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[\u093C\u0ABC]/g, '')
      .replace(/\u0901/g, '\u0902')
      .replace(/\u0A81/g, '\u0A82')
      .toLowerCase()
      .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
      .replace(/[\u0AE6-\u0AEF]/g, (d) => String(d.charCodeAt(0) - 0x0ae6))
      .replace(/(\d),(?=\d)/g, '$1')
      .replace(/₹|\binr\b|\brs\b\.?/g, ' ')
      .replace(/[^\p{L}\p{M}\p{N}.+\-/]+/gu, ' ')
      .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
      // "3bhk" and "block41" are two words each.
      .replace(/(\d)(?=\p{L})/gu, '$1 ')
      .replace(/([\p{L}\p{M}])(?=\d)/gu, '$1 ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A group matching any of the words, longest first; a space in a word matches any run. */
function any(words: string[]): string {
  const spelled = words.map((w) => escape(normalise(w) || w).replace(/ /g, '\\s+'));
  return `(?:${[...new Set(spelled)].sort((a, b) => b.length - a.length).join('|')})`;
}

const rule = (source: string) => new RegExp(source, 'gu');
const word = (words: string[]) => rule(`${START}${any(words)}${END}`);

/** The sentence, consumed rule by rule. */
class Sentence {
  constructor(public text: string) {}

  /** Calls `found` for each match and removes it, unless `found` turns it down. */
  take(pattern: RegExp, found: (match: RegExpMatchArray) => void | false = () => {}): boolean {
    let hit = false;
    this.text = this.text.replace(pattern, (...args) => {
      const groups = args.slice(0, -2) as string[];
      if (found(groups as unknown as RegExpMatchArray) === false) return args[0] as string;
      hit = true;
      return ' | ';
    });
    return hit;
  }

  has(words: string[]): boolean {
    return this.take(word(words));
  }
}

// ---------------------------------------------------------------- numbers and units

const NUMBERS: [number, string[]][] = [
  [1, ['one', 'ek', 'एक', 'એક']],
  [2, ['two', 'do', 'be', 'दो', 'બે']],
  [3, ['three', 'teen', 'tran', 'तीन', 'ત્રણ']],
  [4, ['four', 'char', 'chaar', 'चार', 'ચાર']],
  [5, ['five', 'paanch', 'panch', 'पांच', 'પાંચ']],
  [1.5, ['dedh', 'dhed', 'dodh', 'डेढ', 'દોઢ']],
  [2.5, ['dhai', 'adhai', 'adhi', 'ढाई', 'અઢી']],
];
const MODIFIERS: [number, string[]][] = [
  [0.25, ['sava', 'sawa', 'सवा', 'સવા']],
  [0.5, ['sadhe', 'saade', 'sade', 'sada', 'साढे', 'સાડા']],
  [-0.25, ['paune', 'pauna', 'pona', 'पौने', 'પોણા']],
];

const CRORE = ['cr', 'crs', 'crore', 'crores', 'karod', 'karor', 'करोड', 'કરોડ'];
const LAKH = ['lakh', 'lakhs', 'lac', 'lacs', 'l', 'लाख', 'લાખ'];
const THOUSAND = ['k', 'thousand', 'hazar', 'hajar', 'हजार', 'હજાર'];
const BHK = [
  'bhk',
  'bedroom',
  'bedrooms',
  'bed room',
  'bed rooms',
  'beds',
  'bed',
  'बीएचके',
  'बी एच के',
  'बेडरूम',
  'બીએચકે',
  'બી એચ કે',
  'બેડરૂમ',
];
const UNIT_AHEAD = `(?=\\s*${any([...CRORE, ...LAKH, ...THOUSAND, ...BHK])}${END})`;

/** "dedh crore" and "sadhe 3 bhk" as digits, only where a unit follows. */
function spelledNumbers(text: string): string {
  const valueOf = (spelled: string) =>
    NUMBERS.find(([, words]) => words.map(normalise).includes(spelled))?.[0] ?? Number(spelled);
  const all = any(NUMBERS.flatMap(([, words]) => words));
  let out = text;
  for (const [step, words] of MODIFIERS) {
    out = out.replace(
      rule(`${START}${any(words)}\\s+(\\d+(?:\\.\\d+)?|${all})${END}${UNIT_AHEAD}`),
      (_, n: string) => String(valueOf(n) + step),
    );
  }
  // "sava crore" alone is one and a quarter.
  out = out.replace(rule(`${START}${any(MODIFIERS[0]![1])}${END}${UNIT_AHEAD}`), '1.25');
  return out.replace(rule(`${START}${all}${END}${UNIT_AHEAD}`), (n) => String(valueOf(n)));
}

// ---------------------------------------------------------------- money and size

const RUPEES: [number, string[]][] = [
  [10_000_000, CRORE],
  [100_000, LAKH],
  [1000, THOUSAND],
];
const MONEY_UNIT = any(RUPEES.flatMap(([, words]) => words));
const rupees = (n: string, unit: string | undefined, fallback = 1) =>
  Math.round(
    Number(n) *
      (unit
        ? (RUPEES.find(([, words]) => words.map(normalise).includes(unit))?.[0] ?? 1)
        : fallback),
  );

const AMOUNT = '(\\d+(?:\\.\\d+)?)';
const TO = any(['to', 'and', '-', 'से', 'થી', 'se', 'thi']);

const MAX_BEFORE = [
  'under',
  'below',
  'within',
  'upto',
  'up to',
  'max',
  'maximum',
  'less than',
  'not more than',
  'no more than',
  'budget of',
  'budget is',
  'budget',
  'around',
  'about',
  'approx',
];
const MIN_BEFORE = [
  'above',
  'over',
  'more than',
  'from',
  'min',
  'minimum',
  'starting from',
  'starting',
  'at least',
  'atleast',
];
const MAX_AFTER = [
  'tak',
  'ke andar',
  'ke ander',
  'ke niche',
  'se kam',
  'andar',
  'max',
  'or less',
  'ka budget',
  'nu budget',
  'budget',
  'sudhi ma',
  'sudhi',
  'ni andar',
  'thi ochu',
  'thi ochhu',
  'तक',
  'के अंदर',
  'के नीचे',
  'से कम',
  'के भीतर',
  'का बजट',
  'बजट',
  'સુધીમાં',
  'સુધી',
  'ની અંદર',
  'અંદર',
  'થી ઓછું',
  'થી ઓછા',
  'થી ઓછામાં',
  'નું બજેટ',
  'બજેટ',
];
const MIN_AFTER = [
  'se zyada',
  'se jyada',
  'se upar',
  'ke upar',
  'se adhik',
  'से ज्यादा',
  'से अधिक',
  'से ऊपर',
  'के ऊपर',
  'થી વધુ',
  'થી વધારે',
  'થી ઉપર',
  'thi vadhu',
  'thi vadhare',
  'thi upar',
  'or more',
  'and above',
  'plus',
  '+',
];
const MONTHLY = [
  'per month',
  'a month',
  '/month',
  '/ month',
  'monthly',
  'month',
  'pm',
  'mahine',
  'mahina',
  'महीना',
  'महीने',
  'महिना',
  'मासिक',
  'મહિને',
  'માસિક',
];

/** A sale under this is not a sale: it is a month's rent. */
const LARGEST_RENT = 500_000;

const AREA_UNITS: [AreaUnit, string[]][] = [
  [
    'sqft',
    [
      'sq ft',
      'sqft',
      'sq feet',
      'square feet',
      'square foot',
      'square ft',
      'square feets',
      'squarefeet',
      'squareft',
      'sqfeet',
      'sq foot',
      'sft',
      'feet',
      'वर्ग फुट',
      'वर्ग फीट',
      'स्क्वायर फीट',
      'स्क्वेयर फीट',
      'ચોરસ ફૂટ',
      'સ્ક્વેર ફૂટ',
      'ચો ફૂટ',
    ],
  ],
  [
    'sqm',
    [
      'sq m',
      'sqm',
      'sq meter',
      'sq metre',
      'square meter',
      'square metre',
      'square meters',
      'square metres',
      'square mtr',
      'sq meters',
      'sq metres',
      'sq mtr',
      'sqmt',
      'वर्ग मीटर',
      'ચોરસ મીટર',
    ],
  ],
  [
    'sqyd',
    [
      'sq yd',
      'sqyd',
      'sq yards',
      'square yard',
      'square yards',
      'square yd',
      'yards',
      'gaj',
      'var',
      'गज',
      'વાર',
    ],
  ],
];

function readMoney(s: Sentence, out: Understood) {
  const set = (min?: number, max?: number) => {
    if (min) out.minPriceInr = min;
    if (max) out.maxPriceInr = max;
  };
  const before = `(?:(${any([...MIN_BEFORE, ...MAX_BEFORE])})(?:\\s+(?:a|of|is))?\\s+)?`;
  const after = `(?:\\s*(${any([...MIN_AFTER, ...MAX_AFTER])})${END})?`;
  // "1 to 2 cr": the first figure borrows the second's unit.
  s.take(
    rule(
      `${START}(?:(?:between|from|budget)\\s+)?${AMOUNT}\\s*(${MONEY_UNIT})?\\s*${TO}\\s*${AMOUNT}\\s*(${MONEY_UNIT})${END}(?:\\s*(?:${any(['ke bich', 'के बीच', 'ની વચ્ચે', 'tak', 'तक', 'સુધી'])})${END})?`,
    ),
    ([, a, unitA, b, unitB]) => {
      const [low, high] = [rupees(a!, unitA || unitB), rupees(b!, unitB)].sort((x, y) => x - y);
      set(low, high);
    },
  );
  const isMin = (marker: string | undefined) =>
    !!marker && [...MIN_BEFORE, ...MIN_AFTER].map(normalise).includes(marker.replace(/\s+/g, ' '));
  const single = (value: number, lead?: string, tail?: string) =>
    isMin(lead) || isMin(tail) ? set(value) : set(undefined, value);
  s.take(
    rule(`${START}${before}${AMOUNT}\\s*(${MONEY_UNIT})${END}${after}`),
    ([, lead, n, unit, tail]) => single(rupees(n!, unit), lead, tail),
  );
  // Rupees written out: taken only when something says it is money.
  s.take(rule(`${START}${before}(\\d{4,9})${END}${after}`), ([, lead, n, tail]) => {
    const value = Number(n);
    if (!lead && !tail && value < 100_000) return false;
    single(value, lead, tail);
  });
}

function readArea(s: Sentence, out: Understood) {
  for (const [unit, words] of AREA_UNITS) {
    const lead = `(?:(${any([...MIN_BEFORE, ...MAX_BEFORE])})\\s+)?`;
    const tail = `(?:\\s*(${any([...MIN_AFTER, ...MAX_AFTER])})${END})?`;
    s.take(
      rule(`${START}${lead}${AMOUNT}(?:\\s*${TO}\\s*${AMOUNT})?\\s*${any(words)}${END}${tail}`),
      ([, before, a, b, after]) => {
        const sqft = (n: string) => Math.round(areaToSqft(Number(n), unit));
        const marker = (before ?? after)?.replace(/\s+/g, ' ');
        const among = (list: string[]) => !!marker && list.map(normalise).includes(marker);
        if (b) [out.minAreaSqft, out.maxAreaSqft] = [sqft(a!), sqft(b)].sort((x, y) => x - y);
        else if (among([...MIN_BEFORE, ...MIN_AFTER])) out.minAreaSqft = sqft(a!);
        else if (marker && !['around', 'about', 'approx'].includes(marker)) {
          out.maxAreaSqft = sqft(a!);
        } else {
          // A size alone means about that size.
          out.minAreaSqft = Math.round(sqft(a!) * 0.85);
          out.maxAreaSqft = Math.round(sqft(a!) * 1.15);
        }
      },
    );
  }
}

// ---------------------------------------------------------------- words

const NOT_BEFORE = ['no', 'not', 'without', 'except', 'bina', 'वगर', 'વગર', 'बिना'];
const NOT_AFTER = [
  'nahi',
  'nahin',
  'nathi',
  'nahi chahiye',
  'नहीं',
  'નહીં',
  'નથી',
  'ke bina',
  'vagar',
  'વગર',
];

const FEATURE_WORDS: [Feature, string[]][] = [
  [
    'pool',
    ['swimming pool', 'swimming', 'pool', 'स्विमिंग पूल', 'स्विमिंग', 'पूल', 'સ્વિમિંગ પૂલ', 'સ્વિમિંગ', 'પૂલ'],
  ],
  ['gym', ['gymnasium', 'gym', 'fitness', 'जिम', 'જિમ', 'જીમ']],
  ['garden', ['garden', 'gardens', 'lawn', 'baug', 'bagicha', 'गार्डन', 'बगीचा', 'ગાર્ડન', 'બગીચો']],
  [
    'kids',
    [
      'kids play area',
      'children play area',
      'play area',
      'kids area',
      'kids',
      'children',
      'बच्चों',
      'बच्चे',
      'બાળકો',
      'બાળકોનો',
    ],
  ],
  ['parking', ['car parking', 'parking', 'पार्किंग', 'પાર્કિંગ']],
  ['ev', ['ev charging', 'ev charger', 'electric charging']],
  ['lounge', ['club house', 'clubhouse', 'club', 'lounge', 'क्लब हाउस', 'क्लब', 'ક્લબ હાઉસ', 'ક્લબ']],
  ['spa', ['spa', 'jacuzzi', 'स्पा', 'સ્પા']],
  ['yoga', ['yoga', 'योग', 'योगा', 'યોગ', 'યોગા']],
  ['racket', ['badminton', 'tennis', 'pickleball', 'squash', 'बैडमिंटन', 'टेनिस', 'બેડમિન્ટન', 'ટેનિસ']],
  ['cricket', ['cricket', 'क्रिकेट', 'ક્રિકેટ']],
  ['run', ['jogging track', 'jogging', 'walking track', 'running track', 'जॉगिंग', 'જોગિંગ']],
  ['security', ['security', 'cctv', 'सुरक्षा', 'सिक्योरिटी', 'સુરક્ષા', 'સિક્યુરિટી']],
  ['library', ['library', 'लाइब्रेरी', 'લાઇબ્રેરી']],
  ['cafe', ['cafe', 'café', 'cafeteria', 'कैफे', 'કાફે']],
  ['dining', ['restaurant', 'food court', 'dining', 'canteen', 'रेस्टोरेंट', 'રેસ્ટોરન્ટ']],
  ['banquet', ['banquet hall', 'banquet']],
  ['cinema', ['mini theatre', 'theatre', 'theater', 'home theatre']],
  ['games', ['games room', 'indoor games', 'games']],
  ['work', ['co working space', 'coworking space']],
  ['meeting', ['meeting room', 'conference room']],
  ['medical', ['medical', 'clinic']],
  ['pet', ['pet friendly', 'pet area', 'pets']],
  ['senior', ['senior citizen', 'seniors']],
];

const STAGE_WORDS: [Stage, string[]][] = [
  [
    'ready_to_move',
    [
      'ready to move in',
      'ready to move',
      'ready possession',
      'ready flat',
      'ready',
      'immediate possession',
      'tayar',
      'taiyar',
      'तैयार',
      'रेडी टू मूव',
      'रेडी',
      'તૈયાર',
      'રેડી ટુ મૂવ',
      'રેડી',
    ],
  ],
  [
    'under_construction',
    [
      'under construction',
      'under-construction',
      'निर्माणाधीन',
      'अंडर कंस्ट्रक्शन',
      'બાંધકામ હેઠળ',
      'બાંધકામ ચાલુ',
      'અંડર કન્સ્ટ્રક્શન',
    ],
  ],
  [
    'new_launch',
    [
      'new launch',
      'newly launched',
      'naya launch',
      'नया लॉन्च',
      'न्यू लॉन्च',
      'નવો લોન્ચ',
      'નવો લૉન્ચ',
      'ન્યૂ લોન્ચ',
    ],
  ],
  ['upcoming', ['upcoming', 'pre launch', 'आने वाला', 'आने वाले', 'આવનારા', 'આવનારો']],
];

const OFFER_WORDS: [OfferMode, string[]][] = [
  [
    'rent',
    [
      'on rent',
      'for rent',
      'rental',
      'rent',
      'kiraye',
      'kiraya',
      'bhade',
      'bhada',
      'bhadu',
      'किराये',
      'किराए',
      'किराया',
      'रेंट',
      'ભાડે',
      'ભાડા',
      'ભાડું',
      'ભાડેથી',
    ],
  ],
  ['lease', ['on lease', 'for lease', 'lease', 'लीज', 'લીઝ']],
  [
    'buy',
    [
      'to buy',
      'buying',
      'buy',
      'purchase',
      'for sale',
      'sale',
      'khareedna',
      'kharidna',
      'kharidvu',
      'kharidi',
      'खरीदना',
      'खरीदने',
      'खरीदें',
      'खरीद',
      'ખરીદવું',
      'ખરીદવા',
      'ખરીદવો',
      'ખરીદી',
      'ખરીદ',
    ],
  ],
];

const KIND_WORDS: [UnitKind, string[]][] = [
  [
    'coworking_managed',
    [
      'co working',
      'coworking',
      'co-working',
      'managed office',
      'managed workspace',
      'को वर्किंग',
      'કો વર્કિંગ',
    ],
  ],
  [
    'full_floor_plate',
    ['full floor', 'floor plate', 'entire floor', 'whole floor', 'पूरा फ्लोर', 'આખો ફ્લોર'],
  ],
  [
    'retail_showroom',
    ['showroom', 'shops', 'shop', 'retail', 'dukan', 'दुकान', 'शोरूम', 'દુકાન', 'શોરૂમ'],
  ],
  ['hospitality_unit', ['hotel', 'hospitality', 'serviced apartment', 'होटल', 'હોટેલ']],
  ['office', ['office space', 'offices', 'office', 'ऑफिस', 'आफिस', 'ઓફિસ', 'ઑફિસ']],
  ['penthouse', ['penthouse', 'pent house', 'पेंटहाउस', 'પેન્ટહાઉસ']],
];

const RESIDENTIAL = [
  'residential',
  'apartments',
  'apartment',
  'flats',
  'flat',
  'home',
  'homes',
  'house',
  'ghar',
  'makaan',
  'makan',
  'आवासीय',
  'अपार्टमेंट',
  'फ्लैट',
  'घर',
  'मकान',
  'રહેણાંક',
  'એપાર્ટમેન્ટ',
  'ફ્લેટ',
  'ઘર',
  'મકાન',
];
const COMMERCIAL = [
  'commercial',
  'business space',
  'व्यावसायिक',
  'कमर्शियल',
  'કોમર્શિયલ',
  'વ્યાવસાયિક',
];

const METRO = ['metro station', 'metro', 'मेट्रो स्टेशन', 'मेट्रो', 'મેટ્રો સ્ટેશન', 'મેટ્રો'];
const NEAR_BEFORE = [
  'near to',
  'near by',
  'nearby',
  'near',
  'close to',
  'walking distance to',
  'walking distance from',
  'walk to',
  'next to',
  'beside',
];
const NEAR_AFTER = [
  'ke paas',
  'ke pass',
  'ke pas',
  'ke nazdik',
  'ni pase',
  'ni najik',
  'pase',
  'najik',
  'nazdik',
  'के पास',
  'के नजदीक',
  'के करीब',
  'ની પાસે',
  'ની નજીક',
  'પાસે',
  'નજીક',
  'walking distance',
];
const OF = ['of', 'from', 'to', 'se', 'thi', 'से', 'થી'];
const DISTANCE: [number, string[]][] = [
  [1, ['km', 'kms', 'kilometer', 'kilometre', 'किमी', 'કિમી']],
  [0.001, ['m', 'mtr', 'meter', 'meters', 'metre', 'metres', 'मीटर', 'મીટર']],
];

/** Asked places by the names people use for them. */
const PLACE_WORDS: [string, string[]][] = [
  ['GIFT One Tower', ['gift one tower', 'gift one', 'गिफ्ट वन', 'ગિફ્ટ વન']],
  ['World Trade Center', ['world trade center', 'world trade centre', 'wtc']],
  ['GIFT City Club', ['gift city club', 'गिफ्ट सिटी क्लब', 'ગિફ્ટ સિટી ક્લબ']],
  ['Grand Mercure', ['grand mercure']],
];

/** The city itself narrows nothing here. */
const EVERYWHERE = [
  'gift city',
  'giftcity',
  'gujarat international finance tec city',
  'gandhinagar',
  'गिफ्ट सिटी',
  'गांधीनगर',
  'ગિફ્ટ સિટી',
  'ગાંધીનગર',
];

/** Words that carry no requirement. */
const FILLER = new Set(
  [
    ...'a an the i we am are is be to of in on at for from with and or my me our please show find want need looking look search get some any good nice best property properties project projects option options unit units space near around having has have which that size area price budget cost rs inr only also'.split(
      ' ',
    ),
    ...'mujhe muje chahiye chahie chaiye hai hain ka ki ke ko me mein mai wala wali vale se aur dikhao dikhaiye batao koi accha achha'.split(
      ' ',
    ),
    ...'mane joie joiye joiae chhe che mate ni na nu no ma ane sathe saathe batavo aapo koi saru saro sari'.split(
      ' ',
    ),
    ...'मुझे हमें चाहिए है हैं का की के को में वाला वाली वाले से और साथ दिखाओ दिखाइए बताओ कोई एक अच्छा प्रॉपर्टी प्रोजेक्ट'.split(
      ' ',
    ),
    ...'મને અમને જોઈએ છે નો ની નું ના ને માં વાળો વાળી વાળું અને સાથે બતાવો આપો કોઈ એક સારો સારી પ્રોપર્ટી પ્રોજેક્ટ'.split(
      ' ',
    ),
  ].map(normalise),
);

/** Words a developer's name shares with others, so on their own they name nobody. */
const COMPANY_WORDS = new Set(
  'limited ltd llp pvt private developers developer infraprojects infrastructures infrastructure infraspace realty projects project group builders buildcon spaces space living build green city gift international company india one two the capital and co operative society business parks urban residences'.split(
    ' ',
  ),
);

/** The first telling word of each developer's name, when only that developer uses it. */
function developerWords(developers: Vocabulary['developers']): [string, string][] {
  const telling = developers.map((d) => ({
    slug: d.slug,
    first: normalise(d.name)
      .split(' ')
      .find((w) => w.length >= 3 && !COMPANY_WORDS.has(w)),
  }));
  return telling.flatMap(({ slug, first }) =>
    first && telling.filter((t) => t.first === first).length === 1 ? [[slug, first] as const] : [],
  ) as [string, string][];
}

// ---------------------------------------------------------------- the whole sentence

export function parseSentence(input: string, vocabulary: Vocabulary): Understood {
  const out: Understood = {
    kinds: [],
    bedrooms: [],
    stages: [],
    blockSlugs: [],
    features: [],
    reraOnly: false,
    rest: [],
    skipped: [],
  };
  const s = new Sentence(spelledNumbers(normalise(input)));
  const add = <T>(list: T[], value: T) => {
    if (!list.includes(value)) list.push(value);
  };

  // A project named in full is that project, whatever words are inside its name.
  for (const name of [...vocabulary.projects].sort((a, b) => b.length - a.length)) {
    const spelled = normalise(name);
    if (spelled.length >= 3 && s.take(word([spelled]))) {
      out.projectName = name;
      break;
    }
  }

  // "no pool" must not turn the pool filter on.
  const featureWords = FEATURE_WORDS.flatMap(([, words]) => words);
  for (const pattern of [
    `${START}${any(NOT_BEFORE)}\\s+${any(featureWords)}${END}`,
    `${START}${any(featureWords)}\\s+${any(NOT_AFTER)}${END}`,
  ]) {
    s.take(rule(pattern), ([phrase]) => {
      out.skipped.push(phrase!);
    });
  }

  // Places by name come before "gift city", which is part of some of them.
  const near = `(?:${any(NEAR_BEFORE)}\\s+)`;
  const nearAfter = `(?:\\s*${any(NEAR_AFTER)}${END})`;
  for (const [name, words] of PLACE_WORDS) {
    const landmark = LANDMARKS.find((l) => l.name === name)!;
    s.take(rule(`${START}(?:${near}${any(words)}${END}|${any(words)}${nearAfter})`), () => {
      out.near = landmark;
    });
  }

  // Metro, with a distance when one is given.
  const unit = any(DISTANCE.flatMap(([, words]) => words));
  const km = (n: string, spelled: string) =>
    Number(n) * DISTANCE.find(([, words]) => words.map(normalise).includes(spelled))![0];
  s.take(
    rule(
      `${START}(?:within\\s+)?${AMOUNT}\\s*(${unit})${END}(?:\\s+${any(OF)})?\\s+(?:the\\s+)?${any(METRO)}${END}${nearAfter}?`,
    ),
    ([, n, u]) => {
      out.maxMetroKm = km(n!, u!);
    },
  );
  s.take(
    rule(
      `${START}${any(METRO)}${END}(?:\\s+${any(OF)})?\\s+(?:within\\s+)?${AMOUNT}\\s*(${unit})${END}`,
    ),
    ([, n, u]) => {
      out.maxMetroKm = km(n!, u!);
    },
  );
  if (s.take(rule(`${START}${near}?(?:the\\s+)?${any(METRO)}${END}${nearAfter}?`))) {
    out.maxMetroKm ??= 1;
  }
  s.has(EVERYWHERE);

  // Bedrooms, including "2 or 3 bhk".
  const join = any(['or', '/', '-', 'and', 'ya', 'या', 'કે', 'ke']);
  s.take(
    rule(`${START}((?:[1-9](?:\\.5)?\\s*${join}\\s*)*[1-9](?:\\.5)?)\\s*${any(BHK)}${END}`),
    ([, numbers]) => {
      for (const n of numbers!.match(/\d+(?:\.\d+)?/g) ?? []) {
        // A half bedroom ("2.5 BHK") is not something the listings record.
        if (Number.isInteger(Number(n))) add(out.bedrooms, Number(n));
      }
    },
  );

  s.take(rule(`${START}${any(['block', 'ब्लॉक', 'બ્લૉક', 'બ્લોક'])}\\s*(\\d{1,2})${END}`), ([, n]) => {
    const block = vocabulary.blocks.find((b) => b.blockNo === Number(n));
    if (!block) return false;
    add(out.blockSlugs, block.slug);
  });

  const year = '(20[2-4]\\d)';
  s.take(
    rule(
      `${START}(?:(?:${any(['possession', 'ready'])}\\s+)?(?:${any(['by', 'before', 'till'])})\\s+|${any(['possession', 'पजेशन', 'પઝેશન'])}\\s+)${year}${END}|${START}${year}\\s*(?:${any(['possession', 'tak', 'sudhi', 'तक', 'સુધી', 'સુધીમાં', 'पजेशन', 'પઝેશન'])})${END}`,
    ),
    ([, a, b]) => {
      out.possessionYear = Number(a || b);
    },
  );

  readArea(s, out);
  const monthly = s.take(word(MONTHLY));
  readMoney(s, out);

  for (const [stage, words] of STAGE_WORDS) if (s.has(words)) add(out.stages, stage);
  for (const [offer, words] of OFFER_WORDS) if (s.has(words)) out.offer ??= offer;
  for (const [feature, words] of FEATURE_WORDS) if (s.has(words)) add(out.features, feature);
  for (const [kind, words] of KIND_WORDS) if (s.has(words)) add(out.kinds, kind);
  const home = s.has(RESIDENTIAL);
  const work = s.has(COMMERCIAL);

  if (s.has(['gift sez', 'sez', 'सेज', 'एसईजेड', 'એસઈઝેડ'])) out.zone = 'sez';
  if (s.has(['dta', 'डीटीए', 'ડીટીએ'])) out.zone = 'dta';
  if (s.has(['rera registered', 'rera approved', 'rera', 'रेरा', 'રેરા'])) out.reraOnly = true;

  for (const [slug, spelled] of developerWords(vocabulary.developers)) {
    if (s.take(word([spelled]))) out.developerSlug ??= slug;
  }

  // Which side: what was named, else what only one side has.
  const workKinds = out.kinds.filter((k) => k !== 'penthouse');
  if (work || workKinds.length) out.mode = 'commercial';
  else if (home || out.bedrooms.length || out.kinds.includes('penthouse')) out.mode = 'residential';

  const budget = out.maxPriceInr ?? out.minPriceInr;
  if (!out.offer && (monthly || (budget && budget <= LARGEST_RENT))) out.offer = 'rent';
  // Homes are rented and workplaces leased: one word for the other means the same.
  if (out.offer === 'rent' && out.mode === 'commercial') out.offer = 'lease';
  else if (out.offer === 'lease' && out.mode === 'residential') out.offer = 'rent';

  out.rest = s.text.split(/\s+/).filter((w) => w && !/^[|.+\-/]+$/.test(w) && !FILLER.has(w));
  return out;
}

/** Whether any rule found something to filter by. */
export const foundSomething = (u: Understood): boolean =>
  !!(
    u.mode ||
    u.offer ||
    u.kinds.length ||
    u.bedrooms.length ||
    u.minPriceInr ||
    u.maxPriceInr ||
    u.minAreaSqft ||
    u.maxAreaSqft ||
    u.stages.length ||
    u.blockSlugs.length ||
    u.developerSlug ||
    u.zone ||
    u.maxMetroKm ||
    u.possessionYear ||
    u.features.length ||
    u.reraOnly ||
    u.near
  );
