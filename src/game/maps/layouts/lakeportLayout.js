/**
 * lakeportLayout.js
 * Street plan for Lakeport, the marathon city. It is bigger than 72×66
 * on purpose: Back Bay is a grid, and a phone still only shows a dozen
 * tiles, so the extra blocks are districts you walk between.
 *
 * Simplified from Boston's real streets (original names, not trademarks):
 *   North: the Charles-style river, a boardwalk, and the esplanade.
 *   Then parallel avenues, north to south:
 *     Lantern Avenue (the Beacon Street role, nearest the water),
 *     Stoop Street (residential, Marlborough role),
 *     Mall Avenue as two carriageways with a tree row and a walking path
 *       (Commonwealth Avenue role),
 *     Brass Street (the Newbury shopping street),
 *     Banner Street (the Boylston finish street).
 *   Short cross streets, west to east, in alphabetical order:
 *     Ash, Birch, Cedar, Dart, Elm, Fern (Arlington-to-Hereford role).
 *   East: the garden and common, then Dome Hill with the gold capitol.
 *   South of Banner: Copley-style plaza (library, finish, subway),
 *     a stepped downtown street, the necklace park, and the oval.
 *
 * Sidewalks are computed so they stop before a cross street. A sidewalk
 * tile between two asphalt tiles is the seam the layout test rejects.
 * Every avenue meets a cross street. A spur ends on a road, a path, or
 * a named mat. West ends and the bridge's north end sit on the tree
 * margin. Those are roads out of the map, not grass stubs. See
 * networkProblems in layoutEngine.js.
 *
 * The walkable oval is the shared TRACK_ROWS stamp. Stands and ivy are
 * landmarks around it. The picture is inspired by the Morrison Outdoor
 * Track at MIT's Steinbrenner Stadium, where Tracksmith's public Boston
 * speed sessions are held. See docs/NOTES.md.
 */

import { TRACK_ROWS } from "@/game/maps/shared";

export const LAKEPORT_COLS = 90;
export const LAKEPORT_ROWS = 102;

/** West-to-east cross streets. Each one is two tiles wide. */
const CROSSES = [8, 20, 32, 44, 56, 68];

/**
 * Inclusive columns a sidewalk must not paint. Cross streets, plus the
 * cable-stayed bridge deck where a path would cut the asphalt in half.
 */
function gapsFor(extra = []) {
  const blocks = CROSSES.map((x) => [x, x + 1]);
  return blocks.concat(extra);
}

