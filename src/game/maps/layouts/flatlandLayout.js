/**
 * flatlandLayout.js
 * Street plan for Flatland, the backyard-ultra town. Bigger than 72×66
 * on purpose: Austin's grid, a lake, and a hill-country trail need room,
 * and a phone still only shows a dozen tiles.
 *
 * North is the top. Simplified from Austin (original names, not trademarks):
 *   Far north: a campus tower, then the pink-granite dome. Granite Avenue
 *     is the Congress Avenue role and runs straight at the dome.
 *   Downtown: numbered east-west streets (Eleventh down to Second)
 *     crossed by Shoal, Pecan, Granite, Rio, and Lamp.
 *   South of Second: the lake, three road bridges, a footbridge, and a
 *     hike-and-bike trail on each bank. Sixth is the lively street.
 *   South of the lake: Spring Lawn (the park), Barton street, the SoCo
 *     shops on Granite, and Shoal Oval.
 *   West: a closed road loop through live-oak hills, a dirt trail loop,
 *     and the bell corral (Big's-style start chute, tents, bell).
 *
 * Every avenue runs into a numbered street, and the west loop closes on
 * Eighth and the south road. Sidewalks stop where a cross street is, so
 * they butt into the asphalt instead of cutting it. The asphalt at that
 * join is the crosswalk. Paint for the bars lives in flatlandArt.js.
 * The ground letter stays "r". See "Plain gray roads" in docs/NOTES.md.
 */

import { TRACK_ROWS } from "@/game/maps/shared";

export const FLATLAND_COLS = 100;
export const FLATLAND_ROWS = 116;

/** West lane of each north-south avenue. Two tiles wide. */
export const SHOAL = 30;
export const PECAN = 44;
export const GRANITE = 58;
export const RIO = 72;
export const LAMP = 86;
export const SPINE = 8;

/** North lane of each east-west street. Two tiles wide. */
export const ELEVENTH = 14;
export const TENTH = 26;
export const EIGHTH = 38;
export const SIXTH = 50;
export const FOURTH = 62;
export const SECOND = 74;
export const BARTON = 88;
export const SOUTH = 104;

const AVENUES = [SHOAL, PECAN, GRANITE, RIO, LAMP];
const STREETS = [ELEVENTH, TENTH, EIGHTH, SIXTH, FOURTH, SECOND, BARTON, SOUTH];

/** Avenue columns a horizontal sidewalk must not paint. */
function avenueGaps(extra = []) {
  return AVENUES.map((x) => [x, x + 1]).concat(extra);
}

/** Street rows a vertical sidewalk must not paint. */
function streetGaps() {
  return STREETS.map((y) => [y, y + 1]);
}

/**
 * Sidewalk pieces from x0 to x1 that stop one tile before each road block.
 * The piece still touches the cross street, so the end is not a stub and
 * it never sits between two asphalt tiles.
 */
function sidewalkRuns(y, x0, x1, blocks) {
  const cuts = blocks
    .filter(([a, b]) => b >= x0 && a <= x1)
    .map(([a, b]) => [Math.max(a, x0), Math.min(b, x1)])
    .sort((left, right) => left[0] - right[0]);
  const runs = [];
  let cursor = x0;
  for (const [a, b] of cuts) {
    if (a - 1 >= cursor) runs.push([cursor, a - 1]);
    cursor = Math.max(cursor, b + 1);
  }
  if (cursor <= x1) runs.push([cursor, x1]);
  return runs.map(([from, to]) => ({
    type: "h",
    y,
    x0: from,
    x1: to,
    code: "s",
    width: 1,
  }));
}

