import { areaToSqft } from '@/lib/units/measurements';
import type { RegulatorCarpetGroup } from './types';

/**
 * Carpet area from the regulator, per unit type.
 *
 * The regulator lists the carpet area of every flat, in square metres. We keep
 * only the distinct areas per block (`RegulatorCarpetGroup`) and offer each unit
 * type the RERA figure that belongs to it, for an admin to confirm. Nothing here
 * derives an area from room sizes: a type's room total or its own carpet area is
 * used only to choose *which exact RERA figure* to offer when a block has several,
 * and the choice is labelled so it gets checked. Regulator-agnostic: an adapter
 * turns its own rows into `{ flatNumber, carpetAreaSqm }`.
 */

/** RERA groups within this many square feet are one figure when choosing by room totals. */
const SAME_TOLERANCE_SQFT = 1;
/**
 * A held carpet area is RERA's own only to the hundredth. Brochures print RERA's
 * square metres rounded or converted x 10.76 (Avant's 2,290.70 for RERA's
 * 2,291.53); every property stores RERA's exact conversion, so two properties
 * compared side by side are on the same footing (2026-10-13).
 */
const SAME_FIGURE_SQFT = 0.005;
/** A nearest RERA area further than this from the reference is not offered. */
const MAX_DISTANCE_RATIO = 0.4;
/** A rooms total this far from RERA's carpet area is flagged for a look. */
export const ROOMS_GAP_FLAG_RATIO = 0.3;

export interface FlatCarpetArea {
  flatNumber: string;
  carpetAreaSqm: number;
  /** Whether the regulator lists the flat as booked; absent when it did not say. */
  booked?: boolean;
  /** Exclusive balcony, veranda or open-terrace area, square metres. */
  exclusiveAreaSqm?: number;
}

/** The block a flat number names: "A-301" is block "A"; a number with no block
 * prefix ("301") names none. */
export const blockOfFlat = (flatNumber: string): string | null => {
  const match = /^\s*([A-Za-z][A-Za-z0-9]*)\s*[-/ ]\s*\S/.exec(flatNumber);
  return match ? match[1].toUpperCase() : null;
};

const collator = new Intl.Collator('en', { numeric: true });

/** Distinct carpet areas per block, with how many flats have each. */
export const groupCarpetAreas = (flats: FlatCarpetArea[]): RegulatorCarpetGroup[] => {
  const groups = new Map<
    string,
    {
      block: string | null;
      carpetAreaSqm: number;
      flats: string[];
      /** Flats whose booked status the list gave, and how many were booked. */
      statedStatus: number;
      booked: number;
      exclusive: number[];
    }
  >();
  for (const flat of flats) {
    const block = blockOfFlat(flat.flatNumber);
    // Same carpet area but a different balcony or terrace is a different kind of
    // flat (a first floor with a private terrace, Maruti 360's A-101), so the
    // exclusive area is part of what makes a group (2026-10-09).
    const key = `${block ?? ''}|${flat.carpetAreaSqm}|${flat.exclusiveAreaSqm ?? ''}`;
    const group = groups.get(key) ?? {
      block,
      carpetAreaSqm: flat.carpetAreaSqm,
      flats: [],
      statedStatus: 0,
      booked: 0,
      exclusive: [],
    };
    group.flats.push(flat.flatNumber);
    if (flat.booked !== undefined) {
      group.statedStatus += 1;
      if (flat.booked) group.booked += 1;
    }
    if (flat.exclusiveAreaSqm !== undefined) {
      group.exclusive.push(flat.exclusiveAreaSqm);
    }
    groups.set(key, group);
  }
  return [...groups.values()]
    .map((group): RegulatorCarpetGroup => {
      const sorted = [...group.flats].sort(collator.compare);
      return {
        block: group.block,
        carpetAreaSqm: group.carpetAreaSqm,
        flatCount: sorted.length,
        firstFlat: sorted[0],
        lastFlat: sorted[sorted.length - 1],
        flats: sorted.slice(0, MAX_FLATS_KEPT),
        // Only when every flat's status was stated: a partial count would read
        // as fewer booked than there are.
        ...(group.statedStatus === sorted.length ? { bookedCount: group.booked } : {}),
        ...(group.exclusive.length > 0
          ? {
              exclusiveAreaMinSqm: Math.min(...group.exclusive),
              exclusiveAreaMaxSqm: Math.max(...group.exclusive),
            }
          : {}),
      };
    })
    .sort(
      (a, b) =>
        (a.block === null ? 1 : 0) - (b.block === null ? 1 : 0) ||
        collator.compare(a.block ?? '', b.block ?? '') ||
        a.carpetAreaSqm - b.carpetAreaSqm ||
        (a.exclusiveAreaMinSqm ?? 0) - (b.exclusiveAreaMinSqm ?? 0),
    );
};

/**
 * RERA's carpet areas for one unit type differ flat to flat by up to this much
 * (Avant's type 3.2: 2,112.74 to 2,117.37 sq ft against the 2,119.50 printed,
 * 2026-10-13). Within it, a figure is only close, not exact.
 */
const SPREAD_RATIO = 0.005;
/** Rounded square-metre factors brochures print RERA's figures with (see `statesExactly`). */
const PRINTED_SQFT_PER_SQM = [10.764, 10.76];
/** Two stated balcony areas agree within this many square feet, or this share. */
const BALCONY_AGREE_SQFT = 2;
const BALCONY_AGREE_RATIO = 0.01;
/** A room total suggests a figure only when the next is this many times further. */
const ROOMS_SEPARATION = 1.5;
/** With no block named, the nearest figure by rooms alone is offered only when the
 * rooms come to at least this share of it, and no more than all of it. */
const ACROSS_BLOCKS_MIN_SHARE = 0.85;
/** ...and only when the next figure is at least this much further from the rooms
 * (as a share of them) than the nearest. */
const ACROSS_BLOCKS_MIN_LEAD = 0.05;
/** Measured balconies over this many times RERA's balcony area rule its figure out. */
const BALCONY_CONTRADICTS = 2;
/** Measured balconies point at a group only when this close to its stated one. */
const MEASURED_BALCONY_CLOSE = 0.25;

/**
 * The joint fit of a unit type to a RERA figure, from its room sizes and its
 * balconies together (owner, 2026-10-15: the matching is there to find RERA's
 * closest flat, and RERA's values are always what is used).
 *
 * Printed room sizes add up to less than RERA's carpet area: RERA counts the
 * internal walls, and a duplex's own stair and lift have no printed size. Across
 * flats matched by their flat numbers or by a brochure's stated area the rooms
 * come to about 0.92 of RERA's figure (Maruti 360's typical floors 0.96 and 0.97,
 * its duplexes and penthouses 0.88 to 0.92; Kimana's 0.78 to 0.92; Amaris 0.95),
 * so a figure is scored by how far the rooms sit from that share. Rooms adding up
 * to more than RERA's figure are much less likely than less, and weigh three
 * times. The measured balconies, terraces and verandahs are scored against RERA's
 * balcony and terrace area the same way; that is what tells a penthouse (1,905 sq
 * ft of terrace) from a duplex (874) of a similar carpet area.
 */
const EXPECTED_ROOMS_SHARE = 0.92;
const ROOMS_OVERSHOOT_WEIGHT = 3;
/** Figures within this share of each other's carpet (and balcony) area are one
 * figure: mirror-image flats, a few square feet apart. */
const JOINT_SAME_FIGURE = 0.02;
/** The best figure is offered only when the next is at least this much worse, and
 * this many times worse. */
const JOINT_MARGIN = 0.25;
const JOINT_SEPARATION = 2;
/** A held figure that scores this much worse than the best is contradicted. */
const JOINT_CONTRADICTS = 0.5;

/** A group keeps at most this many flat numbers, which bounds the stored record. */
const MAX_FLATS_KEPT = 600;

/** A group's exclusive balcony, veranda and terrace area in sq ft, when one figure. */
export const groupExclusiveSqft = (group: RegulatorCarpetGroup): number | null =>
  group.exclusiveAreaMinSqm !== undefined && group.exclusiveAreaMinSqm === group.exclusiveAreaMaxSqm
    ? Math.round(areaToSqft(group.exclusiveAreaMinSqm, 'sqm') * 100) / 100
    : null;

/**
 * A flat number without the label RERA sometimes prints after it: Green View's
 * penthouses are "1301 (PENTHOUSE)" (owner, 2026-11-01), which no printed
 * "1301" found.
 */
const withoutLabel = (flat: string): string => flat.replace(/\s*[([][^)\]]*[)\]]\s*$/, '');

const flatKey = (flat: string): string =>
  withoutLabel(flat)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

/**
 * The flat numbers a unit type's name prints ("Block B - Units 301 & 302" gives
 * B301 and B302): three- or four-digit numbers, with the block's letter when the
 * name gives one. Empty when it prints none.
 */
export const flatsNamedIn = (variantName: string, block: string | null): Set<string> => {
  const found = new Set<string>();
  for (const match of variantName.matchAll(
    /\b([A-Z])?\s*-?\s*(\d{3,4})\b(?!\s*(?:sq|ft|m\b|mm|bhk))/gi,
  )) {
    const letter = (match[1] ?? block ?? '').toUpperCase();
    found.add(`${letter}${match[2]}`);
  }
  return found;
};

/**
 * The floors a unit type's name prints: "(30th Floor)" is 30 to 30, "(4th to 9th
 * Floor)" is 4 to 9. Null when it prints none. Flats are numbered floor first
 * (`FLOORS`), so these are the flats on those floors (owner, 2026-11-02: a
 * duplex "30th Floor" was offered the 32nd floor's penthouse figure).
 */
export const floorsNamedIn = (variantName: string): { from: number; to: number } | null => {
  const range =
    /\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|-|–|&|and)\s*(\d{1,2})(?:st|nd|rd|th)?\s+floors?\b/i.exec(
      variantName,
    );
  if (range) {
    const [a, b] = [Number(range[1]), Number(range[2])];
    return a <= b ? { from: a, to: b } : null;
  }
  // Named after the word: "Floor 28 and 29", "Floor 30, 31 and 32".
  const after = /\bfloors?\s+(\d{1,2})((?:\s*(?:to|-|–|&|and|,)\s*\d{1,2})*)(?!\d)/i.exec(
    variantName,
  );
  if (after) {
    const all = [after[1], ...(after[2].match(/\d{1,2}/g) ?? [])].map(Number);
    return { from: Math.min(...all), to: Math.max(...all) };
  }
  const one = /\b(\d{1,2})(?:st|nd|rd|th)?\s+floor\b/i.exec(variantName);
  return one ? { from: Number(one[1]), to: Number(one[1]) } : null;
};

