/**
 * townThemes.js
 * Per-town ground palette and building style.
 *
 * Brick City keeps the bright lawn / round-tree look painted in art.js
 * since the start. Ridgeview is a mountain town (Chamonix + Auburn
 * mood): alpine greens, golden meadow, conifers, slate roofs, cream
 * chalets, and Gold Rush false-front shops. Flatland is the Austin yard
 * town: live oaks, limestone, and pink granite. See FLATLAND_THEME.
 *
 * art.js reads themeFor(mapId) once per renderWorld pass. Building door
 * pixel positions stay the same as the shared footprints so warps and
 * collision do not move. Original pixels only — no real logos.
 *
 * Lakeport follows Tracksmith's live site (navy #0A1E32, brass #9A825C,
 * cream) plus Oxford Pennant's felt pennants (navy #0A2240, cardinal,
 * felt gold). Forest green is the New England lawn between those, not
 * a copied mark. See "Lakeport" in docs/NOTES.md.
 *
 * Flatland follows Rappid's black / white / red shop page and The Loop's
 * Austin store (black, white, coral, a little wood), then limestone,
 * pink granite, live oak, sunset, and lake blue. See "Flatland" in
 * docs/NOTES.md. No logos.
 */

/** Bright brick-town lawn and warm wood / brick buildings. */
export const BRICK_CITY_THEME = {
  id: "brick-city",
  label: "Brick City",
  // Ground
  grassA: "#4ea33b",
  grassB: "#59b246",
  grassBlade: "#245c22",
  grassLit: "#78d15e",
  grassShade: "#3b8a2e",
  grassTip: "#b6e88a",
  deepGrassA: "#1b5c24",
  deepGrassB: "#14491c",
  deepBlade: "#0c3014",
  deepLit: "#3d8f3a",
  deepShade: "#163e18",
  deepSeedA: "#d7e27a",
  deepSeedB: "#e6d27a",
  treeBands: ["#4ea84a", "#2f7a32", "#1e5a28"],
  treeHighlight: "#b6e88a",
  treeTrunk: "#6b4428",
  treeTrunkLit: "#a07848",
  treeShape: "round",
  pebbleBase: "#c4a36a",
  pebbleEdge: "#a8844e",
  pebbleStones: ["#e6d0a4", "#8d6b3e", "#f2e2c0"],
  pebbleMoss: "#3b8a2e",
  infield: "#3f8f45",
  infieldLit: "#67b84c",
  infieldShade: "#2f7a32",
  rockFill: ["#aeb6be", "#8d959e", "#7a848e"],
  rockLit: "#e4ebf0",
  rockShade: "#4e565e",
  // Buildings: existing Brick City drawers
  buildingStyle: "brick-city",
  // Accents (unused by Brick City drawers; documented for parity)
  accentTeal: "#2aa6a0",
  accentWhite: "#f7f7f7",
  accentBlack: "#141414",
};

/**
 * Alpine / trail-town mood. Greens are cooler pine; meadow patches go
 * gold-ochre. Buildings mix Chamonix chalets and Auburn false fronts.
 */