function sidewalkCols(x, y0, y1, blocks) {
  const cuts = blocks
    .filter(([a, b]) => b >= y0 && a <= y1)
    .map(([a, b]) => [Math.max(a, y0), Math.min(b, y1)])
    .sort((left, right) => left[0] - right[0]);
  const runs = [];
  let cursor = y0;
  for (const [a, b] of cuts) {
    if (a - 1 >= cursor) runs.push([cursor, a - 1]);
    cursor = Math.max(cursor, b + 1);
  }
  if (cursor <= y1) runs.push([cursor, y1]);
  return runs.map(([from, to]) => ({
    type: "v",
    x,
    y0: from,
    y1: to,
    code: "s",
    width: 1,
  }));
}

function buildRoads() {
  const hGaps = avenueGaps();
  const vGaps = streetGaps();
  const roads = [
    // Lake first. Bridges and the footbridge paint over it later.
    { type: "rect", x: 26, y: 78, w: 70, h: 8, code: "w" },

    // Meadows. Trails and the corral paint over the edges they need.
    { type: "rect", x: 4, y: 42, w: 4, h: 20, code: "h" },
    { type: "rect", x: 15, y: 50, w: 11, h: 20, code: "h" },
    { type: "rect", x: 35, y: 92, w: 7, h: 8, code: "h" },

    // Hill trail loop, then the corral, chute, and the rim path.
    { type: "h", y: 48, x0: 14, x1: 26, code: "x", width: 1 },
    { type: "h", y: 98, x0: 14, x1: 26, code: "x", width: 1 },
    { type: "v", x: 14, y0: 48, y1: 98, code: "x", width: 1 },
    { type: "v", x: 26, y0: 48, y1: 98, code: "x", width: 1 },
    { type: "h", y: 70, x0: 11, x1: 14, code: "x", width: 1 },
    { type: "rect", x: 16, y: 74, w: 8, h: 8, code: "x" },
    { type: "rect", x: 11, y: 76, w: 6, h: 2, code: "x" },
    { type: "v", x: 12, y0: 6, y1: 36, code: "x", width: 1 },

    // Spring Lawn loop, in the block between Shoal and Pecan so the
    // avenue does not run through the pool. North edge meets Barton.
    { type: "h", y: 91, x0: 34, x1: 42, code: "x", width: 1 },
    { type: "h", y: 100, x0: 34, x1: 42, code: "x", width: 1 },
    { type: "v", x: 34, y0: 91, y1: 100, code: "x", width: 1 },
    { type: "v", x: 42, y0: 91, y1: 100, code: "x", width: 1 },
    { type: "v", x: 38, y0: 92, y1: 94, code: "x", width: 1 },
    { type: "rect", x: 36, y: 95, w: 4, h: 3, code: "w" },

    // Hike-and-bike trails. Roads painted next cut the bridges through them.
    { type: "h", y: 77, x0: 32, x1: 71, code: "x", width: 1 },
    { type: "h", y: 86, x0: 32, x1: 71, code: "x", width: 1 },

    // Numbered streets. x=29 and x=88 are the outer sidewalk columns, so
    // the curb return is asphalt and the corner sidewalk has a road to touch.
    { type: "h", y: ELEVENTH, x0: 29, x1: 88, code: "r", width: 2 },
    { type: "h", y: TENTH, x0: 29, x1: 88, code: "r", width: 2 },
    { type: "h", y: EIGHTH, x0: SPINE, x1: 88, code: "r", width: 2 },
    { type: "h", y: SIXTH, x0: 29, x1: 88, code: "r", width: 2 },
    { type: "h", y: FOURTH, x0: SPINE, x1: 88, code: "r", width: 2 },
    { type: "h", y: SECOND, x0: 29, x1: 88, code: "r", width: 2 },
    { type: "h", y: BARTON, x0: 29, x1: 88, code: "r", width: 2 },
    { type: "h", y: SOUTH, x0: SPINE, x1: 88, code: "r", width: 2 },

    // Avenues. Bridge avenues run through the lake. The others stop on
    // Second and start again on Barton, so neither end is a spur.
    { type: "v", x: SHOAL, y0: 13, y1: 106, code: "r", width: 2 },
    { type: "v", x: GRANITE, y0: 13, y1: 106, code: "r", width: 2 },
    { type: "v", x: RIO, y0: 13, y1: 106, code: "r", width: 2 },
    { type: "v", x: PECAN, y0: 13, y1: 76, code: "r", width: 2 },
    { type: "v", x: PECAN, y0: 87, y1: 106, code: "r", width: 2 },
    { type: "v", x: LAMP, y0: 13, y1: 76, code: "r", width: 2 },
    { type: "v", x: LAMP, y0: 87, y1: 106, code: "r", width: 2 },
    { type: "v", x: SPINE, y0: EIGHTH, y1: 106, code: "r", width: 2 },

    // Sidewalks on both sides of the downtown streets, plus the hill
    // streets that share those rows. They gap the avenue columns.
    ...STREETS.flatMap((y) => {
      const x0 = y === EIGHTH || y === FOURTH || y === SOUTH ? 10 : 29;
      return [
        ...sidewalkRuns(y - 1, x0, 88, hGaps),
        ...sidewalkRuns(y + 2, x0, 88, hGaps),
      ];
    }),

    // Sidewalks beside the avenues. Split at the lake so a path is not
    // painted across the water. The bridge deck is the crossing.
    ...[SHOAL, PECAN, GRANITE, RIO, LAMP].flatMap((x) => [
      ...sidewalkCols(x - 1, 13, 76, vGaps),
      ...sidewalkCols(x + 2, 13, 76, vGaps),
      ...sidewalkCols(x - 1, 87, 106, vGaps),
      ...sidewalkCols(x + 2, 87, 106, vGaps),
    ]),
    // East side of the hill road only. The west side is woods.
    // Gap only the streets that actually meet this road. Sixth, Second,
    // and Barton stop at Shoal, so a gap there would punch a hole in the walk.
    ...sidewalkCols(10, 40, 106, [
      [EIGHTH, EIGHTH + 1],
      [FOURTH, FOURTH + 1],
      [SOUTH, SOUTH + 1],
    ]),

    // Dome grounds. A loop behind the building, and the front steps.
    { type: "h", y: 2, x0: 50, x1: 64, code: "s", width: 1 },
    { type: "v", x: 50, y0: 2, y1: 13, code: "s", width: 1 },
    { type: "v", x: 64, y0: 2, y1: 13, code: "s", width: 1 },
    { type: "rect", x: 56, y: 11, w: 6, h: 2, code: "s" },

    // Sidewalk from the tower door mat down to Eleventh. The mat itself
    // is the top tile, so the step is walkable.
    { type: "v", x: 80, y0: 11, y1: 13, code: "s", width: 1 },

    // Market courtyard, north of Limestone Hall, tied to both avenues.
    { type: "h", y: 55, x0: 61, x1: 70, code: "s", width: 1 },

    // Footbridge west of Granite. Two tiles, bank to bank.
    { type: "v", x: 50, y0: 76, y1: 87, code: "s", width: 1 },
    { type: "v", x: 51, y0: 76, y1: 87, code: "s", width: 1 },
  ];
  return roads;
}