/** The groups all of whose flats stand on the floors named. */
const groupsOnFloors = (
  groups: readonly RegulatorCarpetGroup[],
  floors: { from: number; to: number },
): RegulatorCarpetGroup[] =>
  groups.filter((group) => {
    const keys = (group.flats ?? [group.firstFlat, group.lastFlat]).map((flat) =>
      listedHomeKey(flat),
    );
    return (
      keys.length > 0 &&
      keys.every(
        (key) =>
          key !== null &&
          key.number >= FLOORS &&
          Math.floor(key.number / FLOORS) >= floors.from &&
          Math.floor(key.number / FLOORS) <= floors.to,
      )
    );
  });

/** The one conversion from RERA's square metres, to two decimals. */
export const groupSqft = (group: RegulatorCarpetGroup): number =>
  Math.round(areaToSqft(group.carpetAreaSqm, 'sqm') * 100) / 100;

/** "Block A: 3,978 sq ft (36 flats, A-301 to A-2002)" for display, with the
 * balcony and terrace area when the group has one figure for it. */
export const describeGroup = (group: RegulatorCarpetGroup): string => {
  const sqft = Math.round(groupSqft(group)).toLocaleString('en-IN');
  const flats =
    group.flatCount === 1
      ? group.firstFlat
      : `${group.flatCount} flats, ${group.firstFlat} to ${group.lastFlat}`;
  const exclusive = groupExclusiveSqft(group);
  const balcony =
    exclusive === null
      ? ''
      : ` + ${Math.round(exclusive).toLocaleString('en-IN')} sq ft balcony and terrace`;
  const where = [group.phase, group.block ? `Block ${group.block}` : null]
    .filter((part): part is string => Boolean(part))
    .join(', ');
  return `${where ? `${where}: ` : ''}${sqft} sq ft${balcony} (${flats})`;
};

/** A home's number in the parts that order it: "B-012a" is B, 12, "A". */
interface HomeKey {
  /** Empty when none is printed ("201", Swati Senor; Vaikunth's plots). */
  block: string;
  number: number;
  suffix: string;
}

const homeKey = (text: string): HomeKey | null => {
  const match =
    /^\s*([A-Z]{1,2})?\s*[-:]?\s*0*(\d{1,4})\s*([A-Z]?)\s*$/i.exec(text) ??
    // A tower named with a digit, then a separator: "T1-103" is tower T1's
    // flat 103 (Godrej Altus, 2026-10-21: all 131 of its flats went unread).
    /^\s*([A-Z]{1,2}\d{1,2})\s*[-:/]\s*0*(\d{1,4})\s*([A-Z]?)\s*$/i.exec(text);
  return match
    ? {
        block: (match[1] ?? '').toUpperCase(),
        number: Number(match[2]),
        suffix: match[3].toUpperCase(),
      }
    : null;
};

/**
 * A flat RERA lists by its levels, "B-2201/L+2201/U" (Triveni 84's penthouses,
 * lower and upper level, 2026-10-21), is flat B-2201: read by its first part,
 * without the level letter. Its carpet area is the whole home's.
 */
const listedHomeKey = (listed: string): HomeKey | null => {
  const flat = withoutLabel(listed);
  return (
    homeKey(flat) ??
    homeKey(/^\s*(.+?\d+[A-Z]?)\s*\/\s*[A-Z]{1,2}\s*(?:\+.*)?$/i.exec(flat)?.[1] ?? '')
  );
};

const homeOrder = (a: HomeKey, b: HomeKey): number =>
  a.number - b.number || a.suffix.localeCompare(b.suffix);

/** Flats are numbered floor first: 1803 is flat 03 on the 18th floor. */
const FLOORS = 100;

/**
 * The groups that are not a block's top floor alone: a group all of whose flats
 * sit on the highest floor its block lists, in a block whose other flats are
 * lower, is that floor's own homes (a penthouse). When that would leave nothing,
 * the groups as given.
 */
const withoutTopFloorOnly = (
  candidates: RegulatorCarpetGroup[],
  all: RegulatorCarpetGroup[],
): RegulatorCarpetGroup[] => {
  const floorsOf = (group: RegulatorCarpetGroup): number[] =>
    (group.flats ?? [group.firstFlat, group.lastFlat])
      .map((flat) => listedHomeKey(flat))
      .filter((key): key is HomeKey => key !== null && key.number >= FLOORS)
      .map((key) => Math.floor(key.number / FLOORS));
  const topOf = new Map<string, number>();
  const lowerIn = new Set<string>();
  for (const group of all) {
    const block = group.block ?? '';
    const floors = floorsOf(group);
    if (floors.length === 0) continue;
    topOf.set(block, Math.max(topOf.get(block) ?? 0, ...floors));
  }
  for (const group of all) {
    const block = group.block ?? '';
    if (floorsOf(group).some((floor) => floor < (topOf.get(block) ?? 0))) {
      lowerIn.add(block);
    }
  }
  const kept = candidates.filter((group) => {
    const block = group.block ?? '';
    const floors = floorsOf(group);
    return !(
      floors.length > 0 &&
      lowerIn.has(block) &&
      floors.every((floor) => floor === topOf.get(block))
    );
  });
  return kept.length > 0 ? kept : candidates;
};

/**
 * The flats, of those the regulator lists, that a unit type's printed homes
 * cover (schema v40). "B-001 to B-008, C-001A" covers every listed flat of block
 * B from 1 to 8, and C-1A. A range is never counted out: the brochure skips
 * numbers (B-012a, no B-013) and RERA lists flats its ranges pass over (D-12A),
 * so a range covers what RERA lists between its two ends. Leading zeros do not
 * count (D-01 is D-001); a letter after the number does (B-12A is not B-12).
 *
 * A run of floors is one flat on each of them (2026-10-20): "A 101 - 901"
 * (Maruti Aatman) and RERA's own "203 to 1803" (Swati Senor) are the 01 and 03
 * flats from floor to floor, never 102 or 1702. A range is read so when both
 * ends are flats on a floor and share their last two digits. A range's second
 * end that prints no block is in the first's ("A 101 - 901"); a printed home
 * that names no block is that number in whichever block RERA lists it
 * (Riviera Select's "1901" is A1901 and B1901).
 *
 * `unread` holds the parts that are not a home number or a range of them.
 */
export const flatsInRanges = (
  printed: string,
  flats: string[],
): { selected: string[]; unread: string[] } => {
  const listed = flats
    .map((flat) => ({ flat, key: listedHomeKey(flat) }))
    .filter((entry): entry is { flat: string; key: HomeKey } => entry.key !== null);
  const selected = new Set<string>();
  const unread: string[] = [];
  for (const part of printed.split(/[,;&]|\band\b/i)) {
    // A run printed with bare hyphens, block then both ends: "C-104-1404" is
    // C-104 to C-1404 (Blue Bell, 2026-11-07: none of its homes were read, so
    // RERA's carpet and balcony areas were never matched to its unit types).
    const bare =
      /^\s*([A-Za-z]{1,2}\d{0,2})\s*[-:]\s*0*(\d{3,4}[A-Za-z]?)\s*-\s*0*(\d{3,4}[A-Za-z]?)\s*$/.exec(
        part,
      );
    const text = (bare ? `${bare[1]}-${bare[2]} - ${bare[3]}` : part).trim();
    if (text === '') continue;
    const [from, to, ...rest] = text.split(/\s+(?:to|-|–)\s+/i);
    const start = homeKey(from);
    const read = to === undefined ? start : homeKey(to);
    const end =
      read !== null && start !== null && read.block === '' ? { ...read, block: start.block } : read;
    if (
      rest.length > 0 ||
      start === null ||
      end === null ||
      start.block !== end.block ||
      homeOrder(start, end) > 0
    ) {
      unread.push(text);
      continue;
    }
    const floorRun =
      start.number !== end.number &&
      start.number >= FLOORS &&
      start.number % FLOORS === end.number % FLOORS;
    for (const { flat, key } of listed) {
      if (start.block !== '' && key.block !== start.block) continue;
      const within = homeOrder(start, key) <= 0 && homeOrder(key, end) <= 0;
      if (
        within &&
        (!floorRun ||
          (key.number % FLOORS === start.number % FLOORS && key.suffix === start.suffix))
      ) {
        selected.add(flat);
      }
    }
  }
  return { selected: [...selected], unread };
};

/**
 * How the homes a unit type prints were read: as printed, or as positions on a
 * floor (`homesCovered`).
 */
export type HomesReading = 'as_printed' | 'floors_named' | 'top_floor';

/**
 * The flats a unit type covers, of those RERA lists: its printed homes
 * (`flatsInRanges`), read as positions on a floor where the brochure means that
 * (owner, 2026-11-16). A key plan draws one floor and labels its flats with that
 * floor's numbers, so "104" on it is the 04 flat of whichever floors the home is
 * on, not the first floor's flat (The Crown: its penthouse took A-104's 2,259 sq
 * ft, where RERA lists it as A-1204 at 3,546). Every number printed must be on
 * one floor for this to apply:
 *
 * - a home on one level whose name prints a run of floors ("Units 201 & 202,
 *   2nd to 19th floor", Orchid Regal and Finsbury) is those positions on each of
 *   those floors;
 * - a penthouse (or sky home) whose numbers sit below its block's top, and whose
 *   name prints no floor holding them, is those positions on the highest floor
 *   RERA lists each of them;
 * - anything else is as printed. The floors a duplex or penthouse names ("20th
 *   and 21st floor") are its own levels, never a run.
 *
 * The dossier, the comparison and the RERA panel all read a unit type's homes
 * here, so they agree.
 */
export const homesCovered = (
  printed: string,
  variantName: string,
  flats: string[],
): { selected: string[]; unread: string[]; reading: HomesReading } => {
  const read = flatsInRanges(printed, flats);
  const asPrinted = { ...read, reading: 'as_printed' as const };
  const keys = read.selected.map((flat) => listedHomeKey(flat));
  if (keys.length === 0 || keys.some((key) => key === null || key.number < FLOORS)) {
    return asPrinted;
  }
  const marked = keys as HomeKey[];
  const floors = new Set(marked.map((key) => Math.floor(key.number / FLOORS)));
  if (floors.size !== 1) return asPrinted;
  const [floor] = floors;
  const position = (key: HomeKey) => `${key.block}|${key.number % FLOORS}|${key.suffix}`;
  const positions = new Set(marked.map(position));
  const listed = flats
    .map((flat) => ({ flat, key: listedHomeKey(flat) }))
    .filter(
      (entry): entry is { flat: string; key: HomeKey } =>
        entry.key !== null && entry.key.number >= FLOORS && positions.has(position(entry.key)),
    );
  const floorOf = (key: HomeKey) => Math.floor(key.number / FLOORS);
  const kind = kindNamedIn(variantName);
  const named = floorsNamedIn(variantName);
  if (named !== null && named.from <= floor && floor <= named.to) {
    if (kind !== 'typical' || named.from === named.to) return asPrinted;
    const selected = listed
      .filter(({ key }) => floorOf(key) >= named.from && floorOf(key) <= named.to)
      .map(({ flat }) => flat);
    return selected.length > read.selected.length
      ? { ...read, selected, reading: 'floors_named' }
      : asPrinted;
  }
  if (kind !== 'penthouse' || named !== null) return asPrinted;
  const top = new Map<string, { flat: string; floor: number }>();
  for (const { flat, key } of listed) {
    const at = top.get(position(key));
    if (at === undefined || floorOf(key) > at.floor) {
      top.set(position(key), { flat, floor: floorOf(key) });
    }
  }
  if (![...top.values()].every((at) => at.floor > floor)) return asPrinted;
  return {
    ...read,
    selected: [...top.values()].map(({ flat }) => flat),
    reading: 'top_floor',
  };
};