export const RIDGEVIEW_THEME = {
  id: "ridgeview",
  label: "Ridgeview",
  // Cooler alpine lawn with golden meadow speckles
  grassA: "#3d6b4a",
  grassB: "#4a7a52",
  grassBlade: "#1e3a28",
  grassLit: "#c4a24a",
  grassShade: "#2a4a32",
  grassTip: "#e0c878",
  deepGrassA: "#1a3a28",
  deepGrassB: "#0f2818",
  deepBlade: "#081810",
  deepLit: "#2a5a38",
  deepShade: "#0c2014",
  deepSeedA: "#d4923a",
  deepSeedB: "#c87828",
  // Tall spruce / pine bands (dark teal-green)
  treeBands: ["#1a4a3a", "#0e3028", "#061810"],
  treeHighlight: "#2a6a58",
  treeTrunk: "#2a1c10",
  treeTrunkLit: "#5a4030",
  treeShape: "conifer",
  // Dusty tan trail
  pebbleBase: "#c4a878",
  pebbleEdge: "#8a7048",
  pebbleStones: ["#e8d4a8", "#9a7850", "#f0e4c4"],
  pebbleMoss: "#4a6a3a",
  infield: "#3a5a42",
  infieldLit: "#5a7a58",
  infieldShade: "#2a3a28",
  // Gray granite
  rockFill: ["#9aa4ae", "#7a848e", "#5c656e"],
  rockLit: "#d8dee4",
  rockShade: "#3a4048",
  buildingStyle: "ridgeview",
  // Trail-runner accents
  accentTeal: "#5ec4b0",
  accentWhite: "#f7f7f7",
  accentBlack: "#1a1c1f",
  // Chamonix chalet materials
  chaletWall: "#f4f1ea",
  chaletWallLit: "#fffaf2",
  chaletWallShade: "#c8c0b4",
  chaletWood: "#3e2a18",
  chaletWoodLit: "#6b4428",
  slateRoof: "#3a4048",
  slateRoofDark: "#1a1c1f",
  slateRoofLit: "#8a9098",
  // Auburn Gold Rush storefront
  auburnBrick: "#a84828",
  auburnBrickLit: "#c86840",
  auburnBrickShade: "#6a2818",
  auburnFalse: "#e8dcc8",
  auburnBoardwalk: "#8a6840",
  churchWall: "#f7f7f7",
  churchDome: "#5ec4b0",
  churchSlate: "#3a4048",
};

/**
 * Tracksmith heritage, with Oxford Pennant felt for banners and the
 * finish. Navy, cream, burgundy, forest, muted brass. No electric accent.
 */
export const LAKEPORT_THEME = {
  id: "lakeport",
  label: "Lakeport",
  // Deep common lawn. Cream tips instead of Brick City's lime.
  grassA: "#1E4A38",
  grassB: "#2A5C46",
  grassBlade: "#0E2A20",
  grassLit: "#F4E9D7",
  grassShade: "#163828",
  grassTip: "#F3EDE1",
  deepGrassA: "#143628",
  deepGrassB: "#0E281C",
  deepBlade: "#081810",
  deepLit: "#3A6A48",
  deepShade: "#0C2018",
  deepSeedA: "#F1E4B2",
  deepSeedB: "#C4A574",
  // Broad elms, not round candy trees and not conifers.
  treeBands: ["#1A4030", "#0E2820", "#081810"],
  treeHighlight: "#C4D4B0",
  treeTrunk: "#3A2418",
  treeTrunkLit: "#6B4428",
  treeShape: "elm",
  // Cream stone for the mall path and the plaza.
  pebbleBase: "#E4D8C4",
  pebbleEdge: "#8A7A64",
  pebbleStones: ["#F3EDE1", "#C4B49A", "#F7F1E6"],
  pebbleMoss: "#2A5C46",
  infield: "#1E4A38",
  infieldLit: "#3A6A48",
  infieldShade: "#0E281C",
  rockFill: ["#8A8178", "#6E665E", "#4A433C"],
  rockLit: "#F3EDE1",
  rockShade: "#3A342E",
  buildingStyle: "lakeport",
  // Tracksmith navy and brass. Oxford navy is the pennant field.
  accentTeal: "#9A825C",
  accentWhite: "#F3EDE1",
  accentBlack: "#0A1E32",
  navy: "#0A1E32",
  brass: "#9A825C",
  cream: "#F3EDE1",
  ivory: "#F4F0E9",
  burgundy: "#6B2E3C",
  cardinal: "#922C48",
  pennantNavy: "#0A2240",
  feltGold: "#CFC393",
  feltCream: "#F1E4B2",
  brownstone: "#6E3B32",
  brownstoneLit: "#8A4E42",
  brownstoneShade: "#4A261E",
  mortar: "#C4B5A4",
  shopWood: "#1A1614",
  shopWoodLit: "#3A3028",
  water: "#16324A",
  waterDeep: "#0A1E32",
  waterLite: "#F3EDE1",
  // Collegiate oval. Burgundy surface, cream lanes, brass curb.
  trackSurface: "#7A3040",
  trackSurfaceAlt: "#642836",
  trackLane: "#F3EDE1",
  trackLanes: true,
  trailPaint: "pebble",
  plazaPaint: "pebble",
};