export const FLATLAND_LAYOUT = {
  cols: FLATLAND_COLS,
  rows: FLATLAND_ROWS,
  ringTrees: true,
  // East lane of the oval is x=84, so the Lamp sidewalk at x=85 touches it.
  track: { tx: 78, ty: 92 },
  roads: buildRoads(),
  scatters: [
    { tx: 3, ty: 50, code: "t" },
    { tx: 5, ty: 60, code: "t" },
    { tx: 4, ty: 78, code: "t" },
    { tx: 3, ty: 96, code: "t" },
    { tx: 6, ty: 44, code: "t" },
    { tx: 22, ty: 44, code: "t" },
    { tx: 20, ty: 102, code: "t" },
    { tx: 41, ty: 18, code: "t" },
    { tx: 56, ty: 22, code: "t" },
    { tx: 70, ty: 8, code: "t" },
    { tx: 90, ty: 30, code: "t" },
    { tx: 90, ty: 46, code: "t" },
    { tx: 47, ty: 70, code: "t" },
    { tx: 40, ty: 93, code: "t" },
    { tx: 10, ty: 5, code: "o" },
    { tx: 15, ty: 5, code: "o" },
    { tx: 15, ty: 10, code: "o" },
    { tx: 11, ty: 44, code: "o" },
    { tx: 5, ty: 46, code: "o" },
    { tx: 6, ty: 88, code: "o" },
  ],
};

