/**
 * `bun run units:confirmed`: names the homes that were checked by hand against a brochure's plans,
 * flat position by flat position, where `units:name` cannot match them (the plans print another
 * carpet than GujRERA, or none). It fills only homes that have no configuration yet, publishes
 * nothing, and lists what it would do; add `--run` to do it. It also removes three unit types made
 * from units GujRERA files as "Other", which are not homes.
 * `--with-estimates` also names the Sobha Elysia sizes that no plan shows: their count comes from a
 * table of saleable areas, which the project's rule is never to estimate bedrooms from.
 */
import { deleteConfiguration, getProject, listProjects } from '../data/admin/projects';
import { setHomes } from '../data/admin/names';
import { getDb } from '../data/db/client';
import { recordSource } from '../data/db/project-parts';
import { bedsIn, HOMES, unnamed } from '../lib/units/names';

const args = process.argv.slice(2);
const run = args.includes('--run');
const estimates = args.includes('--with-estimates');

/** [carpet sq ft as GujRERA files it, name, what shows it] */
type Row = [number, string, string];

const CONFIRMED: Record<string, Row[]> = {
  // Page 12 draws three bedrooms in every flat; page 17 says "Exclusive 3-BHK only".
  accolade: [
    [1087, '3 BHK', 'p12 plan'],
    [1098, '3 BHK', 'p12 plan'],
    [1130, '3 BHK', 'p12 plan'],
    [1249, '3 BHK', '27th floor, not drawn; p17 says 3 BHK only'],
  ],
  // Brochure pages 28 to 31: each plan marks its flats on the key plan, and the number of each on a
  // floor is the number GujRERA files of each size.
  vida: [
    [425, 'Studio', 'p28, one a floor, the smaller single flat'],
    [468, '1 BHK', 'p29, one a floor, the larger single flat'],
    [747, '2 BHK', 'p30, four a floor'],
    [1004, '3 BHK', 'p31, two a floor'],
  ],
  // Bedrooms counted on the 5th floor plan, page 26; A is Skye, B is Sol, C is Sygnus. Page 17
  // lists what each tower has.
  stella: [
    [474, '1 BHK', 'p26, flat B-04'],
    [490, '1 BHK', 'p26, flats B-07 to B-09'],
    [624, '1.5 BHK', 'p26, flat B-01'],
    [626, '1.5 BHK', 'p26, flat B-06'],
    [715, '2 BHK', 'p26, flats B-03 and B-05'],
    [727, '2 BHK', 'p26, flat B-02'],
    [768, '2.5 BHK', 'p26, flat C-02'],
    [769, '2.5 BHK', 'p26, flats C-01 and C-02'],
    [1034, '3 BHK', 'p26, flat A-01'],
    [1258, '3 BHK', 'p26, flat A-04'],
    [1337, '3 BHK', 'p26, flat C-03'],
    [1374, '3 BHK', 'flat C-04 above the drawn floor, same position as 1,418'],
    [1418, '3 BHK', 'p26, flat C-04'],
    [1818, '3 BHK Duplex', 'flat C-03 upper floors, not drawn; p17 lists 3 BHK duplexes'],
    [1859, '3 BHK Duplex', 'flat C-03 upper floors, not drawn; p17 lists 3 BHK duplexes'],
    [1981, '4 BHK', 'p26, flat A-02'],
    [2498, '4 BHK Duplex', 'p26, flat A-03, drawn with stairs'],
  ],
  // The floor plan set: its "Type" letters are GujRERA's block letters.
  'sobha-elysia': [
    [1156, '3 BHK', 'Type J plan'],
    [1406, '4 BHK', 'Type D plan'],
    [1641, '4 BHK', 'Type A plan'],
    [2041, '4 BHK Duplex', 'Type F plan'],
  ],
};

const FROM_SALEABLE_AREA: Record<string, Row[]> = {
  'sobha-elysia': [
    [1125, '3 BHK', 'estimate from the saleable areas, p16'],
    [1201, '3 BHK', 'estimate from the saleable areas, p16'],
    [1308, '3 BHK', 'estimate from the saleable areas, p16'],
    [1324, '3 BHK', 'estimate from the saleable areas, p16'],
    [1513, '4 BHK', 'estimate from the saleable areas, p16'],
    [1526, '4 BHK', 'estimate from the saleable areas, p16'],
  ],
};

const NOT_HOMES: Record<string, number[]> = {
  prana: [5985, 23524],
  'janaadhar-mangala': [20820],
};

const bySlug = new Map((await listProjects()).map((p) => [p.slug, p]));
const toPublish = new Set<string>();
let named = 0;
let removed = 0;

const slugs = [...new Set([...Object.keys(CONFIRMED), ...Object.keys(NOT_HOMES)])];
for (const slug of slugs) {
  const project = bySlug.get(slug);
  if (!project) {
    console.log(`\nno such project: ${slug}`);
    continue;
  }
  const found = (await getProject(project.id))!;
  const homesOf = (sqft: number) =>
    found.configurations.filter(
      (c) =>
        HOMES.includes(c.unitKind) && c.carpetAreaSqft === sqft && c.carpetAreaMaxSqft === null,
    );
  console.log(`\n${found.project.name}`);

  const rows = [
    ...(CONFIRMED[slug] ?? []),
    ...(estimates ? (FROM_SALEABLE_AREA[slug] ?? []) : []),
  ].sort((a, b) => a[0] - b[0]);
  const picks: { id: string; name: string }[] = [];
  for (const [sqft, name, why] of rows) {
    const size = `${sqft} sq ft`.padEnd(12);
    const homes = homesOf(sqft);
    if (!homes.length) console.log(`  ${size} not listed here`);
    for (const home of homes) {
      const beds = bedsIn(name);
      if (home.label === name) console.log(`  ${size} already ${name}`);
      else if (!unnamed(home.label))
        console.log(`  ${size} is "${home.label}", this says ${name}: left alone`);
      else if (home.bedrooms !== null && home.bedrooms !== (beds && Math.floor(beds)))
        console.log(`  ${size} has ${home.bedrooms} bedroom(s), this says ${name}: left alone`);
      else {
        picks.push({ id: home.id, name });
        console.log(`  ${size} ${name.padEnd(13)} ${why}`);
      }
    }
  }
  if (run && picks.length) {
    named += await setHomes(project.id, picks);
    await recordSource(project.id, 'brochure', ['details']);
  } else named += picks.length;

  let dropped = 0;
  for (const sqft of NOT_HOMES[slug] ?? []) {
    // One filed unit and no name: anything else is not the row meant here.
    for (const row of homesOf(sqft).filter((h) => unnamed(h.label) && (h.unitsTotal ?? 1) === 1)) {
      console.log(`  ${`${sqft} sq ft`.padEnd(12)} remove: filed as "Other", not a home`);
      if (run) await deleteConfiguration(project.id, row.id);
      dropped++;
    }
  }
  removed += dropped;
  if (found.project.publishStatus === 'published' && (picks.length || dropped))
    toPublish.add(found.project.name);
}

console.log(
  run
    ? `\n${named} named, ${removed} removed.`
    : `\n${named} to name, ${removed} to remove. Nothing has been changed: add --run to do it.`,
);
if (!estimates) {
  const held = Object.values(FROM_SALEABLE_AREA).flat().length;
  console.log(`${held} Sobha Elysia size(s) left out as estimates (--with-estimates adds them).`);
}
if (run && toPublish.size)
  console.log(`Press "Publish changes" in the admin for: ${[...toPublish].join(', ')}`);
await getDb().sql.end();