/** A carpet area this far under the rest of a unit type's homes (or its rooms'
 * total) is no home of its kind: The North Park's Phase 6 lists six 6 BHK villas
 * at 37.67 m² (405 sq ft). It is held back from the figure and named. */
const IMPLAUSIBLE_SHARE = 0.5;

/** What a unit type's printed homes find in the regulator's list. */
interface HomesMatch {
  printed: string;
  /** Whether the printed numbers were read as positions on floors. */
  reading: HomesReading;
  /** Each registered home it covers, with the group RERA lists it in. */
  used: { flat: string; group: RegulatorCarpetGroup }[];
  /** Homes whose carpet area cannot be a home of this kind. */
  held: { flat: string; group: RegulatorCarpetGroup }[];
  unread: string[];
}

const matchHomes = (
  printed: string,
  variantName: string,
  groups: RegulatorCarpetGroup[],
  rooms: number | null,
): HomesMatch => {
  const groupOf = new Map<string, RegulatorCarpetGroup>();
  for (const group of groups) {
    for (const flat of group.flats ?? []) {
      // The same number under two registrations is not one home; the first wins
      // and the publish refuses nothing, so it is only kept apart here.
      if (!groupOf.has(flat)) groupOf.set(flat, group);
    }
  }
  const { selected, unread, reading } = homesCovered(printed, variantName, [...groupOf.keys()]);
  const homes = selected
    .map((flat) => ({ flat, group: groupOf.get(flat) as RegulatorCarpetGroup }))
    .sort((a, b) => collator.compare(a.flat, b.flat));
  const sizes = homes.map((home) => groupSqft(home.group)).sort((a, b) => a - b);
  const median = sizes.length === 0 ? null : sizes[Math.floor(sizes.length / 2)];
  const reference = rooms ?? median;
  const floor = reference === null ? 0 : reference * IMPLAUSIBLE_SHARE;
  return {
    printed,
    reading,
    used: homes.filter((home) => groupSqft(home.group) >= floor),
    held: homes.filter((home) => groupSqft(home.group) < floor),
    unread,
  };
};

/** Whether every printed home carries its block letter ("F-203, G-201"). */
const eachHomeNamesItsBlock = (printed: string): boolean =>
  printed.split(/[,;&]/).every((part) => /^\s*[A-Za-z]{1,2}\s*-?\s*\d/.test(part));

/** The sum of a unit type's balconies, terraces and verandahs in sq ft, or null. */
export const balconiesTotalSqft = (variant: unknown): number | null => {
  const balconies =
    isRecord(variant) && isRecord(variant.dimensions) ? variant.dimensions.balconies : undefined;
  if (!Array.isArray(balconies)) return null;
  const areas = balconies
    .map((room) => (isRecord(room) ? roomArea(room) : null))
    .filter((area): area is number => area !== null);
  if (areas.length === 0) return null;
  return Math.round(areas.reduce((sum, area) => sum + area, 0) * 100) / 100;
};

/** Every block a unit type's name points at: "Block A - 3rd Floor" is A, "Block
 * A & B" and "Blocks A, B and C" list several. Only "block", "tower" or "wing"
 * count, so "Type A" is not mistaken for a block. */
export const blocksNamedIn = (variantName: string): string[] => {
  const found = new Set<string>();
  for (const match of variantName.matchAll(
    /\b(?:blocks?|towers?|wings?)\s*[-:]?\s*([A-Za-z][A-Za-z0-9]*(?:\s*(?:&|,|\/|\band\b)\s*[A-Za-z][A-Za-z0-9]?\b)*)/gi,
  )) {
    for (const block of match[1].split(/\s*(?:&|,|\/|\band\b)\s*/i)) {
      if (block !== '') found.add(block.toUpperCase());
    }
  }
  return [...found];
};

/** The single block a unit type's name points at; null when it names none or
 * several. */
export const blockNamedIn = (variantName: string): string | null => {
  const found = blocksNamedIn(variantName);
  return found.length === 1 ? found[0] : null;
};