export const FLATLAND_BUILDINGS = [
  { id: "home", face: "flatland", x: 34, y: 20, w: 7, h: 5, door: { x: 37, y: 24 } },
  { id: "grocery", face: "flatland", x: 62, y: 56, w: 8, h: 5, door: { x: 66, y: 60 } },
  { id: "gym", face: "flatland", x: 36, y: 29, w: 7, h: 7, door: { x: 42, y: 32 } },
  { id: "store", face: "flatland", x: 62, y: 91, w: 7, h: 5, door: { x: 65, y: 91 } },
  { id: "clinic", face: "flatland", x: 48, y: 41, w: 6, h: 4, door: { x: 50, y: 41 } },
  { id: "cafe", face: "flatland", x: 48, y: 53, w: 8, h: 4, door: { x: 51, y: 53 } },
];

export const FLATLAND_PLACES = [
  { id: "home", name: "Inn", tx: 37, ty: 25, facing: "up" },
  { id: "grocery", name: "Limestone Hall", tx: 66, ty: 61, facing: "up" },
  { id: "gym", name: "Gym", tx: 43, ty: 32, facing: "left" },
  { id: "store", name: "Oak Circuit", tx: 65, ty: 90, facing: "down" },
  { id: "clinic", name: "PT Clinic", tx: 50, ty: 40, facing: "down" },
  { id: "cafe", name: "Captain's 43rd Bakery", tx: 51, ty: 52, facing: "down" },
  { id: "park", name: "Spring Lawn", tx: 38, ty: 91, facing: "up" },
  { id: "track", name: "Shoal Oval", tx: 85, ty: 96, facing: "left" },
  { id: "mountain", name: "Greenbelt Gate", tx: 14, ty: 60, facing: "right" },
  { id: "depot", name: "World Depot", tx: 50, ty: 25, facing: "up" },
  { id: "activity", name: "Activity Board", tx: 42, ty: 25, facing: "up" },
  { id: "yard", name: "Bell Corral", tx: 18, ty: 76, facing: "up" },
  { id: "club", name: "Bell Chapter", tx: 34, ty: 40, facing: "up" },
  { id: "taco", name: "Clay Oven", tx: 36, ty: 49, facing: "up" },
  { id: "venue", name: "The Night Whistle", tx: 68, ty: 49, facing: "up" },
  { id: "trucks", name: "Cart Row", tx: 35, ty: 52, facing: "down" },
  { id: "cart", name: "Late Cart", tx: 77, ty: 52, facing: "down" },
  { id: "books", name: "Live Oak Books", tx: 64, ty: 103, facing: "up" },
  { id: "kettle", name: "Shoal Kettle", tx: 50, ty: 28, facing: "down" },
  { id: "capitol", name: "Granite Dome", tx: 58, ty: 11, facing: "up" },
  { id: "tower", name: "Tower Lawn", tx: 80, ty: 11, facing: "up" },
  { id: "overlook", name: "West Rim", tx: 12, ty: 6, facing: "up" },
  { id: "spring", name: "Spring Pool", tx: 38, ty: 94, facing: "down" },
  { id: "bats", name: "Bat Bridge", tx: 60, ty: 76, facing: "down" },
];

// Grass just west of the inn, beside Shoal's sidewalk. A post on the
// sidewalk itself would block that path.
export const FLATLAND_SIGNS = [{ id: "sign-city", tx: 33, ty: 22 }];

