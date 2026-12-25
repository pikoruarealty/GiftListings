/**
 * Which picture goes beside an amenity. Developers name the same thing many ways, so each icon
 * carries tags and the first rule whose tag is in the name wins: the more particular rules come
 * first ("pool table" before "pool"). A name nothing matches gets the general mark.
 * Add a tag here, not an icon on a page.
 */

/** Tags are matched at the start of a word: "lawn" finds "Lawns", "spa" must stand alone. */
export const AMENITY_TAGS = [
  ['billiards', ['pool table', 'billiard', 'snooker', 'foosball', 'carrom', 'air hockey']],
  ['tabletennis', ['table tennis', 'ping pong']],
  ['racket', ['tennis', 'badminton', 'pickleball', 'squash']],
  ['cricket', ['cricket']],
  ['ball', ['basketball', 'volleyball', 'football', 'futsal']],
  ['golf', ['golf']],
  ['skate', ['skating', 'skate']],
  ['vr', ['vr ', 'virtual reality', 'simulator']],
  ['games', ['games', 'gaming', 'chess', 'board game', 'activity room']],
  [
    'kids',
    ['creche', 'crèche', 'day care', 'daycare', 'day-care', 'toddler', 'kids', 'children', 'play'],
  ],
  ['senior', ['senior', 'elder']],
  ['pet', ['pet ']],
  [
    'medical',
    [
      'health care',
      'healthcare',
      'medical',
      'medicare',
      'first aid',
      'first-aid',
      'clinic',
      'doctor',
      'ambulance',
    ],
  ],
  ['pharmacy', ['pharmacy', 'chemist']],
  ['accessible', ['accessible', 'handicap', 'wheelchair', 'divyang']],
  ['toilet', ['toilet', 'washroom', 'restroom', 'powder room']],
  ['changing', ['changing', 'shower', 'locker']],
  ['sauna', ['sauna', 'steam']],
  ['spa', ['spa', 'jacuzzi', 'salon', 'grooming', 'massage', 'reflexology']],
  ['yoga', ['yoga', 'pilates', 'zumba', 'aerobic', 'wellness']],
  ['meditation', ['meditation', 'serenity', 'relaxation']],
  ['gym', ['gym', 'fitness', 'kickboxing', 'health club']],
  ['cycle', ['cycling', 'bicycle', 'cycle']],
  ['run', ['jogging', 'running', 'walking', 'walkway', 'walk', 'pathway', 'trail']],
  ['ev', ['ev charging', 'electric vehicle']],
  ['valet', ['valet', 'drop off', 'drop-off', 'porch']],
  ['parking', ['parking', 'two wheeler', 'car park']],
  ['driver', ['driver', 'chauffeur']],
  ['camera', ['cctv', 'surveillance', 'camera']],
  ['access', ['access control', 'access-controlled', 'rfid', 'biometric', 'access card']],
  ['security', ['security', 'guard']],
  ['fire', ['fire ', 'firefighting', 'sprinkler', 'refuge']],
  ['lift', ['lift', 'elevator']],
  ['stairs', ['staircase', 'stairs']],
  ['waste', ['waste', 'garbage', 'chute', 'recycl']],
  ['laundry', ['laundry', 'laundromat', 'dry clean']],
  ['pantry', ['pantry', 'kitchen']],
  ['cafe', ['cafe', 'café', 'coffee', 'juice', 'kiosk']],
  ['dining', ['restaurant', 'dining', 'food', 'canteen', 'cafeteria', 'f&b', 'lunch']],
  ['bbq', ['bbq', 'barbecue', 'barbeque']],
  ['banquet', ['banquet']],
  ['party', ['party', 'celebration']],
  [
    'event',
    ['event', 'multi purpose', 'multi-purpose', 'multipurpose', 'community hall', 'community cent'],
  ],
  ['cinema', ['theatre', 'theater', 'miniplex', 'movie', 'cinema']],
  ['music', ['music']],
  ['art', ['art ', 'craft']],
  ['library', ['library', 'reading']],
  ['shop', ['shop', 'store', 'retail', 'convenience', 'mart', 'stationery', 'gift shop', 'market']],
  ['bank', ['bank', 'atm']],
  ['travel', ['travel', 'ticket']],
  ['concierge', ['concierge', 'carte', 'housekeeping', 'management office', 'society office']],
  ['parcel', ['parcel', 'mail', 'courier']],
  ['meeting', ['meeting', 'conference', 'meet ', 'board room', 'boardroom']],
  ['work', ['co-working', 'coworking', 'workspace', 'work station', 'collaborat', 'study']],
  ['business', ['business centre', 'business center', 'office lobb', 'directors']],
  ['guest', ['guest room', 'guest rooms']],
  ['reception', ['reception', 'welcome', 'waiting', 'front desk']],
  ['lobby', ['lobby', 'lobbies', 'entrance', 'foyer', 'entry', 'corridor', 'atrium']],
  ['lounge', ['lounge', 'clubhouse', 'club house', 'club', 'social space']],
  ['pool', ['pool', 'swimming']],
  ['water', ['water', 'fountain', 'pond', 'cascade', 'river']],
  ['power', ['power', 'generator', 'solar', 'building management']],
  ['tech', ['smart', 'communication', 'telecom', 'it infrastructure', 'wi-fi', 'wifi', 'intercom']],
  ['sky', ['sky']],
  ['terrace', ['terrace', 'deck', 'sundeck', 'balcony', 'patio']],
  [
    'garden',
    [
      'garden',
      'lawn',
      'grass',
      'landscap',
      'green',
      'woods',
      'canopy',
      'alcove',
      'open space',
      'open air',
    ],
  ],
  ['seating', ['seating', 'sit-out', 'sit out', 'swing', 'hammock', 'pavilion', 'plaza', 'island']],
] as const satisfies readonly (readonly [string, readonly string[]])[];

export type AmenityIconKey = (typeof AMENITY_TAGS)[number][0] | 'general';

const escape = (tag: string) => tag.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A tag written with a space after it must be a whole word ("spa " is not "space"). */
const RULES = AMENITY_TAGS.map(([key, tags]) => ({
  key,
  patterns: tags.map((tag) => {
    const whole = tag.endsWith(' ') || tag.length <= 3;
    return new RegExp(`(^|[^\\p{L}])${escape(tag)}${whole ? '(?![\\p{L}])' : ''}`, 'iu');
  }),
}));

export function amenityIconKey(label: string): AmenityIconKey {
  return RULES.find((r) => r.patterns.some((p) => p.test(label)))?.key ?? 'general';
}