interface RoomLike {
  areaSqft?: unknown;
  lengthFt?: unknown;
  widthFt?: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const positive = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;

/** A room's area: its own figure, else length times width. */
const roomArea = (room: RoomLike): number | null => {
  const area = positive(room.areaSqft);
  if (area !== null) return area;
  const length = positive(room.lengthFt);
  const width = positive(room.widthFt);
  return length !== null && width !== null ? length * width : null;
};

/**
 * A space a plan names as a foyer or lobby, which may be outside the home's door
 * (a private lift lobby). A vestibule is the hall inside the door, so it is a room
 * (Maruti 360, Adani Amaris and Belrosa all put the "foyer" outside and the
 * "vestibule" inside, 2026-10-09).
 */
const FOYER_LIKE = /foyer|lobby/i;

/** A pool, not a room named beside one ("Pool Table Room"). */
const POOL = /\bpool\b(?!\s*(?:table|room|side))/i;

interface RoomReading {
  name: string;
  area: number;
  /** A foyer or lobby, or any space the plan puts outside the home's door. */
  foyerLike: boolean;
  /** True inside the home's door, false outside it (a lift lobby, an arrival by
   * the stairs), null not known. */
  insideHome: boolean | null;
}

const roomReadings = (variant: unknown): RoomReading[] => {
  const dimensions =
    isRecord(variant) && isRecord(variant.dimensions) ? variant.dimensions : undefined;
  const rooms = Array.isArray(dimensions?.rooms) ? dimensions.rooms : [];
  const foyer = dimensions?.foyer;
  const read = (room: unknown, foyerSlot: boolean): RoomReading[] => {
    if (!isRecord(room)) return [];
    const area = roomArea(room);
    if (area === null) return [];
    const insideHome = typeof room.insideHome === 'boolean' ? room.insideHome : null;
    return [
      {
        name: typeof room.name === 'string' ? room.name : 'Foyer',
        area,
        // The foyer slot can hold a vestibule (the reader files a lone foyer-like
        // room there): it is foyer-like only when its name says foyer or lobby.
        // A space marked outside the door is one whatever its name: Shilp
        // Residency's penthouse "Arrival" sits by the stairs, outside the
        // entrance (2026-10-30).
        foyerLike:
          insideHome === false ||
          (typeof room.name === 'string' ? FOYER_LIKE.test(room.name) : foyerSlot),
        insideHome,
      },
    ];
  };
  return [
    ...rooms.flatMap((room) => read(room, false)),
    ...(isRecord(foyer) ? read(foyer, true) : []),
  ];
};

const roundSqft = (value: number): number => Math.round(value * 100) / 100;

/**
 * The sum of a unit type's room sizes, counted the way RERA counts carpet area:
 * the floor inside the home. Every room counts; a foyer or lobby counts only when
 * the plan shows it inside the home's own door (`insideHome`, schema v32), since
 * a lift lobby outside the door is not part of the apartment and RERA does not
 * count it (Adani Belrosa's 357 sq ft "foyer", 2026-10-09). A foyer whose side
 * of the door is not known is left out, so the total never overstates. Balconies,
 * terraces and verandahs never count, nor does a pool (Aristo Aayam's 405 sq ft
 * private pool, 2026-11-05): it stays on the plan as a space, but is no floor. Null
 * when nothing can be added up.
 */
export const roomsTotalSqft = (variant: unknown): number | null => {
  const readings = roomReadings(variant);
  const counted = readings.filter(
    (room) => (!room.foyerLike || room.insideHome === true) && !POOL.test(room.name),
  );
  if (counted.length === 0) return null;
  return roundSqft(counted.reduce((sum, room) => sum + room.area, 0));
};

/**
 * The foyer(s) of a unit type for the RERA panel: their size, their names as
 * printed, and whether they are inside the home (true), outside its door (false)
 * or not known (null, also when several disagree). Null when the type has no
 * measured foyer and nothing marked outside the door.
 */
export const foyerOf = (
  variant: unknown,
): { sqft: number; insideHome: boolean | null; names: string[] } | null => {
  const all = roomReadings(variant).filter((room) => room.foyerLike);
  if (all.length === 0) return null;
  // A foyer known to be inside the door is already in the rooms total; the note
  // is about the one that is not (a private lift lobby), so a home with both a
  // lobby outside and a small foyer inside is not reported as "not known".
  const outside = all.filter((room) => room.insideHome !== true);
  const foyers = outside.length > 0 ? outside : all;
  const sides = new Set(foyers.map((room) => room.insideHome));
  return {
    sqft: roundSqft(foyers.reduce((sum, room) => sum + room.area, 0)),
    insideHome: sides.size === 1 ? [...sides][0] : null,
    names: [...new Set(foyers.map((room) => room.name))],
  };
};

const carpetOf = (variant: Record<string, unknown>): number | null => {
  const areas = Array.isArray(variant.areas) ? variant.areas : [];
  for (const area of areas) {
    if (isRecord(area) && area.basis === 'carpet') {
      // A stated range is no one flat's carpet area (schema v39).
      return area.areaMaxSqft === undefined ? positive(area.areaSqft) : null;
    }
  }
  return null;
};

/** The carpet area a unit type holds, a range's two ends included (schema v39). */
const heldCarpetRange = (
  variant: Record<string, unknown>,
): { min: number; max: number | null } | null => {
  const areas = Array.isArray(variant.areas) ? variant.areas : [];
  for (const area of areas) {
    if (isRecord(area) && area.basis === 'carpet') {
      const min = positive(area.areaSqft);
      return min === null ? null : { min, max: positive(area.areaMaxSqft) ?? null };
    }
  }
  return null;
};

/** Whether the carpet area a unit type holds was added up from its rooms, not stated. */
const carpetIsEstimate = (variant: Record<string, unknown>): boolean => {
  const areas = Array.isArray(variant.areas) ? variant.areas : [];
  return areas.some((area) => isRecord(area) && area.basis === 'carpet' && area.estimated === true);
};

export type CarpetRowStatus = 'same' | 'differs' | 'not_held' | 'unmatched';

export interface CarpetUnitRow {
  variantName: string;
  /** The carpet area we hold for this type, square feet; the lower end of a range. */
  currentSqft: number | null;
  /** The upper end when what we hold is a range; null for one figure. */
  currentMaxSqft: number | null;
  /** True when the held figure was added up from the rooms, not stated. */
  currentEstimated: boolean;
  /** RERA's figure offered for this type, square feet (null when unmatched). The
   * lower end when its registered homes state several (`reraMaxSqft`). */
  reraSqft: number | null;
  /** The upper end when a unit type's registered homes state different carpet
   * areas (schema v40); null for one figure. */
  reraMaxSqft: number | null;
  /** How many of the homes a unit type's printed numbers cover RERA registers,
   * across every registration (schema v40); null when it prints none. */
  registeredHomes: number | null;
  /** The RERA figure's flats, in words. */
  groupLabel: string | null;
  /** How the figure was chosen: a printed flat number, the stated carpet area
   * agreeing exactly (or with its balcony area), the only area in the block, or
   * a suggestion from the room total. */
  how:
    'unit_numbers' | 'flat_number' | 'exact' | 'only_area' | 'rooms' | 'rooms_and_balconies' | null;
  /** The sum of this type's room sizes, square feet: the cross-check figure. */
  roomsTotalSqft: number | null;
  /** The type's foyer: its size and which side of the home's door it is (null: not known). */
  foyer: {
    sqft: number;
    insideHome: boolean | null;
    names: string[];
  } | null;
  /** Rooms total against RERA's carpet area, as a fraction (-0.07 is 7% under). */
  roomsGap: number | null;
  /** True when the rooms total is far enough from RERA's figure to look wrong. */
  roomsGapFlagged: boolean;
  status: CarpetRowStatus;
  /** Plain words for a row that needs explaining. */
  note: string | null;
  /** True when the reviewer chose to keep this type's own figure rather than the
   * RERA figure offered: using RERA's values leaves it as it is. */
  kept: boolean;
  /** True when using RERA's values saves the rooms total, marked ~, because the
   * type holds no carpet area and none of RERA's is taken. */
  estimateFromRooms: boolean;
}

const withCarpet = (
  variant: Record<string, unknown>,
  sqft: number,
  estimated = false,
  maxSqft: number | null = null,
): Record<string, unknown> => {
  const areas = Array.isArray(variant.areas) ? [...variant.areas] : [];
  const index = areas.findIndex((area) => isRecord(area) && area.basis === 'carpet');
  // A stated figure carries no marker, so writing one over an estimate clears it.
  const carpet = {
    basis: 'carpet',
    areaSqft: sqft,
    ...(maxSqft === null ? {} : { areaMaxSqft: maxSqft }),
    ...(estimated ? { estimated: true } : {}),
  };
  if (index >= 0) areas[index] = carpet;
  else areas.push(carpet);
  return { ...variant, areas };
};

/** The unit type with RERA's balcony and terrace area as its own (a stated one). */
const withBalcony = (variant: Record<string, unknown>, sqft: number): Record<string, unknown> => {
  const areas = Array.isArray(variant.areas) ? [...variant.areas] : [];
  const index = areas.findIndex((area) => isRecord(area) && area.basis === 'balcony');
  const balcony = { basis: 'balcony', areaSqft: sqft };
  if (index >= 0) areas[index] = balcony;
  else areas.push(balcony);
  return { ...variant, areas };
};

/**
 * Sets each unit type's carpet area to the total of its room sizes (rooms only, not
 * balconies, a foyer only when inside the home), marked as an estimate, replacing whatever carpet area it
 * held. A unit type with no room sizes to add up is left exactly as it is. An
 * admin's explicit choice (`DECISIONS.md` 2026-10-08): a rooms total can sit
 * several percent either side of the carpet area a regulator states.
 */
export const roomsTotalsAsCarpet = (
  variants: unknown,
): {
  variants: Record<string, unknown>[];
  changed: string[];
  skipped: string[];
} => {
  const list = (Array.isArray(variants) ? variants : []).filter(
    (variant): variant is Record<string, unknown> =>
      isRecord(variant) && typeof variant.variantName === 'string',
  );
  const changed: string[] = [];
  const skipped: string[] = [];
  const next = list.map((variant) => {
    const total = roomsTotalSqft(variant);
    if (total === null) {
      skipped.push(variant.variantName as string);
      return variant;
    }
    changed.push(variant.variantName as string);
    return withCarpet(variant, Math.round(total), true);
  });
  return { variants: next, changed, skipped };
};

export interface CarpetComparison {
  groups: RegulatorCarpetGroup[];
  rows: CarpetUnitRow[];
  /** The full unit-type list with RERA's carpet area set on the matched types
   * that differ, or null when nothing would change. */
  proposedVariants: Record<string, unknown>[] | null;
}

const decimalsOf = (value: number): number => {
  const text = String(value);
  const point = text.indexOf('.');
  return point < 0 ? 0 : text.length - point - 1;
};

/**
 * Whether a carpet area a brochure states is exactly this RERA group's, as a
 * brochure prints it. RERA gives square metres to two decimals; brochures convert
 * them with the exact factor or a rounded one (Avant prints RERA's 212.89 sq m as
 * 2,290.70 sq ft, which is x 10.76, 2026-10-13). Within the printed figure's own
 * rounding, plus RERA's (0.005 sq m is 0.054 sq ft), it is the same figure. The
 * rounded factors are used only to recognise a printed figure here; what is stored
 * is always converted once, exactly (`groupSqft`).
 */
const statesExactly = (group: RegulatorCarpetGroup, stated: number): boolean => {
  const tolerance = 0.5 * 10 ** -Math.min(decimalsOf(stated), 2) + 0.06;
  return [
    groupSqft(group),
    ...PRINTED_SQFT_PER_SQM.map((factor) => Math.round(group.carpetAreaSqm * factor * 100) / 100),
  ].some((figure) => Math.abs(figure - stated) <= tolerance);
};

/** The balcony and terrace area a unit type states (not one added up), sq ft. */
const statedBalconyOf = (variant: Record<string, unknown>): number | null => {
  const areas = Array.isArray(variant.areas) ? variant.areas : [];
  for (const area of areas) {
    if (isRecord(area) && area.basis === 'balcony' && area.estimated !== true) {
      return area.areaMaxSqft === undefined ? positive(area.areaSqft) : null;
    }
  }
  return null;
};

/** Two stated balcony areas agree within RERA's per-flat differences. */
const balconiesAgree = (a: number, b: number): boolean =>
  Math.abs(a - b) <= Math.max(BALCONY_AGREE_SQFT, BALCONY_AGREE_RATIO * Math.max(a, b));

const sqftText = (value: number): string =>
  `${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })} sq ft`;

/**
 * Sets the regulator's carpet areas beside a property's unit types. `variants` is
 * the unit-type list we would publish (a submission's candidate, else the live
 * one).
 *
 * A RERA figure is offered only on evidence, never as "the nearest" of several
 * (2026-10-13: Avant's Block A types were given Block B figures that were merely
 * nearer to their measured balconies):
 *
 * - a flat number the unit type's name prints;
 * - the carpet area the unit type states, matching RERA's exactly as printed, or
 *   within RERA's own flat-to-flat differences (0.5%) when the stated balcony
 *   area agrees too; a stated balcony area that disagrees rules a group out;
 * - with no carpet area stated, the room total, but only inside the block the
 *   name gives and only when one RERA area is clearly nearer than any other;
 * - with no block named either, the room sizes and the balconies together
 *   (`jointBest`), only when one figure fits both clearly better than any other
 *   (owner, 2026-10-15: the matching is to find RERA's closest flat);
 * - a held figure that agrees with a group is set aside when the rooms and the
 *   balconies both point clearly elsewhere: a figure once taken from RERA agrees
 *   exactly with the flat it came from, right or wrong.
 *
 * One unit type can own several RERA groups (Avant's type 2.2 is three, a few
 * square feet apart). A group two unit types claim on equal evidence goes to
 * neither and is named on both rows, so a person decides.
 */
export const compareCarpetAreas = (
  groups: RegulatorCarpetGroup[],
  variants: unknown,
  options: {
    /** Unit types, by name, whose own carpet area the reviewer keeps: their RERA
     * figure is still shown, but using RERA's values leaves them unchanged. */
    keep?: readonly string[];
  } = {},
): CarpetComparison => {
  const keep = new Set(options.keep ?? []);
  const list = (Array.isArray(variants) ? variants : []).filter(
    (variant): variant is Record<string, unknown> =>
      isRecord(variant) && typeof variant.variantName === 'string',
  );
  const blocksListed = new Set(groups.map((group) => group.block));
  // A flat number with no block letter ("201", "1802") says nothing of blocks, so
  // a block in a unit type's name cannot narrow RERA's areas (The Capstone,
  // 2026-10-18: "Block A & B" found no flats "in block A").
  const lettered = groups.some((group) => group.block !== null);

  interface Plan {
    variant: Record<string, unknown>;
    variantName: string;
    currentSqft: number | null;
    currentEstimated: boolean;
    rooms: number | null;
    /** The carpet area the type states (not an estimate). */
    stated: number | null;
    statedBalcony: number | null;
    measuredBalconies: number | null;
    named: string | null;
    candidates: RegulatorCarpetGroup[];
    /** What its printed homes find in RERA's list (schema v40), when it prints any. */
    homes: HomesMatch | null;
    /** The homes it prints when RERA lists none of them: said on its row, and
     * the other evidence is tried instead. */
    unlistedHomes: string | null;
    note: string | null;
    /** Sentences about how the groups were narrowed, said on the row. */
    hints: string[];
    /** A figure chosen without claims: the only area, or by the room total. */
    direct: {
      group: RegulatorCarpetGroup;
      how: 'only_area' | 'rooms' | 'rooms_and_balconies';
    } | null;
  }
  interface Claim {
    plan: Plan;
    group: RegulatorCarpetGroup;
    /** 3 a printed flat number, 2.5 an exact figure whose balcony agrees too,
     * 2 an exact or balcony-confirmed figure, 1 only close. */
    level: 1 | 2 | 2.5 | 3;
  }
  const claims: Claim[] = [];

  /** Among groups with one carpet figure, the one whose balcony the measured ones
   * clearly point at, else the one with the most flats. */
  const pickAmong = (
    same: RegulatorCarpetGroup[],
    measured: number | null,
  ): RegulatorCarpetGroup => {
    const byFlats = [...same].sort((a, b) => b.flatCount - a.flatCount);
    if (measured === null || same.length < 2) return byFlats[0];
    const scored = same
      .map((group) => {
        const exclusive = groupExclusiveSqft(group);
        return {
          group,
          gap:
            exclusive === null
              ? Infinity
              : Math.abs(exclusive - measured) / Math.max(exclusive, measured, 1),
        };
      })
      .sort((a, b) => a.gap - b.gap);
    const [best, next] = scored;
    return best.gap <= MEASURED_BALCONY_CLOSE &&
      (next === undefined || next.gap >= best.gap * 2 + MEASURED_BALCONY_CLOSE)
      ? best.group
      : byFlats[0];
  };

  /** How badly a group fits a unit type's rooms and balconies (0 is a perfect
   * fit); null without a rooms total. */
  const jointScore = (
    plan: Plan,
    group: RegulatorCarpetGroup,
  ): { score: number; balconies: boolean } | null => {
    if (plan.rooms === null) return null;
    const share = plan.rooms / groupSqft(group);
    let score = Math.abs(Math.log(share / EXPECTED_ROOMS_SHARE));
    if (share > 1) score += ROOMS_OVERSHOOT_WEIGHT * Math.log(share);
    const exclusive = groupExclusiveSqft(group);
    const measured = plan.measuredBalconies;
    const balconies = exclusive !== null && measured !== null && exclusive > 0;
    if (balconies) score += Math.abs(Math.log(measured / exclusive));
    return { score, balconies };
  };

  /** The figure the rooms and balconies fit best among `candidates`, when it is
   * clearly better than any other: its groups (mirror flats a few square feet
   * apart are one figure), its score, whether balconies were part of it, and the
   * score of the next figure. Null when nothing fits clearly. */
  const jointBest = (
    plan: Plan,
    candidates: RegulatorCarpetGroup[],
  ): {
    groups: RegulatorCarpetGroup[];
    score: number;
    balconies: boolean;
  } | null => {
    const scored = candidates
      .map((group) => ({ group, fit: jointScore(plan, group) }))
      .filter(
        (
          entry,
        ): entry is {
          group: RegulatorCarpetGroup;
          fit: { score: number; balconies: boolean };
        } => entry.fit !== null,
      )
      .sort((a, b) => a.fit.score - b.fit.score);
    const [best] = scored;
    if (!best) return null;
    const sameFigure = (group: RegulatorCarpetGroup): boolean => {
      const a = groupSqft(group);
      const b = groupSqft(best.group);
      if (Math.abs(a - b) / Math.max(a, b) > JOINT_SAME_FIGURE) return false;
      const x = groupExclusiveSqft(group);
      const y = groupExclusiveSqft(best.group);
      return (
        x === null || y === null || Math.abs(x - y) / Math.max(x, y, 1) <= JOINT_SAME_FIGURE * 2.5
      );
    };
    const same = scored.filter((entry) => sameFigure(entry.group));
    const next = scored.find((entry) => !sameFigure(entry.group));
    if (
      next &&
      (next.fit.score < best.fit.score + JOINT_MARGIN ||
        next.fit.score < best.fit.score * JOINT_SEPARATION)
    ) {
      return null;
    }
    return {
      groups: same.map((entry) => entry.group),
      score: best.fit.score,
      balconies: best.fit.balconies,
    };
  };

  // The kinds of home that state each group's carpet area exactly.
  const statedByKind = new Map<RegulatorCarpetGroup, Set<string>>();
  for (const variant of list) {
    const stated = carpetOf(variant);
    if (stated === null || carpetIsEstimate(variant)) continue;
    for (const group of groups) {
      if (!statesExactly(group, stated)) continue;
      statedByKind.set(
        group,
        (statedByKind.get(group) ?? new Set()).add(kindNamedIn(variant.variantName as string)),
      );
    }
  }

  // 1. What each unit type has to go on, and the groups it can claim.
  const plans: Plan[] = list.map((variant): Plan => {
    const variantName = variant.variantName as string;
    const currentSqft = carpetOf(variant);
    const currentEstimated = carpetIsEstimate(variant);
    const namedBlocks = lettered ? blocksNamedIn(variantName) : [];
    const named = namedBlocks.length > 0 ? namedBlocks.join(' & ') : null;
    const plan: Plan = {
      variant,
      variantName,
      currentSqft,
      currentEstimated,
      rooms: roomsTotalSqft(variant),
      stated: currentSqft !== null && !currentEstimated ? currentSqft : null,
      statedBalcony: statedBalconyOf(variant),
      measuredBalconies: balconiesTotalSqft(variant),
      named,
      candidates:
        namedBlocks.length > 0
          ? groups.filter((group) => group.block !== null && namedBlocks.includes(group.block))
          : groups,
      homes: null,
      unlistedHomes: null,
      note: null,
      hints: [],
      direct: null,
    };
    if (groups.length === 0) return plan; // Said once, above the table.
    // The homes a unit type covers are the surest evidence there is: each one
    // is a flat RERA lists, under whichever registration holds it (schema v40).
    if (typeof variant.unitNumbers === 'string' && variant.unitNumbers.trim() !== '') {
      // Within the blocks its name states: Shaligram Luxuria's "Block A & B -
      // 4 BHK" prints "101 TO 1201" with no block, and blocks C and D have
      // their own, smaller 101 (2026-10-20).
      // Homes that print their own block are looked for in those blocks, whatever
      // the name manages to say: Shilp Residency's "Blocks F – 203 & 204, G, H, I
      // – 201 & 204" reads as block F alone, which found 2 of its 8 homes.
      const homes = matchHomes(
        variant.unitNumbers,
        variantName,
        eachHomeNamesItsBlock(variant.unitNumbers) ? groups : plan.candidates,
        plan.rooms,
      );
      if (homes.used.length + homes.held.length > 0) {
        plan.homes = homes;
        return plan;
      }
      // Printed homes RERA does not list are not the end of it (owner,
      // 2026-11-01: "we cannot always rely on the unit numbers"): the name, a
      // stated area, the rooms and balconies are tried below, and the row says
      // the numbers were not found.
      plan.unlistedHomes = variant.unitNumbers;
    }
    if (plan.candidates.length === 0) {
      plan.note = `RERA lists no flats in block ${named}.`;
      return plan;
    }

    const printed = flatsNamedIn(variantName, named);
    const byFlat =
      printed.size === 0
        ? []
        : plan.candidates.filter((candidate) =>
            [...(candidate.flats ?? []), candidate.firstFlat, candidate.lastFlat].some((flat) =>
              printed.has(flatKey(flat)),
            ),
          );
    if (byFlat.length > 0) {
      // A printed flat number and a stated carpet area that is exactly another
      // group's are two pieces of evidence that disagree: neither wins (Anamika's
      // "Unit 201" types state the carpet area RERA gives flat 202, 2026-10-13).
      const stated = plan.stated;
      const elsewhere =
        stated === null || byFlat.some((group) => statesExactly(group, stated))
          ? []
          : plan.candidates.filter(
              (group) => !byFlat.includes(group) && statesExactly(group, stated),
            );
      if (stated !== null && elsewhere.length > 0) {
        plan.note = `The flat number in this unit type's name points to ${byFlat.map(describeGroup).join('; ')}, but the carpet area it states (${sqftText(stated)}) is exactly ${elsewhere.map(describeGroup).join('; ')}. The two disagree, so none is offered: check the brochure.`;
        return plan;
      }
      for (const group of byFlat) claims.push({ plan, group, level: 3 });
      return plan;
    }

    // The floor its name prints (a duplex "30th Floor", a typical "4th to 9th
    // Floor") narrows RERA's groups to the flats on that floor, when those are
    // one carpet figure and do not contradict a figure the type states.
    const floors = floorsNamedIn(variantName);
    if (floors !== null) {
      const onFloors = groupsOnFloors(plan.candidates, floors);
      const sizes = onFloors.map(groupSqft);
      const oneFigure =
        sizes.length > 0 &&
        Math.max(...sizes) - Math.min(...sizes) <=
          Math.max(SAME_TOLERANCE_SQFT, SPREAD_RATIO * Math.max(...sizes));
      const stated = plan.stated;
      const agrees =
        stated === null ||
        onFloors.some(
          (group) =>
            statesExactly(group, stated) ||
            Math.abs(groupSqft(group) - stated) / stated <= SPREAD_RATIO,
        );
      if (oneFigure && agrees && onFloors.length < plan.candidates.length) {
        plan.candidates = onFloors;
        plan.hints.push(
          `The floor in this unit type's name points to the flats on ${floors.from === floors.to ? `floor ${floors.from}` : `floors ${floors.from} to ${floors.to}`}: ${onFloors.map(describeGroup).join('; ')}.`,
        );
      }
    }

    if (plan.stated !== null) {
      const stated = plan.stated;
      // The figure a unit type holds is often RERA's own, taken earlier, and then
      // "agrees exactly" with the group it came from whatever the flat really is
      // (Maruti 360's 5 BHK penthouse held Block A's 5,255 sq ft, chosen when its
      // rooms were read twice, 2026-10-15). When the rooms and the balconies both
      // point clearly at another figure and not at all at the held one, the held
      // one is not evidence: the joint fit is offered, labelled, to be checked.
      // The groups the held figure agrees with, exactly or within RERA's own
      // flat-to-flat spread; when it agrees with none, it is no evidence at all.
      const exactly = plan.candidates.filter(
        (group) =>
          statesExactly(group, stated) ||
          Math.abs(groupSqft(group) - stated) / stated <= SPREAD_RATIO,
      );
      const joint = jointBest(plan, plan.candidates);
      if (
        joint !== null &&
        joint.balconies &&
        exactly.every(
          (group) =>
            !joint.groups.includes(group) &&
            (jointScore(plan, group)?.score ?? 0) >= joint.score + JOINT_CONTRADICTS,
        )
      ) {
        plan.direct = {
          group: pickAmong(joint.groups, plan.measuredBalconies),
          how: 'rooms_and_balconies',
        };
        const measured = `its room sizes (${Math.round(plan.rooms ?? 0).toLocaleString('en-IN')} sq ft) and balconies (${Math.round(plan.measuredBalconies ?? 0).toLocaleString('en-IN')} sq ft)`;
        plan.note =
          exactly.length > 0
            ? `The carpet area this unit type holds (${sqftText(stated)}) is RERA's figure for ${exactly.map(describeGroup).join('; ')}, but ${measured} do not fit that flat.`
            : `The carpet area this unit type holds (${sqftText(stated)}) is no RERA flat's; ${measured} point clearly at one.`;
        return plan;
      }
      for (const group of plan.candidates) {
        const exact = statesExactly(group, stated);
        const close = Math.abs(groupSqft(group) - stated) / stated <= SPREAD_RATIO;
        if (!exact && !close) continue;
        const exclusive = groupExclusiveSqft(group);
        if (plan.statedBalcony !== null && exclusive !== null) {
          if (balconiesAgree(plan.statedBalcony, exclusive)) {
            claims.push({ plan, group, level: exact ? 2.5 : 2 });
            continue;
          }
          // RERA's figure is the whole exclusive area: balcony, verandah, open
          // terrace and (Amaris) the utility yard. A brochure that states only the
          // balcony states a part of it, which is no evidence either way; only a
          // stated balcony larger than RERA's whole rules the flat out (Amaris's
          // 4BHK Type C states 132.18 + 42.84 utility = RERA's 175.02, 2026-10-15).
          if (
            plan.statedBalcony >
            exclusive + Math.max(BALCONY_AGREE_SQFT, BALCONY_AGREE_RATIO * exclusive)
          ) {
            continue;
          }
        }
        claims.push({ plan, group, level: exact ? 2 : 1 });
      }
      return plan;
    }

    // No carpet area stated: the room total is only a rough guide.
    // A typical floor's unit type is never offered a figure RERA gives only to
    // its block's top-floor flats: that is the penthouse (Treetop, 2026-11-01:
    // printed rooms 25% over RERA's carpet put both typical types nearest
    // block B's 2,681 sq ft penthouse, B-1201). Flat numbers or a stated area
    // still reach it.
    const kind = kindNamedIn(variantName);
    const ofKind =
      kind === 'typical' ? withoutTopFloorOnly(plan.candidates, groups) : plan.candidates;
    // A figure another kind of home states exactly is that home's, not offered
    // to this one by its room total alone (owner, 2026-11-02: a duplex's rooms
    // were nearest the 3,836 sq ft its penthouse states).
    const notAnotherKinds = (from: RegulatorCarpetGroup[]): RegulatorCarpetGroup[] => {
      const free = from.filter(
        (group) => ![...(statedByKind.get(group) ?? [])].some((other) => other !== kind),
      );
      return free.length > 0 ? free : from;
    };
    let pool = notAnotherKinds(ofKind);
    if (pool.length < ofKind.length) {
      plan.hints.push(
        `${ofKind
          .filter((group) => !pool.includes(group))
          .map(describeGroup)
          .join(
            '; ',
          )} is the carpet area another kind of home in this project states, so it is not offered here.`,
      );
    }
    // Only one area in the block as RERA lists it, not one left by setting a
    // penthouse aside: that one is still chosen by the rooms below.
    if (plan.candidates.length === 1) {
      plan.direct = { group: plan.candidates[0], how: 'only_area' };
      return plan;
    }
    const reference = plan.rooms ?? currentSqft;
    // With no block named, the rooms and balconies together first; when the
    // balconies do not tell the figures apart (2 BHK Type B, 2026-10-25: 670 and
    // 849 sq ft both carry 24 sq ft, and rooms of 659 sq ft alone never clear the
    // joint margin), the room total decides as it does inside a named block, as
    // long as the balconies do not point clearly at another figure.
    const acrossBlocks = named === null && blocksListed.size > 1;
    if (acrossBlocks) {
      const joint = jointBest(plan, pool);
      if (joint !== null && joint.balconies) {
        plan.direct = {
          group: pickAmong(joint.groups, plan.measuredBalconies),
          how: 'rooms_and_balconies',
        };
        return plan;
      }
      if (plan.rooms === null) {
        plan.note = `RERA lists ${pool.length} different carpet areas across this project, and nothing in this unit type's name says which block it is in, so none is offered. Enter the carpet area the brochure states (or put the block in the unit type's name) and RERA's figure is then matched to it.`;
        return plan;
      }
    }
    if (reference === null) {
      plan.note =
        "RERA lists several carpet areas here. Enter this type's carpet area or its room sizes so one can be chosen.";
      return plan;
    }
    // Groups within RERA's own flat-to-flat differences are one figure (The
    // Capstone's 2,408 and 2,413 sq ft); choose figures by the rooms.
    const figuresOf = (from: RegulatorCarpetGroup[]): RegulatorCarpetGroup[][] => {
      const figures: RegulatorCarpetGroup[][] = [];
      for (const group of [...from].sort((a, b) => groupSqft(a) - groupSqft(b))) {
        const last = figures[figures.length - 1];
        const gap = last ? Math.abs(groupSqft(last[0]) - groupSqft(group)) : Infinity;
        if (last && (gap <= SAME_TOLERANCE_SQFT || gap / groupSqft(group) <= SPREAD_RATIO)) {
          last.push(group);
        } else {
          figures.push([group]);
        }
      }
      return figures;
    };
    // Measured balconies are too rough to choose by, but more than twice a
    // figure's RERA balcony area is another kind of home (Maruti 360's penthouse
    // terraces against its duplex's balconies).
    const measured = plan.measuredBalconies;
    const consistent = (group: RegulatorCarpetGroup): boolean => {
      const exclusive = groupExclusiveSqft(group);
      // Only too much counts against a figure: a reading often misses a
      // balcony, but does not invent a terrace.
      return measured === null || exclusive === null || measured <= BALCONY_CONTRADICTS * exclusive;
    };
    const rank = (from: RegulatorCarpetGroup[]) =>
      figuresOf(from)
        .map((same) => same.filter(consistent))
        .filter((same) => same.length > 0)
        .map((same) => ({
          same,
          gap: Math.abs(groupSqft(same[0]) - reference) / reference,
        }))
        .sort((a, b) => a.gap - b.gap);
    const fits = (figures: ReturnType<typeof rank>): boolean =>
      figures.length > 0 && figures[0].gap <= MAX_DISTANCE_RATIO;
    let ranked = rank(pool);
    // A top-floor figure is set aside only because a typical flat usually has a
    // better one. With none that fits, it is tried before saying nothing does, so
    // a name we do not know as a top-floor home is not left without its figure.
    if (!fits(ranked) && ofKind.length < plan.candidates.length) {
      const wider = notAnotherKinds(plan.candidates);
      const retried = rank(wider);
      if (fits(retried)) {
        pool = wider;
        ranked = retried;
        plan.hints.push(
          'Nothing else fits, so a figure RERA gives only to the top floor is offered: check that this is that home.',
        );
      }
    }
    const [best, next] = ranked;
    const own = Math.round(reference).toLocaleString('en-IN');
    const listed = pool
      .map((candidate) => Math.round(groupSqft(candidate)).toLocaleString('en-IN'))
      .join(', ');
    if (best === undefined) {
      // Every figure was ruled out by its balcony, not by the rooms: saying the
      // rooms are "not close" sends a reviewer to check the wrong thing.
      plan.note = `The balconies and terraces measured (${Math.round(measured ?? 0).toLocaleString('en-IN')} sq ft) are more than twice RERA's for every carpet area this type could be (${listed} sq ft), so none is offered. Check which spaces are its balconies, or give its flat numbers.`;
      return plan;
    }
    if (best.gap > MAX_DISTANCE_RATIO) {
      plan.note = `The room sizes add up to ${own} sq ft, which is not close to any RERA carpet area for this type (${listed} sq ft), so none is offered. Check the sizes and their unit.`;
      return plan;
    }
    if (next && next.gap < best.gap * ROOMS_SEPARATION) {
      plan.note = `The room sizes add up to ${own} sq ft, and two RERA carpet areas are about equally close to that, so none is offered. Enter the carpet area the brochure states.`;
      return plan;
    }
    // Across blocks, the nearest figure is taken only where the rooms sit just
    // under it, as printed rooms do: rooms over RERA's carpet area are not that
    // flat (Maruti 360's duplex, whose inflated rooms were nearest a figure that
    // was not its flat), and rooms far under it are another home.
    // Nor for a home on several levels: a level its rooms missed lands them on a
    // smaller flat (a Maruti 360 draft's 4 BHK Duplex, rooms 3,791 sq ft, fell on
    // block B's 3,794 sq ft 5 BHKs; its flat is 5,425).
    if (acrossBlocks) {
      const share = reference / groupSqft(best.same[0]);
      // Rooms read a few percent either way, so the next figure must be well
      // further away: Trident Experia's 855 and 868 sq ft (1.5% apart) went to
      // three unit types alike by rooms of 841 to 843 (2026-10-25).
      if (next && next.gap - best.gap < ACROSS_BLOCKS_MIN_LEAD) {
        plan.note = `The room sizes add up to ${own} sq ft, and RERA's ${Math.round(groupSqft(best.same[0])).toLocaleString('en-IN')} and ${Math.round(groupSqft(next.same[0])).toLocaleString('en-IN')} sq ft are too close together for the rooms to choose between, and nothing in this unit type's name says which block it is in, so none is offered. Enter the carpet area the brochure states (or put the block in the unit type's name).`;
        return plan;
      }
      if (share > 1 || share < ACROSS_BLOCKS_MIN_SHARE || kindNamedIn(variantName) !== 'typical') {
        plan.note = `RERA lists ${pool.length} different carpet areas across this project, and nothing in this unit type's name says which block it is in, so none is offered. Enter the carpet area the brochure states (or put the block in the unit type's name) and RERA's figure is then matched to it.`;
        return plan;
      }
    }
    if (acrossBlocks && measured !== null) {
      // How far the measured balconies are from a group's balcony and terrace
      // area; a group that states none says nothing either way.
      const balconyMiss = (group: RegulatorCarpetGroup): number => {
        const exclusive = groupExclusiveSqft(group);
        return exclusive === null || exclusive <= 0 || measured <= 0
          ? 0
          : Math.abs(Math.log(measured / exclusive));
      };
      const ownMiss = Math.min(...best.same.map(balconyMiss));
      const others = pool.filter((group) => !best.same.includes(group));
      const elsewhere = others.length === 0 ? Infinity : Math.min(...others.map(balconyMiss));
      if (elsewhere + JOINT_MARGIN < ownMiss) {
        plan.note = `The room sizes (${own} sq ft) are nearest RERA's ${Math.round(groupSqft(best.same[0])).toLocaleString('en-IN')} sq ft, but the measured balconies (${Math.round(measured).toLocaleString('en-IN')} sq ft) point at another figure, and nothing in this unit type's name says which block it is in, so none is offered. Enter the carpet area the brochure states (or put the block in the unit type's name).`;
        return plan;
      }
    }
    plan.direct = {
      group: pickAmong(best.same, plan.measuredBalconies),
      how: 'rooms',
    };
    return plan;
  });

  // 2. Each group goes to the one unit type with the strongest claim on it; a tie
  //    goes to neither.
  const owned = new Map<Plan, { group: RegulatorCarpetGroup; level: number }[]>();
  const undecided = new Map<Plan, { group: RegulatorCarpetGroup; with: string[] }[]>();
  const claimsByGroup = new Map<RegulatorCarpetGroup, Claim[]>();
  for (const claim of claims) {
    claimsByGroup.set(claim.group, [...(claimsByGroup.get(claim.group) ?? []), claim]);
  }
  for (const [group, groupClaims] of claimsByGroup) {
    const top = Math.max(...groupClaims.map((claim) => claim.level));
    const winners = [
      ...new Set(groupClaims.filter((claim) => claim.level === top).map((claim) => claim.plan)),
    ];
    // Flat numbers are exact: types printing flats of one group share its figure
    // (Kimana's third floor and typical floors are one RERA area).
    if (winners.length === 1 || top === 3) {
      for (const plan of winners) {
        owned.set(plan, [...(owned.get(plan) ?? []), { group, level: top }]);
      }
      continue;
    }
    for (const plan of winners) {
      undecided.set(plan, [
        ...(undecided.get(plan) ?? []),
        {
          group,
          with: winners.filter((other) => other !== plan).map((other) => other.variantName),
        },
      ]);
    }
  }
  // Two types sharing a figure chosen by their room totals is said on both rows.
  const directOwners = new Map<RegulatorCarpetGroup, string[]>();
  for (const plan of plans) {
    if (plan.direct?.how === 'rooms' || plan.direct?.how === 'rooms_and_balconies') {
      directOwners.set(plan.direct.group, [
        ...(directOwners.get(plan.direct.group) ?? []),
        plan.variantName,
      ]);
    }
  }

  // 3. The rows, and what using RERA's values would change.
  const proposed: Record<string, unknown>[] = [];
  let changes = 0;
  const rows = plans.map((plan): CarpetUnitRow => {
    const { variant, variantName, currentSqft, currentEstimated, rooms } = plan;
    let group: RegulatorCarpetGroup | null = null;
    let how: CarpetUnitRow['how'] = null;
    const notes: string[] = [...(plan.note ? [plan.note] : []), ...plan.hints];
    const mine = owned.get(plan) ?? [];
    if (plan.unlistedHomes !== null) {
      notes.unshift(
        `RERA lists none of the homes this unit type covers (${plan.unlistedHomes}); check the numbers against the brochure and the registrations held.`,
      );
    }
    const confirmed = mine.filter((entry) => entry.level >= 2);
    const onlyClose = mine.filter((entry) => entry.level === 1);
    const ties = undecided.get(plan) ?? [];
    // The balcony is named as evidence only where it agreed with RERA's whole
    // exclusive area, not where it is a part of it.
    const evidence = mine.some((entry) => entry.level === 2.5) ? ' and balcony area' : '';

    let maxSqft: number | null = null;
    let homeBalcony: number | null = null;
    const homes = plan.homes;
    if (homes !== null && homes.used.length > 0) {
      const sizes = homes.used.map((home) => groupSqft(home.group));
      const low = Math.min(...sizes);
      const high = Math.max(...sizes);
      group = homes.used.find((home) => groupSqft(home.group) === low)?.group ?? null;
      // Under a square foot apart is one figure, not a range: mirror flats that
      // read "976 sq ft to 976 sq ft" (Shilp Residency, 2026-11-02).
      maxSqft = high - low >= 1 ? high : null;
      how = 'unit_numbers';
      // RERA's balcony and terrace area goes with a single carpet figure only.
      // Where the homes state different exclusive areas (Blue Bell's ground-floor
      // homes have terraces of 15 to 111 m² against 6.5 m² on its typical
      // floors), the figure most homes state is written, the typical floors',
      // and the others are named in a note (owner, 2026-11-07). A tie writes none.
      const balconyHomes = new Map<number, number>();
      for (const home of homes.used) {
        const figure = groupExclusiveSqft(home.group);
        if (figure !== null) {
          balconyHomes.set(figure, (balconyHomes.get(figure) ?? 0) + 1);
        }
      }
      const byHomes = [...balconyHomes].sort((x, y) => y[1] - x[1]);
      if (
        maxSqft === null &&
        byHomes.length > 0 &&
        (byHomes.length === 1 || byHomes[0][1] > byHomes[1][1])
      ) {
        homeBalcony = byHomes[0][0];
        if (byHomes.length > 1) {
          const others = byHomes.slice(1);
          const otherHomes = others.reduce((sum, [, count]) => sum + count, 0);
          notes.push(
            `Balcony and terrace: ${sqftText(homeBalcony)}, the figure ${byHomes[0][1]} of the ${byHomes[0][1] + otherHomes} homes state (the typical floors). The others state ${others
              .map(
                ([figure, count]) =>
                  `${sqftText(figure)} (${count === 1 ? '1 home' : `${count} homes`})`,
              )
              .join(', ')}.`,
          );
        }
      }
      const phases = [...new Set(homes.used.map((home) => home.group.phase).filter(Boolean))];
      const figure = maxSqft === null ? sqftText(low) : `${sqftText(low)} to ${sqftText(high)}`;
      const flatsSaid =
        homes.used.length <= 4
          ? homes.used.map((home) => withoutLabel(home.flat)).join(', ')
          : `${homes.used.length} homes`;
      notes.push(
        homes.reading === 'top_floor'
          ? `${homes.printed} is a position on the floor plan; as a penthouse this is the top floor's ${flatsSaid}: ${figure}.`
          : homes.reading === 'floors_named'
            ? `${homes.printed} repeats on the floors its name gives: ${flatsSaid}, ${figure}${maxSqft === null ? '' : ' (its homes state different carpet areas)'}.`
            : `RERA registers ${homes.used.length} of the homes this unit type covers (${homes.printed})${phases.length > 0 ? `, under ${phases.join(', ')}` : ''}: ${figure}${maxSqft === null ? '' : ', as a range: its homes state different carpet areas'}.`,
      );
    }
    // Which homes state which figure, so a home that does not belong can be seen:
    // Shilp's F-1401 is 991 sq ft in RERA, where its other penthouses are 1,301.
    if (homes !== null && maxSqft !== null) {
      const byFigure = new Map<number, string[]>();
      for (const home of homes.used) {
        const figure = groupSqft(home.group);
        byFigure.set(figure, [...(byFigure.get(figure) ?? []), home.flat]);
      }
      notes.push(
        `${[...byFigure]
          .sort(([a], [b]) => a - b)
          .map(
            ([figure, flats]) =>
              `${sqftText(figure)}: ${flats.length <= 2 ? flats.join(', ') : `${flats.length} homes`}`,
          )
          .join('; ')}.`,
      );
    }
    if (homes !== null && homes.held.length > 0) {
      notes.push(
        `Held back for a look: ${homes.held.map((home) => `${home.flat} (${sqftText(groupSqft(home.group))}${home.group.phase ? `, ${home.group.phase}` : ''})`).join(', ')}, far smaller than the rest of these homes. RERA may list them wrongly; they are left out of the figure.`,
      );
    }
    if (homes !== null && homes.unread.length > 0) {
      notes.push(
        `Not read as home numbers: ${homes.unread.join('; ')}. Correct them in the unit type.`,
      );
    }
    if (homes !== null) {
      // Decided by its homes alone; nothing below applies.
    } else if (confirmed.length > 0) {
      const stated = plan.stated;
      const ordered = confirmed
        .map((entry) => entry.group)
        .sort(
          (a, b) =>
            b.flatCount - a.flatCount ||
            (stated === null
              ? 0
              : Math.abs(groupSqft(a) - stated) - Math.abs(groupSqft(b) - stated)),
        );
      group = ordered[0];
      how = confirmed.some((entry) => entry.level === 3) ? 'flat_number' : 'exact';
      const flats = ordered.reduce((sum, item) => sum + item.flatCount, 0);
      notes.push(
        how === 'flat_number'
          ? `${ordered.map(describeGroup).join('; ')}. Matched by the flat numbers this unit type's name prints.`
          : ordered.length === 1
            ? `${describeGroup(group)}. Matched: the carpet area${evidence} this unit type states ${evidence ? 'agree' : 'agrees'} with RERA's.`
            : `${flats} flats in ${ordered.length} RERA groups: ${ordered.map(describeGroup).join('; ')}. Matched: the carpet area${evidence} this unit type states ${evidence ? 'agree' : 'agrees'} with each; RERA's figure for the most flats is used.`,
      );
    } else if (plan.direct) {
      group = plan.direct.group;
      how = plan.direct.how;
      if (how === 'rooms_and_balconies') {
        const shared = (directOwners.get(group) ?? []).filter((name) => name !== variantName);
        const jointShare = rooms === null ? null : Math.round((rooms / groupSqft(group)) * 100);
        notes.push(
          `${describeGroup(group)}. The closest RERA flat by room sizes and balconies together: the rooms come to ${jointShare}% of its carpet area (printed rooms leave out internal walls and stairs), and its balcony and terrace area is the nearest to the measured ones, by a clear margin over any other. Check it against the brochure.${shared.length > 0 ? ` ${shared.join(', ')} ${shared.length === 1 ? 'has' : 'have'} the same figure.` : ''}`,
        );
      } else if (how === 'rooms') {
        const shared = (directOwners.get(group) ?? []).filter((name) => name !== variantName);
        notes.push(
          `${describeGroup(group)}. Suggested from the room sizes: ${plan.named === null && new Set(groups.map((g) => g.block)).size > 1 ? `the nearest of RERA's carpet areas across the project, by a clear margin (the rooms come to ${rooms === null ? '?' : Math.round((rooms / groupSqft(group)) * 100)}% of it; the balconies do not tell the figures apart, and the name names no block)` : `the nearest of the carpet areas in block ${plan.named ?? group.block ?? ''}, by a clear margin`}. Check it against the brochure.${shared.length > 0 ? ` ${shared.join(', ')} ${shared.length === 1 ? 'has' : 'have'} the same figure.` : ''}`,
        );
      }
    }
    if (onlyClose.length > 0) {
      notes.push(
        `${onlyClose.map((entry) => describeGroup(entry.group)).join('; ')} ${onlyClose.length === 1 ? 'is' : 'are'} within RERA's flat-to-flat differences of the carpet area this type states but not exact, and no balcony area confirms ${onlyClose.length === 1 ? 'it' : 'them'}, so ${onlyClose.length === 1 ? 'it is' : 'they are'} not used.`,
      );
    }
    for (const tie of ties) {
      notes.push(
        `${describeGroup(tie.group)} fits ${tie.with.join(' and ')} equally well, so it is given to neither: a stated balcony area, or the block in the unit type's name, would tell them apart.`,
      );
    }
    if (
      homes === null &&
      plan.stated !== null &&
      confirmed.length === 0 &&
      onlyClose.length === 0 &&
      ties.length === 0 &&
      plan.note === null &&
      groups.length > 0
    ) {
      const stated = plan.stated;
      // The figure may well be RERA's, but another unit type had the stronger
      // claim on it (Amaris's "Duplex Penthouse Type D", which the brochure does
      // not have, states the same area and RERA's balcony too).
      const takenBy = [
        ...new Set(
          claims
            .filter((claim) => claim.plan === plan)
            .flatMap((claim) =>
              [...owned.entries()]
                .filter(
                  ([owner, entries]) =>
                    owner !== plan && entries.some((entry) => entry.group === claim.group),
                )
                .map(([owner]) => owner.variantName),
            ),
        ),
      ];
      const nearest = [...plan.candidates].sort(
        (a, b) => Math.abs(groupSqft(a) - stated) - Math.abs(groupSqft(b) - stated),
      )[0];
      if (takenBy.length > 0) {
        notes.push(
          `This unit type states ${sqftText(stated)}, which is RERA's figure for ${describeGroup(nearest)}, but ${takenBy.join(' and ')} ${takenBy.length === 1 ? 'states' : 'state'} it too, with RERA's balcony and terrace area as well, so it went there. If ${takenBy.length === 1 ? 'that unit type is' : 'those unit types are'} not in the brochure, remove ${takenBy.length === 1 ? 'it' : 'them'} and fetch again.`,
        );
      } else
        notes.push(
          `This unit type states ${sqftText(stated)}, and no RERA carpet area ${plan.named !== null ? `in block ${plan.named}` : 'in this project'} agrees with it${plan.statedBalcony !== null ? ' and its balcony area' : ''} (the nearest is ${describeGroup(nearest)}), so none is offered. Check the figure against the brochure.`,
        );
    }

    const reraSqft = group ? groupSqft(group) : null;
    const held = heldCarpetRange(variant);
    const status: CarpetRowStatus =
      reraSqft === null
        ? 'unmatched'
        : how === 'unit_numbers'
          ? held === null
            ? 'not_held'
            : !currentEstimated &&
                Math.abs(held.min - reraSqft) < SAME_FIGURE_SQFT &&
                (held.max === null) === (maxSqft === null) &&
                (maxSqft === null || Math.abs((held.max ?? 0) - maxSqft) < SAME_FIGURE_SQFT)
              ? 'same'
              : 'differs'
          : currentSqft === null
            ? 'not_held'
            : // An estimate is always offered the stated figure, even when the two
              // agree, so that taking it makes the figure a stated one.
              !currentEstimated && Math.abs(currentSqft - reraSqft) < SAME_FIGURE_SQFT
              ? 'same'
              : 'differs';
    // Against a range, the gap is to its nearer end, and none inside it: Shilp's
    // penthouse rooms (1,417) are 9% over its 1,301, not 43% over a stray 991.
    const nearestRera =
      rooms !== null && reraSqft !== null && maxSqft !== null
        ? Math.min(Math.max(rooms, reraSqft), maxSqft)
        : reraSqft;
    const roomsGap =
      rooms !== null && nearestRera !== null ? (rooms - nearestRera) / nearestRera : null;
    const offered = reraSqft !== null && (status === 'differs' || status === 'not_held');
    const kept = offered && keep.has(variantName);
    // Nothing held, and no RERA figure taken (none matched, or the reviewer kept
    // what is held, which is nothing): the rooms total stands in, marked ~, so the
    // type is not left blank (owner, 2026-11-02; DECISIONS.md 2026-10-08 made the
    // estimate a button, applied to every type).
    const fromRooms =
      groups.length > 0 && held === null && rooms !== null && (reraSqft === null || kept);
    if (fromRooms) {
      notes.push(
        `Nothing is held for this unit type and no RERA figure is taken, so its rooms total (${sqftText(Math.round(rooms))}) is saved as the carpet area, shown with a ~.`,
      );
    }
    if (offered && !kept) {
      // The balcony and terrace area goes with the carpet area of the same RERA
      // flat (2026-10-15): a figure taken from one flat and a balcony from
      // another is how Maruti 360's penthouse and duplex swapped.
      const exclusive =
        how === 'unit_numbers' ? homeBalcony : group ? groupExclusiveSqft(group) : null;
      const carpet = withCarpet(variant, reraSqft, false, maxSqft);
      proposed.push(exclusive === null ? carpet : withBalcony(carpet, exclusive));
      changes += 1;
    } else if (fromRooms) {
      proposed.push(withCarpet(variant, Math.round(rooms), true));
      changes += 1;
    } else {
      proposed.push(variant);
    }
    return {
      variantName,
      // `carpetOf` gives no figure for a range, on purpose: it is no one flat's.
      // The row still says what is held, or a saved range reads as nothing
      // (Shilp Residency, 2026-11-02).
      currentSqft: held?.min ?? null,
      currentMaxSqft: held?.max ?? null,
      currentEstimated,
      reraSqft,
      reraMaxSqft: maxSqft,
      registeredHomes: homes === null ? null : homes.used.length + homes.held.length,
      groupLabel:
        how === 'unit_numbers' && homes !== null
          ? `${homes.used.length} registered home${homes.used.length === 1 ? '' : 's'}`
          : group
            ? describeGroup(group)
            : null,
      how,
      roomsTotalSqft: rooms,
      foyer: foyerOf(variant),
      roomsGap,
      roomsGapFlagged: roomsGap !== null && Math.abs(roomsGap) > ROOMS_GAP_FLAG_RATIO,
      status,
      note: notes.length > 0 ? notes.join(' ') : null,
      kept,
      estimateFromRooms: fromRooms,
    };
  });

  return {
    groups,
    rows,
    proposedVariants: changes > 0 ? proposed : null,
  };
};

/**
 * A unit type listing more than one servant's room. On a page that draws two
 * mirror-image homes, a room of the neighbouring home beside the shared core can
 * be read in (Maruti 360's homes each have one servant's room; two means the
 * other home's was read in, 2026-10-13). A prompt to check the plan, not a
 * verdict. No longer shown in review (owner, 2026-10-20): Swati Senor's Type A
 * has two servant's rooms and was warned, and plan reader v2 reads one home at
 * a time; kept for the one-off scripts that used it. A toilet count against the configuration was part of this and is gone
 * (owner, 2026-10-15): a duplex with a bath for most bedrooms legitimately holds
 * more toilets than its name has bedrooms.
 */
export const roomCountProblem = (_variantName: string, variant: unknown): string | null => {
  const dimensions =
    isRecord(variant) && isRecord(variant.dimensions) ? variant.dimensions : undefined;
  const names = (Array.isArray(dimensions?.rooms) ? dimensions.rooms : [])
    .map((room) => (isRecord(room) && typeof room.name === 'string' ? room.name : ''))
    .map((name) => name.toLowerCase());
  const servantRooms = names.filter(
    (name) =>
      /servant|\bs\.\s*room\b|\bser\.?\s*room\b/.test(name) && !/\b(toi|toilet|wc|bath)/.test(name),
  ).length;
  return servantRooms > 1
    ? `${servantRooms} servant's rooms: check that no room of a neighbouring home on the same floor plan was read in.`
    : null;
};

/** The bedroom count a unit type's own name prints ("Block D - Duplex 6 BHK" is 6), or null. */
const bedroomsNamedIn = (variantName: string): number | null => {
  const match = /(\d+(?:\.5)?)\s*BH(?:L)?K/i.exec(variantName);
  // "2.5 BHK" has two bedrooms.
  return match ? Math.floor(Number(match[1])) : null;
};

/**
 * A home a name sets apart at the top of a building, whatever the brochure calls it:
 * a penthouse, Aristo Aayam's "Skyvilla", Ikebana's "Sky" (owner, 2026-11-05: read as
 * typical, Skyvilla-2 was never offered RERA's top-floor figure for it). "Sky" naming
 * a building or a project is not one: "Sky Tower - 3 BHK", "Sky 100 - 3 BHK".
 */
const UPPER_FLOOR_HOME =
  /\bpent\s*-?\s*house\b|\bsky\s*-?\s*(?:villa|home|house|mansion|palace|suite)s?\b|\bsky\b(?!\s*-?\s*(?:(?:towers?|blocks?|wings?|line)\b|\d{2,}))/i;

/**
 * The kind of home a name says: a penthouse or a duplex is larger than a typical
 * flat with more bedrooms by design, so sizes are compared only within one kind
 * (Maruti 360's 4 BHK Penthouse is rightly larger than its 5 BHK Typical).
 */
const kindNamedIn = (variantName: string): string =>
  UPPER_FLOOR_HOME.test(variantName)
    ? 'penthouse'
    : /\btriplex\b/i.test(variantName)
      ? 'triplex'
      : /\bduplex\b|\blower\b.*\bupper\b/i.test(variantName)
        ? 'duplex'
        : 'typical';

/** A figure must be this much smaller before it is called out, so ordinary reading noise is not. */
const SIZE_ORDER_TOLERANCE = 0.05;

/**
 * Unit types whose sizes run against their bedroom counts: one with more bedrooms
 * (by the configuration its name prints) that reads smaller than one with fewer.
 * Checked separately for the room total we read and the RERA figure offered, since
 * either can be wrong (Adani Belrosa, 2026-10-09: a 6 BHK duplex holding one
 * level's rooms, then offered a 5 BHK's RERA area). Nothing is changed; each
 * sentence names what to check. A layout can genuinely run this way, so it is a
 * prompt to look, not a verdict.
 */
export const sizeOrderProblems = (rows: CarpetUnitRow[]): string[] => {
  const problems: string[] = [];
  const check = (figure: (row: CarpetUnitRow) => number | null, what: string) => {
    for (const larger of rows) {
      const bedrooms = bedroomsNamedIn(larger.variantName);
      const size = figure(larger);
      if (bedrooms === null || size === null) continue;
      // The biggest unit type with fewer bedrooms that this one is smaller than.
      const smallerCount = rows
        .filter((other) => {
          const otherBedrooms = bedroomsNamedIn(other.variantName);
          const otherSize = figure(other);
          return (
            otherBedrooms !== null &&
            otherBedrooms < bedrooms &&
            kindNamedIn(other.variantName) === kindNamedIn(larger.variantName) &&
            otherSize !== null &&
            size < otherSize * (1 - SIZE_ORDER_TOLERANCE)
          );
        })
        .sort((a, b) => (figure(b) ?? 0) - (figure(a) ?? 0))[0];
      if (smallerCount === undefined) continue;
      const sqft = (value: number | null) =>
        `${Math.round(value ?? 0).toLocaleString('en-IN')} sq ft`;
      problems.push(
        `${what} for ${larger.variantName} (${sqft(size)}) is smaller than for ${smallerCount.variantName} (${sqft(figure(smallerCount))}), which has fewer bedrooms. Check ${what === 'The rooms total' ? 'that every room, on every level, was read' : 'which RERA group belongs to it'}.`,
      );
    }
  };
  check((row) => row.roomsTotalSqft, 'The rooms total');
  check((row) => row.reraSqft, 'The RERA carpet area offered');
  return problems;
};