/**
 * Sidewalk pieces from x0 to x1 that stop one tile before each block.
 * The piece beside an avenue still touches that avenue, so the end is
 * not a stub, and it never sits between two road tiles.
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

function buildRoads() {
  const crossGaps = gapsFor();
  const bridgeGaps = gapsFor([[58, 59]]);
  const roads = [
    // River first. Later stamps (boardwalk, bridges, the Zakim deck)
    // paint over it, so the crossings stay walkable.
    { type: "rect", x: 2, y: 3, w: 65, h: 5, code: "w" },

    // Cable-stayed deck. It joins the north boardwalk to Lantern Avenue.
    { type: "v", x: 58, y0: 2, y1: 13, code: "r", width: 2 },

    // Parallel avenues. They run through the cross streets (all asphalt).
    // Fern's east lane is column 69. Stoop, Mall, and Brass stop there.
    // Past that they used to die in the grass (the old tip at 74, 22).
    // Lantern stops on the dome spur (columns 78–79), not at column 80.
    // Banner stops on the downtown street (column 81), not at column 84.
    { type: "h", y: 12, x0: 2, x1: 79, code: "r", width: 2 },
    { type: "h", y: 22, x0: 2, x1: 69, code: "r", width: 2 },
    { type: "h", y: 32, x0: 2, x1: 69, code: "r", width: 2 },
    { type: "h", y: 37, x0: 2, x1: 69, code: "r", width: 2 },
    { type: "h", y: 46, x0: 2, x1: 69, code: "r", width: 2 },
    { type: "h", y: 56, x0: 2, x1: 81, code: "r", width: 2 },

    // Alphabetical cross streets through the grid, ending on Banner.
    ...CROSSES.map((x) => ({ type: "v", x, y0: 12, y1: 57, code: "r", width: 2 })),
    // Birch goes south until the necklace path continues the walk.
    // y=94 is dirt, so the road stops at y=93 instead of two grass
    // tiles later (the old tip at 20, 96). Elm meets the stepped street.
    { type: "v", x: 20, y0: 58, y1: 93, code: "r", width: 2 },
    { type: "v", x: 56, y0: 58, y1: 78, code: "r", width: 2 },

    // Stepped older streets east of the grid. They meet Banner, Elm,
    // and each other. The jog is the "angled downtown" in tile steps.
    { type: "v", x: 80, y0: 58, y1: 78, code: "r", width: 2 },
    { type: "h", y: 76, x0: 56, x1: 82, code: "r", width: 2 },

    // Park road from Birch (column 20) to the downtown street (column 81).
    // The oval is the sidewalk to the west, so the asphalt does not need
    // a grass tip at column 4 or column 70.
    { type: "h", y: 72, x0: 20, x1: 81, code: "r", width: 2 },

    // Esplanade (two tiles so the west end is not a one-tile stub) and
    // the north boardwalk. Both gap the bridge deck.
    ...sidewalkRuns(8, 2, 74, [[58, 59]]),
    ...sidewalkRuns(9, 2, 74, [[58, 59]]),
    ...sidewalkRuns(2, 6, 62, [[58, 59]]),

    // Footbridges. The ends of the boardwalk ARE bridges, so the walk
    // along the water is a loop with three crossings, not a dead pier.
    { type: "v", x: 6, y0: 2, y1: 9, code: "s", width: 1 },
    { type: "v", x: 40, y0: 2, y1: 9, code: "s", width: 1 },
    { type: "v", x: 62, y0: 2, y1: 9, code: "s", width: 1 },

    // Stairs from the esplanade up to Lantern, off the cross streets.
    { type: "v", x: 22, y0: 10, y1: 11, code: "s", width: 1 },
    { type: "v", x: 46, y0: 10, y1: 11, code: "s", width: 1 },

    // Avenue sidewalks. Door mats sit on these, never on the asphalt.
    // Stop at column 67, the tile before Fern, when the avenue itself
    // stops on Fern. A sidewalk past that cross street is a grass stub.
    // Lantern's south walk still reaches the dome spur. Banner's north
    // walk still reaches the downtown street.
    ...sidewalkRuns(14, 2, 78, crossGaps),
    ...sidewalkRuns(21, 2, 67, crossGaps),
    ...sidewalkRuns(24, 2, 67, crossGaps),
    ...sidewalkRuns(35, 2, 67, crossGaps),
    ...sidewalkRuns(36, 2, 67, crossGaps),
    ...sidewalkRuns(39, 2, 67, crossGaps),
    ...sidewalkRuns(45, 2, 67, crossGaps),
    ...sidewalkRuns(48, 2, 67, crossGaps),
    ...sidewalkRuns(55, 2, 80, crossGaps),

    // Gym door column. Joins Stoop Street to Mall Avenue.
    { type: "v", x: 65, y0: 24, y1: 31, code: "s", width: 1 },

    // Overlook mat, then the two-lane spur Lantern ends on. The mat is
    // the destination at the north end, so the spur is not a dead end.
    { type: "v", x: 78, y0: 5, y1: 5, code: "s", width: 1 },
    { type: "v", x: 78, y0: 6, y1: 11, code: "r", width: 2 },

    // Common paths. Two rows so the east tip is not a one-tile stub.
    // They gap Stoop Street (y 22–23 is asphalt) instead of cutting it.
    ...sidewalkRuns(18, 70, 84, []),
    ...sidewalkRuns(19, 70, 84, []),
    ...sidewalkRuns(28, 70, 84, []),
    ...sidewalkRuns(29, 70, 84, []),
    // Stoop ends on Fern (column 69), so this column is not a road cut.
    { type: "v", x: 76, y0: 18, y1: 29, code: "s", width: 1 },

    // Copley plaza, south of Banner, tied to the road by one sidewalk row.
    ...sidewalkRuns(58, 36, 54, []),
    { type: "rect", x: 36, y: 59, w: 19, h: 8, code: "s" },

    // Pub sidewalk: Banner down to the park road, west of the hall.
    { type: "v", x: 59, y0: 58, y1: 71, code: "s", width: 1 },

    // Oval approach, east of the lanes, south of the park road.
    // Starts at the oval spur (column 11). Column 4 used to borrow the
    // park road as its second neighbor. That road now starts at Birch.
    ...sidewalkRuns(74, 11, 19, []),
    // Ends on the track mat and shares an edge with the oval's east lane
    // (the stamp's rightmost k is x=10). A gap at x=12 left the oval an island.
    { type: "v", x: 11, y0: 74, y1: 78, code: "s", width: 1 },

    // Practice yard dirt, touching Birch so it is not an island.
    { type: "rect", x: 22, y: 78, w: 13, h: 8, code: "x" },

    // Necklace loop. The border is the path; tall grass fills inside.
    { type: "h", y: 86, x0: 22, x1: 50, code: "x", width: 1 },
    // Reaches Birch (columns 20–21) so the south path is the end of
    // that street, not a gap of grass.
    { type: "h", y: 94, x0: 20, x1: 50, code: "x", width: 1 },
    { type: "v", x: 22, y0: 86, y1: 94, code: "x", width: 1 },
    { type: "v", x: 50, y0: 86, y1: 94, code: "x", width: 1 },
    { type: "rect", x: 23, y: 87, w: 27, h: 7, code: "h" },
  ];
  return roads;
}

export const LAKEPORT_LAYOUT = {
  cols: LAKEPORT_COLS,
  rows: LAKEPORT_ROWS,
  ringTrees: true,
  // Shared oval. Stands sit south of it; the sidewalk to Birch is east.
  track: { tx: 4, ty: 76 },
  roads: buildRoads(),
  scatters: [4, 14, 24, 36, 50, 62, 72].map((tx) => ({ tx, ty: 34, code: "t" })),
};

export const LAKEPORT_BUILDINGS = [
  { id: "home", x: 11, y: 16, w: 7, h: 5, door: { x: 14, y: 20 } },
  { id: "grocery", x: 23, y: 16, w: 8, h: 5, door: { x: 27, y: 20 } },
  { id: "gym", x: 58, y: 25, w: 7, h: 7, door: { x: 64, y: 28 } },
  { id: "store", x: 23, y: 49, w: 7, h: 5, door: { x: 26, y: 49 } },
  { id: "clinic", x: 36, y: 40, w: 6, h: 4, door: { x: 38, y: 40 } },
  { id: "cafe", x: 46, y: 40, w: 8, h: 4, door: { x: 49, y: 40 } },
];

export const LAKEPORT_PLACES = [
  { id: "home", name: "Inn", tx: 14, ty: 21, facing: "up" },
  { id: "grocery", name: "Grocery", tx: 27, ty: 21, facing: "up" },
  { id: "gym", name: "Gym", tx: 65, ty: 28, facing: "left" },
  { id: "store", name: "The Brass Stoop", tx: 26, ty: 48, facing: "down" },
  { id: "clinic", name: "PT Clinic", tx: 38, ty: 39, facing: "down" },
  { id: "cafe", name: "Inkline Coffee Bar", tx: 49, ty: 39, facing: "down" },
  { id: "park", name: "Necklace Park", tx: 34, ty: 86, facing: "down" },
  { id: "track", name: "Riverbend Oval", tx: 11, ty: 78, facing: "left" },
  { id: "mountain", name: "Arboretum Gate", tx: 40, ty: 94, facing: "up" },
  { id: "depot", name: "World Depot", tx: 62, ty: 55, facing: "up" },
  { id: "activity", name: "Activity Board", tx: 42, ty: 61, facing: "up" },
  { id: "yard", name: "Necklace Yard", tx: 28, ty: 80, facing: "up" },
  { id: "club", name: "Riverbend Chapter", tx: 16, ty: 74, facing: "up" },
  { id: "bookshop", name: "Lantern Bindery", tx: 48, ty: 48, facing: "down" },
  { id: "bakery", name: "Felt & Flour", tx: 36, ty: 48, facing: "down" },
  { id: "milliner", name: "Ivory Brim", tx: 60, ty: 48, facing: "down" },
  { id: "lobby", name: "Ash Court", tx: 14, ty: 24, facing: "up" },
  { id: "subway", name: "Harbor Line", tx: 52, ty: 64, facing: "up" },
  { id: "pub", name: "The Gilded Elm", tx: 59, ty: 62, facing: "left" },
  { id: "boathouse", name: "Esplanade Boathouse", tx: 26, ty: 9, facing: "up" },
  { id: "overlook", name: "Dome Hill", tx: 78, ty: 5, facing: "right" },
  { id: "library", name: "Arch & Ivy", tx: 42, ty: 62, facing: "left" },
  { id: "hall", name: "Gilt Hall", tx: 59, ty: 68, facing: "right" },
];

// Grass just north of the inn, beside the Lantern sidewalk. A post on
// the sidewalk itself would cut that one-tile path.
export const LAKEPORT_SIGNS = [{ id: "sign-city", tx: 16, ty: 15 }];

export const LAKEPORT_ACTIVITY_BOARD = {
  id: "activity",
  kiosk: { tx: 42, ty: 60 },
  mat: { tx: 42, ty: 61 },
};

export const LAKEPORT_TRACK_SIGNS = [];

export const LAKEPORT_LANDMARKS = [
  // Back Bay row houses along the north side of Brass Street.
  { id: "row-a", tx: 4, ty: 40, w: 3, h: 3 },
  { id: "row-b", tx: 10, ty: 40, w: 4, h: 3 },
  { id: "row-c", tx: 15, ty: 40, w: 4, h: 3 },
  { id: "row-d", tx: 22, ty: 40, w: 4, h: 3 },
  { id: "row-e", tx: 27, ty: 40, w: 4, h: 3 },
  { id: "row-f", tx: 70, ty: 40, w: 4, h: 3 },
  // Brass Street boutiques. The Brass Stoop building is the anchor.
  { id: "bakery-front", tx: 34, ty: 49, w: 6, h: 4 },
  { id: "neon-bay", tx: 40, ty: 49, w: 4, h: 3 },
  { id: "bookshop-front", tx: 46, ty: 49, w: 6, h: 4 },
  { id: "milliner-front", tx: 58, ty: 49, w: 6, h: 4 },
  // Finish gantry sits on the grass north of Banner so the road stays open.
  { id: "finish-gantry", tx: 46, ty: 54, w: 6, h: 1 },
  { id: "bleachers", tx: 60, ty: 54, w: 4, h: 1 },
  { id: "library-hall", tx: 36, ty: 60, w: 5, h: 4 },
  { id: "subway-head", tx: 48, ty: 63, w: 3, h: 2 },
  { id: "pub-front", tx: 60, ty: 60, w: 5, h: 4 },
  { id: "lobby-front", tx: 12, ty: 25, w: 5, h: 3 },
  { id: "boathouse-house", tx: 24, ty: 10, w: 6, h: 2 },
  { id: "state-hall", tx: 62, ty: 66, w: 6, h: 5 },
  { id: "capitol-dome", tx: 80, ty: 3, w: 7, h: 6 },
  { id: "bridge-west", tx: 55, ty: 4, w: 2, h: 3 },
  { id: "bridge-east", tx: 64, ty: 4, w: 2, h: 3 },
  { id: "track-wall", tx: 2, ty: 76, w: 2, h: 8 },
  { id: "track-stands", tx: 4, ty: 84, w: 7, h: 3 },
  { id: "yard-bell", tx: 36, ty: 78, w: 1, h: 1 },
];

export const LAKEPORT_NPCS = [
  { id: "willa", name: "Willa Keene", tx: 70, ty: 54, facing: "down", palette: "ivory", gender: "female", location: "guide-willa" },
  { id: "huett", name: "Huett Trains", tx: 52, ty: 54, facing: "down", palette: "navy", gender: "male", location: "race-huett" },
  { id: "cora", name: "Cora Voss", tx: 14, ty: 75, facing: "up", palette: "coach", gender: "female", location: "chat-cora" },
  { id: "rue", name: "Rue Marin", tx: 30, ty: 10, facing: "up", palette: "rower", gender: "male", location: "chat-rue" },
  { id: "nell", name: "Nell Avery", tx: 30, ty: 49, facing: "up", palette: "burgundy", gender: "female", location: "chat-nell" },
  { id: "jonah", name: "Jonah Pike", tx: 42, ty: 67, facing: "up", palette: "ivory", gender: "male", location: "chat-jonah" },
  { id: "bess", name: "Bess Hart", tx: 42, ty: 54, facing: "down", palette: "volunteer", gender: "female", location: "bib-desk" },
  { id: "ida", name: "Ida Cho", tx: 54, ty: 67, facing: "up", palette: "navy", gender: "female", location: "chat-ida" },
  { id: "pax", name: "Pax Okonkwo", tx: 75, ty: 20, facing: "right", palette: "forest", gender: "male", location: "chat-pax" },
  { id: "june", name: "June Hale", tx: 12, ty: 10, facing: "up", palette: "burgundy", gender: "female", location: "chat-june" },
  { id: "cal", name: "Cal Voss", tx: 48, ty: 10, facing: "up", palette: "navy", gender: "male", location: "chat-cal" },
  { id: "otis", name: "Otis Bram", tx: 16, ty: 34, facing: "down", palette: "forest", gender: "male", location: "chat-otis" },
  { id: "lila", name: "Lila Fen", tx: 40, ty: 45, facing: "down", palette: "ivory", gender: "female", location: "chat-lila" },
  { id: "samir", name: "Samir Cole", tx: 58, ty: 64, facing: "right", palette: "burgundy", gender: "male", location: "chat-samir" },
  { id: "greta", name: "Greta Moss", tx: 18, ty: 25, facing: "up", palette: "ivory", gender: "female", location: "chat-greta" },
  { id: "noel", name: "Noel Park", tx: 51, ty: 90, facing: "left", palette: "ranger", gender: "female", location: "chat-noel" },
  { id: "ada", name: "Ada Quinn", tx: 66, ty: 54, facing: "down", palette: "volunteer", gender: "female", location: "chat-ada" },
  { id: "nils", name: "Nils Ortega", tx: 66, ty: 28, facing: "left", palette: "coach", gender: "male", location: "chat-nils" },
  { id: "mina", name: "Mina Sol", tx: 54, ty: 40, facing: "up", palette: "forest", gender: "female", location: "chat-mina" },
  { id: "reed", name: "Reed Holt", tx: 77, ty: 8, facing: "right", palette: "navy", gender: "male", location: "chat-reed" },
  { id: "tessa", name: "Tessa Quinn", tx: 18, ty: 75, facing: "up", palette: "ivory", gender: "female", location: "chat-tessa" },
  { id: "yara", name: "Yara Singh", tx: 35, ty: 80, facing: "left", palette: "forest", gender: "female", location: "chat-yara" },
];

/** Paint-only dressing. These are not landmarks, so they do not block feet. */
export const LAKEPORT_DRESSING = {
  lamps: [
    { tx: 12, ty: 48 },
    { tx: 24, ty: 48 },
    { tx: 38, ty: 48 },
    { tx: 52, ty: 48 },
    { tx: 64, ty: 48 },
    { tx: 18, ty: 35 },
    { tx: 42, ty: 35 },
  ],
  pennants: [
    { tx: 14, ty: 45, text: "BAY", fill: "#0A2240" },
    { tx: 28, ty: 45, text: "MILE", fill: "#922C48" },
    { tx: 42, ty: 45, text: "LP", fill: "#0A1E32" },
    // Column 56 is Elm, which is asphalt. A pennant there paints on the
    // road. Column 54 is the Brass sidewalk between Dart and Elm.
    { tx: 54, ty: 45, text: "BAY", fill: "#0A2240" },
    { tx: 70, ty: 45, text: "MILE", fill: "#922C48" },
  ],
};

/** The oval's lane count, re-exported so a test can say why the track is small. */
export const LAKEPORT_OVAL_NOTE = TRACK_ROWS;