/**
 * Austin yard town. Rappid is the black/white/red shop layer
 * (#010101, #ffffff, #dc2626). The Loop adds charcoal, coral, and wood.
 * Limestone, pink granite, live oak, sunset, and lake blue are the city.
 * Nothing here is a copied logo. See docs/NOTES.md.
 */
export const FLATLAND_THEME = {
  id: "flatland",
  label: "Flatland",
  // Live-oak lawn. Limestone tips, not Brick City's lime.
  grassA: "#3E6B45",
  grassB: "#4E7C52",
  grassBlade: "#1A3320",
  grassLit: "#E7D7B8",
  grassShade: "#2A4A30",
  grassTip: "#F3E6D0",
  deepGrassA: "#1E3D28",
  deepGrassB: "#14281A",
  deepBlade: "#0C1A10",
  deepLit: "#3E6B45",
  deepShade: "#122016",
  deepSeedA: "#E7D7B8",
  deepSeedB: "#E25B2A",
  // Broad live oaks. Darker and wider than Brick City's round trees.
  treeBands: ["#2A5A34", "#1A3A24", "#0E2416"],
  treeHighlight: "#C5D6A8",
  treeTrunk: "#5C4030",
  treeTrunkLit: "#A07850",
  treeShape: "liveoak",
  // Limestone paths.
  pebbleBase: "#E4D5BC",
  pebbleEdge: "#8A7A64",
  pebbleStones: ["#F3E6D0", "#C4B49A", "#EFE4D2"],
  pebbleMoss: "#3E6B45",
  infield: "#2F6A38",
  infieldLit: "#6B8F55",
  infieldShade: "#1E3D28",
  // Pink granite, not gray brick.
  rockFill: ["#C98986", "#A86B68", "#7A4E4C"],
  rockLit: "#F0D2CC",
  rockShade: "#5C3836",
  buildingStyle: "flatland",
  // Rappid near-black and red, pulled toward a Texas sunset.
  accentTeal: "#E25B2A",
  accentWhite: "#F7F4EE",
  accentBlack: "#121416",
  ink: "#121416",
  paper: "#F7F4EE",
  limestone: "#E7D7B8",
  limestoneLit: "#F3E6D0",
  limestoneShade: "#B7A48A",
  granite: "#C98986",
  graniteLit: "#E7C2BC",
  graniteShade: "#8A5552",
  timber: "#6B4A32",
  timberLit: "#A07850",
  timberShade: "#3E2A1C",
  sunset: "#E25B2A",
  sunsetDeep: "#B8431C",
  loopRed: "#DC2626",
  coral: "#DF5641",
  wood: "#C88D62",
  lake: "#1E6A8A",
  lakeDeep: "#143E58",
  lakeLite: "#D5E8F0",
  water: "#1E6A8A",
  waterDeep: "#143E58",
  waterLite: "#D5E8F0",
  sidewalk: "#E4D5BC",
  trackSurface: "#C4512C",
  trackSurfaceAlt: "#A33E24",
  trailPaint: "pebble",
  plazaPaint: "pebble",
};

const THEMES = {
  "brick-city": BRICK_CITY_THEME,
  ridgeview: RIDGEVIEW_THEME,
  flatland: FLATLAND_THEME,
  lakeport: LAKEPORT_THEME,
};

/**
 * Theme for a town or road map. Roads and unknown ids fall back to
 * Brick City so a missing entry never blanks the palette. The walk
 * from Flatland already uses Lakeport's lawn so the city starts early.
 */
export function themeFor(mapId) {
  if (mapId === "road-flatland-lakeport") return LAKEPORT_THEME;
  if (mapId && THEMES[mapId]) return THEMES[mapId];
  return BRICK_CITY_THEME;
}

export function knownThemeIds() {
  return Object.keys(THEMES);
}