export const FLATLAND_ACTIVITY_BOARD = {
  id: "activity",
  kiosk: { tx: 42, ty: 24 },
  mat: { tx: 42, ty: 25 },
};

export const FLATLAND_TRACK_SIGNS = [];

/**
 * lx/ly is the door tile inside the footprint. edge is the street side.
 * The mat for that building sits one step outside that tile.
 */
export const FLATLAND_LANDMARKS = [
  { id: "capitol", tx: 52, ty: 3, w: 10, h: 8, edge: "south", lx: 6, ly: 7 },
  { id: "tower", tx: 78, ty: 3, w: 5, h: 8, edge: "south", lx: 2, ly: 7 },
  { id: "venue-hall", tx: 66, ty: 45, w: 5, h: 4, edge: "south", lx: 2, ly: 3 },
  { id: "taco-stand", tx: 34, ty: 46, w: 4, h: 3, edge: "south", lx: 2, ly: 2 },
  { id: "truck-a", tx: 34, ty: 53, w: 3, h: 2, edge: "north", lx: 1, ly: 0 },
  { id: "truck-b", tx: 76, ty: 53, w: 3, h: 2, edge: "north", lx: 1, ly: 0 },
  { id: "books-hall", tx: 62, ty: 98, w: 5, h: 5, edge: "south", lx: 2, ly: 4 },
  { id: "kettle-house", tx: 48, ty: 29, w: 5, h: 3, edge: "north", lx: 2, ly: 0 },
  { id: "produce", tx: 63, ty: 53, w: 4, h: 2, edge: "south", lx: 1, ly: 1 },
  { id: "patio", tx: 67, ty: 53, w: 2, h: 2, edge: "south", lx: 0, ly: 1 },
  { id: "gazebo", tx: 33, ty: 41, w: 3, h: 3, edge: "north", lx: 1, ly: 0 },
  { id: "tent-a", tx: 18, ty: 66, w: 3, h: 2, edge: "south", lx: 1, ly: 1 },
  { id: "tent-b", tx: 22, ty: 66, w: 2, h: 2, edge: "south", lx: 0, ly: 1 },
  { id: "yard-bell", tx: 16, ty: 72, w: 1, h: 1 },
  { id: "spring-house", tx: 36, ty: 98, w: 3, h: 1, edge: "north", lx: 1, ly: 0 },
  { id: "bridge-west", tx: 56, ty: 79, w: 2, h: 4 },
  { id: "bridge-east", tx: 60, ty: 79, w: 2, h: 4 },
];

