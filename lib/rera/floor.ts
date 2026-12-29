/** A floor label as a height, for putting floors in order. */
export const floorLevel = (floor: string) => {
  if (floor === 'GF') return 0;
  const between = /^(\d+)P(\d)$/.exec(floor);
  if (between) return Number(between[1]) + Number(between[2]) / 10;
  return floor.endsWith('A') ? Number.parseInt(floor) + 1 : Number(floor);
};