export const FLATLAND_NPCS = [
  { id: "dark", name: "Dark Mowdle", tx: 41, ty: 24, facing: "down", palette: "rival", gender: "male", location: "guide-dark" },
  { id: "pax", name: "Pax Hollis", tx: 18, ty: 73, facing: "down", palette: "ranger", gender: "female", location: "chat-pax" },
  { id: "remy-noct", name: "Remy Noct", tx: 47, ty: 48, facing: "down", palette: "ink", gender: "male", location: "race-noct" },
  { id: "cleo", name: "Cleo Marsh", tx: 76, ty: 12, facing: "down", palette: "sunset", gender: "female", location: "chat-cleo" },
  { id: "omar", name: "Omar Diaz", tx: 83, ty: 12, facing: "down", palette: "oak", gender: "male", location: "chat-omar" },
  { id: "nina", name: "Nina Sol", tx: 65, ty: 48, facing: "down", palette: "coral", gender: "female", location: "chat-nina" },
  { id: "teo", name: "Teo Garza", tx: 33, ty: 47, facing: "right", palette: "sunset", gender: "male", location: "chat-teo" },
  { id: "luz", name: "Luz Peña", tx: 37, ty: 53, facing: "up", palette: "granite", gender: "female", location: "chat-luz" },
  { id: "ben", name: "Ben Calder", tx: 79, ty: 53, facing: "up", palette: "ink", gender: "male", location: "chat-ben" },
  { id: "ada", name: "Ada Ruiz", tx: 56, ty: 72, facing: "down", palette: "oak", gender: "female", location: "chat-ada-bats" },
  { id: "jon", name: "Jon Keel", tx: 62, ty: 72, facing: "down", palette: "ink", gender: "male", location: "chat-jon-bats" },
  { id: "wynn", name: "Wynn Peck", tx: 22, ty: 73, facing: "down", palette: "sunset", gender: "female", location: "chat-wynn" },
  { id: "hal", name: "Hal Boone", tx: 20, ty: 82, facing: "up", palette: "ranger", gender: "male", location: "chat-hal" },
  { id: "mia", name: "Mia Cho", tx: 33, ty: 30, facing: "left", palette: "oak", gender: "female", location: "chat-mia" },
  { id: "lev", name: "Lev Ortiz", tx: 54, ty: 36, facing: "down", palette: "ink", gender: "male", location: "chat-lev" },
  { id: "rae", name: "Rae Quinn", tx: 33, ty: 94, facing: "right", palette: "sunset", gender: "female", location: "chat-rae" },
  { id: "jo", name: "Jo Pell", tx: 37, ty: 41, facing: "up", palette: "coach", gender: "female", location: "chat-jo" },
  { id: "ned", name: "Ned Moss", tx: 68, ty: 102, facing: "up", palette: "granite", gender: "male", location: "chat-ned-books" },
  { id: "ines", name: "Ines Vale", tx: 13, ty: 60, facing: "right", palette: "ranger", gender: "female", location: "chat-ines" },
  { id: "cal", name: "Cal Bonn", tx: 13, ty: 7, facing: "left", palette: "oak", gender: "male", location: "chat-cal-rim" },
  { id: "pia", name: "Pia Dane", tx: 47, ty: 53, facing: "up", palette: "coral", gender: "female", location: "chat-pia-cafe" },
  { id: "lane", name: "Lane Voss", tx: 33, ty: 32, facing: "left", palette: "coach", gender: "male", location: "chat-lane-flat" },
  { id: "tess", name: "Tess Haro", tx: 70, ty: 58, facing: "right", palette: "sunset", gender: "female", location: "chat-tess" },
  { id: "rio", name: "Rio Nash", tx: 53, ty: 29, facing: "up", palette: "ink", gender: "male", location: "chat-rio" },
];

/** Paint-only. These do not block a tile. */
export const FLATLAND_DRESSING = {
  lamps: [
    { tx: 36, ty: 25 },
    { tx: 48, ty: 25 },
    { tx: 57, ty: 49 },
    { tx: 60, ty: 49 },
    { tx: 64, ty: 61 },
    { tx: 68, ty: 90 },
  ],
  lights: [
    { tx: 62, ty: 61 },
    { tx: 64, ty: 61 },
    { tx: 66, ty: 61 },
    { tx: 68, ty: 61 },
  ],
  // Intersection asphalt. Painted after the gray road, not a ground letter.
  crossings: AVENUES.flatMap((x) => STREETS.filter((y) => {
    const crossesLake = y === BARTON || y === SOUTH;
    const bridge = x === SHOAL || x === GRANITE || x === RIO;
    if (crossesLake && !bridge && x !== PECAN && x !== LAMP) return false;
    if ((y === ELEVENTH || y === TENTH || y === SIXTH || y === SECOND) && x < SHOAL) return false;
    return true;
  }).flatMap((y) => [
    { tx: x, ty: y },
    { tx: x + 1, ty: y },
    { tx: x, ty: y + 1 },
    { tx: x + 1, ty: y + 1 },
  ])),
  bats: [
    { tx: 58, ty: 80 },
    { tx: 59, ty: 81 },
    { tx: 58, ty: 82 },
  ],
  chute: { tx: 12, ty: 76 },
};

export const FLATLAND_OVAL_NOTE = TRACK_ROWS;
