/**
 * art.js
 * All of Brick City's pixels are drawn here, from scratch. Nothing is
 * traced from a Nintendo or Game Freak sprite, and nothing is loaded
 * from a PNG. Runners, tiles, buildings, the brick logo, and the
 * title-screen wave are functions, so a color tweak is a palette change
 * instead of a new file. A shoe sponsor swaps the cap, jacket, and shorts
 * through runnerPalette. A gear sponsor does not recolor the clothes.
 * It tints the belt or vest (letter v) with one brand color, and only
 * when that brand's item is on. The drawing stays the same. Only the
 * colors change. There is no logo on the clothes or on the carry item.
 * Letter A is the small runner pack. Its color follows the trim, so a
 * sponsor accent recolors the bag with the collar. Still no logo.
 *
 * v2 is 32×32 tiles and 32×40 runner frames (v1 was 16×16 and 16×20).
 * Canvases are still painted at 1x: one rectangle = one pixel. Pixi and
 * CSS scale them with nearest-neighbor filtering. That is what keeps the
 * edges crisp instead of blurry.
 *
 * Town look comes from townThemes.js. renderWorld sets activeTheme from
 * the current map id. Brick City keeps the original lawn and building
 * drawers. Ridgeview swaps alpine grass, conifers, Chamonix chalets,
 * and Auburn false-front shops — same door pixels, different paint.
 * See "Town themes and palettes" in docs/NOTES.md.
 *
 * The blue-striped "BC" post is the town welcome sign. town.js lists
 * exactly one, beside Home. The HOME / GROCERY / GYM boards (and PARK,
 * TRACK, MOUNTAIN, DEPOT) are a different picture: they name that
 * building, they do not say the city motto, and they do not block a tile.
 *
 * sceneryLayout() is the list of those boards and every wooden fence.
 * renderWorld paints fences first and boards after, and the rectangles
 * do not share a tile. The 5K board used to sit under the west rail of
 * the track, which also hid the gate onto the oval.
 *
 * Gold mats are not a second map. paintActivationPads reads
 * activationTiles() from town.js, which is the same grid A checks.
 * A mat is only drawn where you can stand and press A.
 *
 * The activity board is an original kiosk: a cedar post, a plywood
 * face, and three painted stripes for the three neighborhood runs.
 * It is not a badge, a logo, or a sign copied from another game.
 * sceneryLayout owns its rectangle so the picture stays on the post.
 *
 * Tile and prop detail (garden beds, shed, scarecrow, planters, benches,
 * mailboxes, bike racks) is also original fillRect art. Solid footprints
 * live in LANDMARKS in town.js so collision and paint stay on the same
 * tiles. Pure decoration (a mailbox beside a door, a bench under a cafe
 * window) is drawn inside the building rectangle and does not block a
 * tile. See "Tile and prop detail" in docs/NOTES.md.
 *
 * Roads are plain gray asphalt in every town. drawRoad paints the slab,
 * a little texture, and curbs — no zebra hashes, no lane dashes. Unique
 * layouts put sidewalks beside streets often; the old neighbor heuristic
 * then stamped white stripes down whole blocks. Collision stays "r".
 * Ground-edge foam, grass feathering, and sidewalk shade from artPolish
 * never run on an "r" tile. See "Plain gray roads" in docs/NOTES.md.
 *
 * Building depth (eave shadow, cornice, door jamb, threshold) is measured
 * in artPolish.js and painted around the buildingKit door. The door box
 * itself does not move. Felt pennants are the same idea: original wool
 * triangles on walls, gantries, and sidewalks, with the tip drawn again
 * by Overworld so it can sway one pixel. See "Art style polish".
 *
 * dirtStyle (cobble plaza, pebble trails) is Brick City's absolute tile
 * boxes. Ridgeview's plaza letter is "d" too, but those boxes clipped a
 * cobble patch onto the church. Ridgeview "d" is painted as pebble
 * instead. Flatland still goes through dirtStyle. See "Town themes and
 * palettes" in docs/NOTES.md.
 *
 * Ridgeview's south trailhead reuses the Brick City park idea (board +
 * rail fence + gate gap) with alpine paint: a wooden TRAILS trailhead
 * sign and rustic rails from RIDGEVIEW_PARK_ENTRANCE. Rails are paint
 * only — same as Brick City's park fences — so the dirt spine stays
 * walkable. The track booth uses that same wooden board (TRACK, lane-red
 * stripe, no rails) from RIDGEVIEW_TRACK_ENTRANCE. See "Town park
 * entrances" and "Ridgeview track entrance" in docs/NOTES.md.
 *
 * Runner letters (the pictures are drawn as text so the outline is easy
 * to see in the source):
 *   o outline   C cap   P panel   B brim   H hair
 *   s skin      Q cheek w eye-white  z highlight  e pupil  m mouth
 *   N collar    T shirt R stripe     D shorts
 *   k shoe      L lace  l sole
 *   A pack      (the small runner bag on the back and the side)
 * Light and dark letters (p, c, u, t, d, K, a, j) are the same part, just
 * the lit edge and the shaded edge. Light comes from the upper left, the
 * same direction as the building eave shadows. That is the 3-tone shading.
 *
 * Every filled pixel sits on a whole number. The overworld plants a
 * pixel contact shadow under the shoes so the runner sits on the tile
 * instead of floating. See "Character sprite polish" in docs/NOTES.md.
 */

import { ACTIVITY_BOARD, BUILDINGS, CITY_SIGNS, LANDMARKS, TILE, activationTiles, buildActiveWorld, buildWorld } from "@/game/town";
import { compositionFor } from "@/game/buildingKit";
import { RIDGEVIEW_PARK_ENTRANCE, RIDGEVIEW_TRACK_ENTRANCE } from "@/game/maps/layouts/ridgeviewLayout";
import { townLights } from "@/lib/lighting";
import { applyBrandOutfit, gearTint, hatColors } from "@/game/brandColors";
import { BRICK_CITY_THEME, themeFor } from "@/game/townThemes";
import { drawLakeportBuilding, drawLakeportLandmark, drawLakeportLanes, drawLakeportScenery } from "@/game/lakeportArt";
import { drawFlatlandBuilding, drawFlatlandLandmark, drawFlatlandScenery, flatlandOpenings } from "@/game/flatlandArt";
import { LAKEPORT_DRESSING } from "@/game/maps/layouts/lakeportLayout";
import { FLATLAND_DRESSING } from "@/game/maps/layouts/flatlandLayout";
import {
  KIT_PENNANT_OFFSET,
  applyNpcStyle,
  feltPalette,
  feltPennantBody,
  flatlandPennantLocal,
  groundEdgeBands,
  npcStyleFor,
  paintBuildingDepth,
  paintRects,
  pennantClearsOpenings,
  pennantHitsAsphalt,
  waterGlints,
} from "@/game/artPolish";

/** Set once per renderWorld so tile and building drawers share one look. */
let activeTheme = BRICK_CITY_THEME;
import { hatById } from "@/lib/catalog";
import { sponsoredCarry } from "@/lib/sponsors";

export const RUNNER_W = 32;
export const RUNNER_H = 40;
export const RUNNER_FRAMES = 12;

export const PALETTES = {
  male: {
    cap: "#e23b3b",
    panel: "#f4f7fb",
    hair: "#2a2140",
    skin: "#f3c7a4",
    eye: "#1c1c1c",
    mouth: "#d06558",
    shirt: "#f7f7f7",
    stripe: "#d23b3b",
    trim: "#2c4f8f",
    shorts: "#24366b",
    shoe: "#f7f7f7",
    sole: "#c0392b",
    lace: "#e23b3b",
  },
  female: {
    cap: "#2aa6a0",
    panel: "#2aa6a0",
    hair: "#24182f",
    skin: "#f3c7a4",
    eye: "#1c1c1c",
    mouth: "#d06558",
    shirt: "#e15b4c",
    stripe: "#e15b4c",
    trim: "#f6d3c4",
    shorts: "#242424",
    shoe: "#f7f7f7",
    sole: "#14988e",
    lace: "#2aa6a0",
  },
  rival: {
    cap: "#f2c14e",
    panel: "#fff4c2",
    hair: "#3a2418",
    skin: "#e8b48a",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#3d9a4a",
    stripe: "#f2f2f2",
    trim: "#214e28",
    shorts: "#1c1c1c",
    shoe: "#f7f7f7",
    sole: "#f2c14e",
    lace: "#3d9a4a",
  },
  ranger: {
    cap: "#8a5a32",
    panel: "#c4a06a",
    hair: "#3a2418",
    skin: "#e8b48a",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#6d7c3e",
    stripe: "#c4a06a",
    trim: "#3e4a22",
    shorts: "#c2a36b",
    shoe: "#6b4a32",
    sole: "#3a2418",
    lace: "#c4a06a",
  },
  jogger: {
    cap: "#e56aa0",
    panel: "#e56aa0",
    hair: "#24182f",
    skin: "#f3c7a4",
    eye: "#1c1c1c",
    mouth: "#d06558",
    shirt: "#f7f7f7",
    stripe: "#e56aa0",
    trim: "#f6d3c4",
    shorts: "#2a4f8f",
    shoe: "#f7f7f7",
    sole: "#e56aa0",
    lace: "#2a4f8f",
  },
  // Lakeport kits. Tracksmith colors: navy, cream, burgundy, forest, brass.
  // Original pixels. No club mark, no brand name on the shirt.
  navy: {
    cap: "#0A1E32",
    panel: "#F3EDE1",
    hair: "#1A120E",
    skin: "#C68642",
    eye: "#1c1c1c",
    mouth: "#a85a48",
    shirt: "#0A1E32",
    stripe: "#F3EDE1",
    trim: "#9A825C",
    shorts: "#F3EDE1",
    shoe: "#F7F4EE",
    sole: "#9A825C",
    lace: "#0A1E32",
  },
  burgundy: {
    cap: "#6B2E3C",
    panel: "#F4E9D7",
    hair: "#2A160F",
    skin: "#8D5524",
    eye: "#1c1c1c",
    mouth: "#a85a48",
    shirt: "#6B2E3C",
    stripe: "#F3EDE1",
    trim: "#9A825C",
    shorts: "#1A2744",
    shoe: "#F7F4EE",
    sole: "#6B2E3C",
    lace: "#F3EDE1",
  },
  ivory: {
    cap: "#F4F0E9",
    panel: "#0A1E32",
    hair: "#3A2418",
    skin: "#F3C7A4",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#F7F4EE",
    stripe: "#0A1E32",
    trim: "#9A825C",
    shorts: "#0A1E32",
    shoe: "#F7F4EE",
    sole: "#9A825C",
    lace: "#0A1E32",
  },
  forest: {
    cap: "#1E4A38",
    panel: "#F3EDE1",
    hair: "#1A120E",
    skin: "#E0B090",
    eye: "#1c1c1c",
    mouth: "#a85a48",
    shirt: "#1E4A38",
    stripe: "#F1E4B2",
    trim: "#9A825C",
    shorts: "#F3EDE1",
    shoe: "#3A2418",
    sole: "#1E4A38",
    lace: "#F3EDE1",
  },
  volunteer: {
    cap: "#F3EDE1",
    panel: "#922C48",
    hair: "#3A2418",
    skin: "#F1C27D",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#F7F4EE",
    stripe: "#922C48",
    trim: "#0A2240",
    shorts: "#0A2240",
    shoe: "#F7F4EE",
    sole: "#0A2240",
    lace: "#922C48",
  },
  rower: {
    cap: "#0A2240",
    panel: "#F1E4B2",
    hair: "#1A120E",
    skin: "#6B4423",
    eye: "#1c1c1c",
    mouth: "#a85a48",
    shirt: "#0A2240",
    stripe: "#F1E4B2",
    trim: "#CFC393",
    shorts: "#F3EDE1",
    shoe: "#F7F4EE",
    sole: "#0A2240",
    lace: "#CFC393",
  },
  coach: {
    cap: "#f4f4f4",
    panel: "#24366b",
    hair: "#3a2418",
    skin: "#e0b090",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#24366b",
    stripe: "#f2c14e",
    trim: "#f4f4f4",
    shorts: "#5c6168",
    shoe: "#f7f7f7",
    sole: "#24366b",
    lace: "#f2c14e",
  },
  // Flatland kits. Rappid black and sunset red, live oak, pink granite.
  // Original pixels. No shop name on the shirt.
  ink: {
    cap: "#121416",
    panel: "#F7F4EE",
    hair: "#1A120E",
    skin: "#C68642",
    eye: "#1c1c1c",
    mouth: "#a85a48",
    shirt: "#121416",
    stripe: "#E25B2A",
    trim: "#F7F4EE",
    shorts: "#2A2E32",
    shoe: "#F7F4EE",
    sole: "#E25B2A",
    lace: "#121416",
  },
  sunset: {
    cap: "#E25B2A",
    panel: "#F7F4EE",
    hair: "#3A2418",
    skin: "#E0B090",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#E25B2A",
    stripe: "#F7F4EE",
    trim: "#121416",
    shorts: "#121416",
    shoe: "#F7F4EE",
    sole: "#121416",
    lace: "#E25B2A",
  },
  oak: {
    cap: "#1E3D28",
    panel: "#E7D7B8",
    hair: "#1A120E",
    skin: "#C68642",
    eye: "#1c1c1c",
    mouth: "#a85a48",
    shirt: "#1E3D28",
    stripe: "#E7D7B8",
    trim: "#6B4A32",
    shorts: "#E7D7B8",
    shoe: "#6B4A32",
    sole: "#1E3D28",
    lace: "#E7D7B8",
  },
  granite: {
    cap: "#C98986",
    panel: "#F3E6D0",
    hair: "#3A2418",
    skin: "#E8B48A",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#C98986",
    stripe: "#F7F4EE",
    trim: "#5C3836",
    shorts: "#3E2A1C",
    shoe: "#F7F4EE",
    sole: "#8A5552",
    lace: "#C98986",
  },
  coral: {
    cap: "#DF5641",
    panel: "#F7F4EE",
    hair: "#2A160F",
    skin: "#F3C7A4",
    eye: "#1c1c1c",
    mouth: "#c45b4a",
    shirt: "#DF5641",
    stripe: "#F7F4EE",
    trim: "#121416",
    shorts: "#121416",
    shoe: "#F7F4EE",
    sole: "#DF5641",
    lace: "#121416",
  },
};

const MINI = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  F: ["111", "100", "110", "100", "100"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  K: ["101", "110", "100", "110", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "010"],
  V: ["101", "101", "101", "101", "010"],
  W: ["101", "101", "111", "111", "101"],
  Y: ["101", "101", "010", "010", "010"],
  "5": ["111", "100", "111", "001", "111"],
  " ": ["000", "000", "000", "000", "000"],
};

const OUTLINE = "#1c140f";

function ink(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const channel = (value) => Math.max(0, Math.min(255, value | 0)).toString(16).padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mix(a, b, t) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  return rgbToHex(
    pa[0] + (pb[0] - pa[0]) * t,
    pa[1] + (pb[1] - pa[1]) * t,
    pa[2] + (pb[2] - pa[2]) * t,
  );
}

function tones(hex) {
  return {
    light: mix(hex, "#fff8ea", 0.46),
    base: hex,
    dark: mix(hex, "#1c140f", 0.42),
  };
}

function paintMap(pal) {
  const cap = tones(pal.cap);
  const shirt = tones(pal.shirt);
  const skin = tones(pal.skin);
  const hair = tones(pal.hair);
  const shorts = tones(pal.shorts);
  const shoe = tones(pal.shoe);
  const sole = tones(pal.sole);
  // Pack cloth follows the trim, so a sponsor accent recolors the bag
  // with the collar and the cuffs. No logo is drawn on the pack.
  // Mix trim with shorts so a blue cuff does not turn the bag into a
  // second shirt. The sponsor accent still tints the cloth.
  const pack = tones(mix(pal.trim, pal.shorts, 0.4));
  const panel = pal.panel.toLowerCase() === pal.cap.toLowerCase() ? cap.light : pal.panel;
  return {
    o: OUTLINE,
    C: cap.base,
    c: cap.dark,
    p: cap.light,
    P: panel,
    B: cap.dark,
    H: hair.base,
    h: hair.light,
    s: skin.base,
    S: skin.dark,
    q: skin.light,
    Q: mix(pal.skin, pal.mouth, 0.45),
    w: "#f7fbff",
    z: "#ffffff",
    e: pal.eye,
    m: pal.mouth,
    N: pal.trim,
    T: shirt.base,
    t: shirt.dark,
    u: shirt.light,
    R: pal.stripe,
    D: shorts.base,
    d: shorts.dark,
    k: shoe.base,
    K: shoe.dark,
    L: pal.lace,
    l: sole.base,
    f: sole.dark,
    A: pack.base,
    a: pack.light,
    j: pack.dark,
    // Belt or vest. Missing means those pixels are not drawn, so a
    // runner with no sponsored carry item keeps the plain shirt.
    v: pal.carry,
  };
}

function shirtXs(chars) {
  const xs = [];
  chars.forEach((ch, x) => {
    if (ch === "T" || ch === "t" || ch === "u" || ch === "R") xs.push(x);
  });
  return xs;
}

function dyeShirtRow(rows, y) {
  if (!rows[y]) return;
  const chars = rows[y].split("");
  const xs = shirtXs(chars);
  if (xs.length < 3) return;
  // Leave the outer shirt pixel. It is the edge of the torso, and
  // painting it makes the belt look wider than the body.
  for (let i = 1; i < xs.length - 1; i += 1) chars[xs[i]] = "v";
  rows[y] = chars.join("");
}

function dyeStraps(rows, y) {
  if (!rows[y]) return;
  const chars = rows[y].split("");
  const xs = shirtXs(chars);
  if (xs.length < 6) return;
  chars[xs[1]] = "v";
  chars[xs[2]] = "v";
  chars[xs[xs.length - 3]] = "v";
  chars[xs[xs.length - 2]] = "v";
  rows[y] = chars.join("");
}

/**
 * A belt is the waist row. A vest adds two straps on the chest.
 * Letter v is the gear-sponsor tint. No wordmark, no logo shape.
 */
function stampCarry(rows, kind, band) {
  if ((kind !== "belt" && kind !== "vest") || !band) return;
  dyeShirtRow(rows, band.waist);
  if (kind !== "vest") return;
  for (let y = band.chestTop; y <= band.chestBottom; y += 1) dyeStraps(rows, y);
}

function newRows(height) {
  return Array.from({ length: height }, () => ".".repeat(RUNNER_W));
}

function stamp(rows, x, y, body) {
  if (y < 0 || y >= rows.length || !body) return;
  const chars = rows[y].split("");
  for (let i = 0; i < body.length; i += 1) {
    const xx = x + i;
    if (xx < 0 || xx >= RUNNER_W) continue;
    if (body[i] !== ".") chars[xx] = body[i];
  }
  rows[y] = chars.join("");
}

function stampBlock(rows, x, y, lines) {
  lines.forEach((line, index) => stamp(rows, x, y + index, line));
}

function writeCentered(rows, y, body) {
  const pad = Math.max(0, RUNNER_W - body.length);
  stamp(rows, Math.floor(pad / 2), y, body);
}

/**
 * The walk is four frames: idle, strideA, idle, strideB.
 * Frame 0 and frame 2 share the idle drawing. Stride A (frame 1) puts
 * the screen-left leg forward. Stride B (frame 3) swaps them. The whole
 * body then lifts one pixel on the stride frames so the step has weight.
 * phase 1 / -1 is that left-forward / right-forward choice.
 */
function phaseOf(frame) {
  const cycle = ((frame % 4) + 4) % 4;
  if (cycle === 1) return 1;
  if (cycle === 3) return -1;
  return 0;
}

function plantFeet(rows) {
  let lowest = 0;
  rows.forEach((line, y) => {
    if ([...line].some((ch) => ch !== ".")) lowest = y;
  });
  const shift = rows.length - 2 - lowest;
  if (shift === 0) return rows;
  const next = newRows(rows.length);
  rows.forEach((line, y) => {
    const ny = y + shift;
    if (ny >= 0 && ny < rows.length) next[ny] = line;
  });
  return next;
}

function applyBob(rows, bob) {
  if (!bob) return rows;
  const next = newRows(rows.length);
  rows.forEach((line, y) => {
    const ny = y + bob;
    if (ny >= 0 && ny < rows.length) next[ny] = line;
  });
  return next;
}

function stampArm(rows, x, top, reach) {
  // 3px arms (outline, cloth, outline) sit against the torso. A 4px arm
  // left a second outline beside the shirt and read as a floating stick.
  const len = reach > 0 ? 7 : reach < 0 ? 5 : 6;
  const y0 = top + (reach > 0 ? 1 : reach < 0 ? -1 : 0);
  for (let i = 0; i < len; i += 1) {
    const hand = i >= len - 2;
    const cuff = i === len - 3;
    const mid = hand ? "s" : cuff ? "N" : i === 0 ? "u" : "T";
    stamp(rows, x, y0 + i, `o${mid}o`);
  }
  stamp(rows, x, y0 + len, "ooo");
}

function stampShoe(rows, x, y) {
  // Four rows: upper, lace, sole, outline. The old fifth sole row made
  // the sneakers taller than the legs and they stacked into a blob on
  // the side view.
  stamp(rows, x, y, "okkkkko");
  stamp(rows, x, y + 1, "oKLLKKo");
  stamp(rows, x, y + 2, "olllllo");
  stamp(rows, x, y + 3, "ooooooo");
}

function stampLeg(rows, x, y, forward) {
  const len = forward ? 4 : 3;
  const y0 = y + (forward ? 1 : 0);
  const x0 = x + (forward ? -1 : 0);
  for (let i = 0; i < len; i += 1) stamp(rows, x0 + 1, y0 + i, "oso");
  stampShoe(rows, x0, y0 + len);
}

function stampLegs(rows, y, phase) {
  const leftForward = phase === 1;
  const rightForward = phase === -1;
  stampLeg(rows, 8, y + (rightForward ? -1 : 0), leftForward);
  stampLeg(rows, 16, y + (leftForward ? -1 : 0), rightForward);
}

function stampPonytail(rows, pose, y) {
  // A short blob beside the cap read as a smudge. The tail now leaves
  // the cap, widens, and hangs to the shoulder so it reads at game scale.
  if (pose === "up") {
    stampBlock(rows, 13, y + 7, ["oHHHHo", "ohHHHho", "oHHHHHo", ".oHHHo", "..oHHo", "...oHo"]);
    return;
  }
  if (pose === "side") {
    // Start at x=8 so the tail shares an edge with the cap. x=2 left a
    // gap, and the tail read as a detached wing.
    stampBlock(rows, 8, y + 5, [".oHHHo", "oHHHHo", "ohHHHo", ".oHHHo", "..oHHo", "...oHo"]);
    return;
  }
  // Hangs off the right side of the head, the way the concept sheet draws it.
  stampBlock(rows, 21, y + 4, ["oHHHo", "oHHHHo", "ohHHHo", ".oHHHo", "..oHHo", "...oHo", "....oo"]);
}

function stampFrontPack(rows, y0) {
  // Two strap pixels on the collar. The bag itself is on the back, so
  // the front only hints that the runner is carrying something.
  stamp(rows, 12, y0 + 15, "A");
  stamp(rows, 19, y0 + 15, "A");
}

function stampBackPack(rows, y0) {
  // Drawn after the shirt so the bag sits on the jacket, above the
  // shorts. Upper-left pixels are the light letter `a`; the lower-right
  // is `j`. Same upper-left light as the cap and the building eaves.
  stampBlock(rows, 12, y0 + 11, [
    ".oooooo.",
    "oAaaaaAo",
    "oAAAAAAo",
    "oAAAAAjo",
    ".oooooo.",
  ]);
  stamp(rows, 12, y0 + 10, "A");
  stamp(rows, 19, y0 + 10, "A");
}

function stampSidePack(rows, y0) {
  // Facing right, so the back is screen-left. The bag sits behind the
  // torso, not on the chest.
  stampBlock(rows, 9, y0 + 13, [
    ".oooo.",
    "oaaAAo",
    "oAAAAo",
    "oAAjjo",
    ".oooo.",
  ]);
}

function frontBody(rows, y0) {
  // Each string is centered on the 32px frame. Every face row is the
  // same width so the mouth cannot slide a pixel off the eyes. The
  // brim is a dark cap edge, not a solid black bar (that read as a
  // unibrow). Light `p` sits on the upper-left of the crown.
  const lines = [
    [0, "..opCCCCCCco.."],
    [1, ".opCCCCCCCCco."],
    [2, "oCCPPPPPPCCCCo"],
    [3, "oCCPPPPPPCCCCo"],
    [4, "oCCCCCCCCCCCCo"],
    [5, "oBBBBBBBBBBBBo"],
    [6, "oHssssssssssHo"],
    [7, "osssssssssssso"],
    [8, "osswzesswzesso"],
    [9, "oosseessseesso"],
    [10, "osQssmmmssQsso"],
    [11, "oossssssssssoo"],
    [12, ".oossssssssoo."],
    [13, "oNNTTTTTTNNNNo"],
    [14, "ouTTTTTTTTTTto"],
    [15, "oTTTTTRRRRTTTo"],
    [16, "oTTTTTTTTTTTTo"],
    [17, "otTTTTTTTTTTto"],
    [18, "ouDDDDDDDDDDto"],
    [19, "oDDDDDDDDDDDDo"],
    [20, "oDddddddddDDDo"],
    [21, "odDDDDDDDDDDdo"],
  ];
  for (const [dy, body] of lines) writeCentered(rows, y0 + dy, body);
}

function buildFront(frame, gender, { wave = false, height = RUNNER_H, y0 = 2, carryKind = null } = {}) {
  const phase = wave ? 0 : phaseOf(frame);
  const rows = newRows(height);
  const armY = y0 + 14;
  // Arms go down first. The shirt is stamped after them so it covers the
  // inner outline and the sleeves look attached instead of floating.
  if (!wave) {
    const leftReach = phase === 1 ? -1 : phase === -1 ? 1 : 0;
    const rightReach = -leftReach;
    stampArm(rows, 6, armY, leftReach);
    stampArm(rows, 23, armY, rightReach);
  } else {
    stampArm(rows, 6, armY, 0);
  }
  frontBody(rows, y0);
  stampFrontPack(rows, y0);
  if (wave) {
    // Drawn after the body so the shirt does not erase it. The hand sits
    // above the cap and bobs between the two title frames.
    const lift = frame % 2 === 0 ? 0 : -3;
    const top = y0 + lift;
    stampBlock(rows, 21, top, [
      ".oooo.",
      "osssso",
      "osssso",
      ".oooo.",
    ]);
    // 4px sleeve: outline, shirt, shade, outline. A 3px white sleeve
    // vanished on the cream title screen and read as two black poles.
    // Draw down to a fixed shoulder row so the lifted frame still meets
    // the body. A fixed length left a gap when the hand bobbed up.
    const shoulder = y0 + 13;
    for (let y = top + 4; y <= shoulder; y += 1) {
      stamp(rows, 22, y, y === shoulder - 2 ? "oNNo" : "oTto");
    }
  }
  stampLegs(rows, y0 + 22, phase);
  if (gender === "female") stampPonytail(rows, "down", y0);
  // After the shirt, before the feet are planted, so the belt stays on
  // the waist when the whole body shifts down to the frame.
  stampCarry(rows, carryKind, { waist: y0 + 17, chestTop: y0 + 14, chestBottom: y0 + 16 });
  return applyBob(plantFeet(rows), wave ? 0 : phase === 0 ? 0 : -1);
}

function buildUp(frame, gender, carryKind) {
  const phase = phaseOf(frame);
  const rows = newRows(RUNNER_H);
  const y0 = 2;
  const leftReach = phase === 1 ? -1 : phase === -1 ? 1 : 0;
  stampArm(rows, 6, y0 + 14, leftReach);
  stampArm(rows, 23, y0 + 14, -leftReach);
  const lines = [
    [0, "..opCCCCCCco.."],
    [1, ".opCCCCCCCCco."],
    [2, "oCCCCCCCCCCCCo"],
    [3, "oCCPPPPPPCCCCo"],
    [4, "oCCCCCCCCCCCCo"],
    [5, "oBBBBBBBBBBBBo"],
    [6, "ohHHHHHHHHHHhc"],
    [7, "oHHHHHHHHHHHHo"],
    [8, "ohHHHHHHHHHHho"],
    [9, "ooHHHHHHHHHHoo"],
    [10, ".oossssssssoo."],
    [11, "oNNTTTTTTNNNNo"],
    [12, "ouTTTTTTTTTTto"],
    [13, "oTTTTTRRRRTTTo"],
    [14, "oTTTTTTTTTTTTo"],
    [15, "otTTTTTTTTTTto"],
    [16, "ouDDDDDDDDDDto"],
    [17, "oDDDDDDDDDDDDo"],
    [18, "oDddddddddDDDo"],
    [19, "odDDDDDDDDDDdo"],
  ];
  for (const [dy, body] of lines) writeCentered(rows, y0 + dy, body);
  stampBackPack(rows, y0);
  stampLegs(rows, y0 + 20, phase);
  if (gender === "female") stampPonytail(rows, "up", y0);
  stampCarry(rows, carryKind, { waist: y0 + 15, chestTop: y0 + 12, chestBottom: y0 + 14 });
  return applyBob(plantFeet(rows), phase === 0 ? 0 : -1);
}

function buildSide(frame, gender, carryKind) {
  const phase = phaseOf(frame);
  const rows = newRows(RUNNER_H);
  const y0 = 4;
  stampSidePack(rows, y0);
  stampBlock(rows, 11, y0, [
    "..opCCCco.",
    ".opCCCCCCco",
    ".oCCPPPCCco",
    ".oCCCCCCCCo",
    "oBBBBBBBBBco",
    ".ohHHHHHHhc",
    ".ossssssso.",
    ".osswzesso.",
    ".ossseesso.",
    ".ossmmsso..",
    ".oosssssoo.",
    "..ossssso..",
    ".oNTTTTNo..",
    ".ouTTTTTto.",
    ".oTTRRTTTo.",
    ".oTTTTTTTo.",
    ".otTTTTTto.",
    ".oDDDDDDDo.",
    ".oDdddddDo.",
    ".odDDDDDdo.",
  ]);
  // Near leg (screen-right) and far leg. Shoes sit on separate columns
  // with a gap so the outlines do not melt into one blob.
  if (phase === 0) {
    stampBlock(rows, 12, y0 + 20, ["oso", "oso", "oso"]);
    stampShoe(rows, 8, y0 + 23);
    stampBlock(rows, 18, y0 + 20, ["oso", "oso"]);
    stampShoe(rows, 16, y0 + 22);
  } else if (phase === 1) {
    stampBlock(rows, 11, y0 + 19, ["oso", "oso", "oso"]);
    stampShoe(rows, 7, y0 + 22);
    stampBlock(rows, 18, y0 + 20, ["oso", "oso", "oso"]);
    stampShoe(rows, 17, y0 + 23);
  } else {
    stampBlock(rows, 18, y0 + 19, ["oso", "oso"]);
    stampShoe(rows, 16, y0 + 21);
    stampBlock(rows, 12, y0 + 20, ["oso", "oso", "oso"]);
    stampShoe(rows, 8, y0 + 23);
  }
  const armReach = phase === 1 ? 1 : phase === -1 ? -1 : 0;
  // Near arm sits just in front of the chest. Stamping it on top of the
  // shirt punched holes in the stripe and read as a boxing glove.
  stampArm(rows, 19, y0 + 13, armReach);
  stamp(rows, 19, y0 + 13 + (armReach > 0 ? 8 : 6), "oso");
  if (gender === "female") stampPonytail(rows, "side", y0);
  // Last shirt row of the side body is the waist. The three rows above
  // it are the chest, where a vest's straps sit.
  stampCarry(rows, carryKind, { waist: y0 + 16, chestTop: y0 + 13, chestBottom: y0 + 15 });
  return applyBob(plantFeet(rows), phase === 0 ? 0 : -1);
}

function buildRunnerRows(pose, frame, gender, carryKind) {
  if (pose === "wave") return buildFront(frame, gender, { wave: true, height: 48, y0: 10, carryKind });
  if (pose === "up") return buildUp(frame, gender, carryKind);
  if (pose === "side") return buildSide(frame, gender, carryKind);
  return buildFront(frame, gender, { carryKind });
}

/**
 * Letter rows for one frame, after NPC extras. Tests read this instead
 * of a canvas, so a broken outline shows up as a missing "o" rather
 * than a screenshot nobody runs in CI.
 */
export function runnerFrameRows(pose, frame, gender, palette) {
  const pal = resolvePalette(palette, gender);
  return applyNpcStyle(
    buildRunnerRows(pose, frame, gender, pal.carryKind),
    pal.npcStyle,
    pose === "wave" ? "down" : pose,
  );
}

function resolvePalette(palette, gender) {
  if (palette && typeof palette === "object") return palette;
  if (typeof palette === "string" && PALETTES[palette]) return PALETTES[palette];
  return PALETTES[gender] || PALETTES.male;
}

/**
 * Default clothes, unless a shoe sponsor is on the save. The same object
 * is what the walk sheet, the HUD portrait, and the title wave paint, so
 * a new deal recolors every frame at once. Nutrition sponsors do not
 * change clothes. A gear tint is a separate field: carry and carryKind.
 * It does not replace the shirt color. The v pixels read it.
 */
export function runnerPalette(gender, sponsorId, carry, hat) {
  const base = PALETTES[gender === "female" ? "female" : "male"] || PALETTES.male;
  // Copy before a hat recolor. applyBrandOutfit returns the original
  // object when there is no shoe deal, and that object is the shared
  // male or female palette. Editing it would recolor every runner.
  let painted = { ...applyBrandOutfit(base, sponsorId) };
  if (hat?.color) {
    painted = { ...painted, cap: hat.color, panel: hat.panel || hat.color };
  }
  if (!carry?.carry) return painted;
  return { ...painted, carry: carry.carry, carryKind: carry.carryKind || "belt" };
}

/**
 * Shoe sponsor on the clothes, gear sponsor on the belt or vest.
 * The tint is looked up from the deal id. It is not stored in the save.
 * Wearing a different brand's item leaves the shirt alone.
 */
export function runnerLook(state) {
  const worn = sponsoredCarry(state);
  const tint = worn ? gearTint(worn.id) : null;
  const carry = tint ? { carry: tint, carryKind: worn.kind } : null;
  // The cap pixels are the running hat when one is equipped. The shoe
  // sponsor still owns the shirt. No logo is drawn, only the brand color.
  const hatItem = hatById(state?.gear?.hat);
  const hat = hatItem ? hatColors(hatItem.colorKey) : null;
  return runnerPalette(state?.runner?.gender, state?.sponsors?.shoe || null, carry, hat);
}

function blitRows(ctx, ox, oy, rows, palette, gender) {
  const colors = paintMap(resolvePalette(palette, gender));
  for (let y = 0; y < rows.length; y += 1) {
    const line = rows[y];
    for (let x = 0; x < line.length; x += 1) {
      const color = colors[line[x]];
      if (!color) continue;
      ink(ctx, ox + x, oy + y, 1, 1, color);
    }
  }
}

/**
 * One runner frame, 32 by 40 (the wave pose is taller). pose is "down",
 * "up", or "side". The side pose faces right; the overworld flips the
 * sprite for left. frame 0 and 2 are idle, 1 is stride A, 3 is stride B.
 */
export function drawRunnerSprite(ctx, ox, oy, pose, frame, palette, gender) {
  const pal = resolvePalette(palette, gender);
  // npcStyle is only set for townspeople. The player's sheet leaves it
  // off, so a sponsor outfit does not grow a random beanie.
  const rows = runnerFrameRows(pose, frame, gender, pal);
  blitRows(ctx, ox, oy, rows, pal, gender);
}

/**
 * Townsperson colors plus a stable hat and pack/bib/jacket.
 * The id picks the style, so Willa is always Willa.
 */
export function npcLook(npc) {
  const gender = npc?.gender === "female" ? "female" : "male";
  const base = resolvePalette(npc?.palette, gender);
  return { ...base, npcStyle: npcStyleFor(npc?.id || npc?.name || "town") };
}

/** Twelve frames: 4 down, 4 up, 4 side. Each four is idle, strideA, idle, strideB. */
export function makeRunnerSheet(palette, gender) {
  const canvas = document.createElement("canvas");
  canvas.width = RUNNER_W * RUNNER_FRAMES;
  canvas.height = RUNNER_H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const poses = ["down", "up", "side"];
  poses.forEach((pose, poseIndex) => {
    for (let frame = 0; frame < 4; frame += 1) {
      drawRunnerSprite(ctx, (poseIndex * 4 + frame) * RUNNER_W, 0, pose, frame, palette, gender);
    }
  });
  return canvas;
}

/**
 * Title-screen runner. Same outlined body as the overworld sprite, with
 * one arm up. Frame 1 lifts the hand so the wave reads at a glance.
 * The 3× blow-up is still nearest-neighbor: we draw the tiny picture
 * first, then scale that canvas, so the blocks stay square.
 */
export function paintWave(canvas, gender, frame, palette) {
  const scale = 3;
  const pal = resolvePalette(palette, gender);
  const rows = buildRunnerRows("wave", frame, gender, pal.carryKind);
  const tiny = document.createElement("canvas");
  tiny.width = RUNNER_W;
  tiny.height = rows.length;
  const tinyCtx = tiny.getContext("2d");
  tinyCtx.imageSmoothingEnabled = false;
  blitRows(tinyCtx, 0, 0, rows, palette || gender, gender);
  canvas.width = RUNNER_W * scale;
  canvas.height = rows.length * scale;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tiny, 0, 0, canvas.width, canvas.height);
}

const GLYPHS = {
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
};

function wordCells(word) {
  const cells = [];
  let cursor = 0;
  for (const letter of word) {
    const glyph = GLYPHS[letter];
    glyph.forEach((glyphRow, y) => {
      [...glyphRow].forEach((bit, x) => {
        if (bit === "1") cells.push([cursor + x, y]);
      });
    });
    cursor += 6;
  }
  return { cells, width: cursor - 1 };
}

function paintBrickCell(ctx, x, y, size) {
  ink(ctx, x, y, size, size, "#c44732");
  ink(ctx, x, y, size, 1, "#f0d7b8");
  ink(ctx, x, y, 1, size, "#f0d7b8");
  ink(ctx, x + 1, y + size - 2, size - 2, 1, "#8d2e22");
  if (size > 4) ink(ctx, x + 2, y + 2, Math.max(1, size - 4), 1, "#e07a5f");
}

/**
 * Stacked BRICK / CITY. Each letter pixel is a tiny brick, then a blue
 * outline is stamped around the whole word. Straight baseline, not an arch.
 */
export function paintLogo(canvas) {
  const cell = 7;
  const brick = wordCells("BRICK");
  const city = wordCells("CITY");
  const pad = cell;
  const rowH = 7 * cell;
  const gap = cell + 2;
  const width = Math.max(brick.width, city.width) * cell + pad * 2;
  canvas.width = width;
  canvas.height = rowH * 2 + gap + pad * 2;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  drawBrickWord(ctx, brick, (width - brick.width * cell) / 2, pad, cell);
  drawBrickWord(ctx, city, (width - city.width * cell) / 2, pad + rowH + gap, cell);
}

function drawBrickWord(ctx, word, originX, originY, cell) {
  const set = new Set(word.cells.map(([x, y]) => `${x},${y}`));
  for (const [x, y] of word.cells) {
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        if (set.has(`${x + ox},${y + oy}`)) continue;
        ink(ctx, originX + (x + ox) * cell, originY + (y + oy) * cell, cell, cell, "#1d4ed8");
      }
    }
  }
  for (const [x, y] of word.cells) {
    paintBrickCell(ctx, originX + x * cell, originY + y * cell, cell);
  }
}

export function paintMiniText(ctx, text, x, y, color, scale = 1) {
  let cursor = 0;
  const pixels = text.toUpperCase();
  for (const ch of pixels) {
    const glyph = MINI[ch] || MINI[" "];
    glyph.forEach((glyphRow, yy) => {
      [...glyphRow].forEach((bit, xx) => {
        if (bit === "1") ink(ctx, x + (cursor + xx) * scale, y + yy * scale, scale, scale, color);
      });
    });
    cursor += 4;
  }
  return cursor * scale;
}

function paintOutlinedText(ctx, text, x, y, color, scale = 1) {
  // One source pixel of shadow, not `scale` pixels. A 2px shadow on a
  // 2× letter turns HOME into a black rectangle.
  paintMiniText(ctx, text, x + 1, y + 1, "#6b4428", scale);
  return paintMiniText(ctx, text, x, y, color, scale);
}

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}

function drawFlower(ctx, x, y, salt) {
  const colors = ["#f4f6ef", "#f2c14e", "#e56aa0", "#7ec8ea", "#e15b4c"];
  const color = colors[salt % colors.length];
  ink(ctx, x, y + 2, 1, 3, "#245c22");
  ink(ctx, x - 1, y, 3, 2, OUTLINE);
  ink(ctx, x, y - 1, 1, 2, color);
  ink(ctx, x - 1, y, 1, 1, color);
  ink(ctx, x + 1, y, 1, 1, color);
  ink(ctx, x, y + 1, 1, 1, "#fff4c2");
}

function drawDeepGrass(ctx, px, py, x, y) {
  // Darker and taller than the town lawn, so a step reads as wild grass
  // the way a handheld RPG's tall grass does. These pixels are original.
  // They are not a copy of any other game's grass tile.
  const theme = activeTheme;
  const n = hash(x, y);
  const base = (x + y) % 2 === 0 ? theme.deepGrassA : theme.deepGrassB;
  ink(ctx, px, py, TILE, TILE, base);
  const blades = [[3, 4], [9, 12], [16, 6], [24, 14], [7, 20], [20, 22], [13, 8]];
  blades.forEach(([bx, by], index) => {
    const height = 9 + (index % 3) * 2;
    ink(ctx, px + bx, py + by, 2, height, theme.deepBlade);
    ink(ctx, px + bx, py + by, 1, height - 3, theme.deepLit);
    if (index % 2 === 0) ink(ctx, px + bx + 2, py + by + 3, 1, height - 4, theme.deepShade);
  });
  if (n % 3 === 0) ink(ctx, px + 8, py + 5, 2, 2, theme.deepSeedA);
  if (n % 4 === 0) ink(ctx, px + 22, py + 16, 2, 2, theme.deepSeedB);
}

function drawGrass(ctx, px, py, x, y) {
  const theme = activeTheme;
  const n = hash(x, y);
  // Ridgeview: cooler alpine base, with golden meadow patches by salt.
  let base = (x + y) % 2 === 0 ? theme.grassA : theme.grassB;
  if (theme.id === "ridgeview" && n % 7 === 0) base = "#c4a24a";
  if (theme.id === "ridgeview" && n % 11 === 0) base = "#b87838";
  ink(ctx, px, py, TILE, TILE, base);
  ink(ctx, px + (n % 18), py + ((n >>> 3) % 16), 4, 2, theme.grassLit);
  ink(ctx, px + ((n >>> 6) % 20), py + ((n >>> 9) % 18), 3, 2, theme.grassShade);
  const blades = [[3, 7], [12, 20], [22, 8], [8, 26], [26, 18]];
  blades.forEach(([bx, by], index) => {
    if ((n >>> index) & 1) return;
    ink(ctx, px + bx, py + by, 1, 3, theme.grassBlade);
    ink(ctx, px + bx + 1, py + by + 1, 1, 2, theme.grassTip);
  });
  if (n % 6 === 0) drawFlower(ctx, px + 8 + (n % 10), py + 8 + ((n >>> 4) % 12), n);
  if (n % 9 === 0) drawFlower(ctx, px + 18, py + 22, n >>> 2);
}

function drawFlowerBed(ctx, px, py, x, y) {
  drawGrass(ctx, px, py, x, y);
  drawFlower(ctx, px + 8, py + 10, x + y);
  drawFlower(ctx, px + 18, py + 8, x * 2 + y);
  drawFlower(ctx, px + 14, py + 20, x + y * 3);
  drawFlower(ctx, px + 24, py + 16, y + 4);
}

/** Sidewalk counts as pavement so a curb is not drawn against a door path. */
function isPavement(code) {
  return code === "r" || code === "x" || code === "s" || code === "d" || code === "k";
}

/**
 * Old zebra / lane-dash whites. Kept as an empty list so tests can prove
 * drawRoad never paints them again. Crosswalk paint lived only in art —
 * there was never a separate ground letter for hashes.
 */
export const ROAD_MARKING_COLORS = [];

/**
 * Paint one asphalt tile: plain gray slab + light texture + curbs.
 * No white crosswalk hashes, no zebra bands, no center-line dashes.
 * Walkability stays the ground letter "r" (unchanged).
 */
export function paintAsphaltTile(ctx, px, py, x, y, ground) {
  const n = hash(x, y);
  ink(ctx, px, py, TILE, TILE, "#7d858e");
  ink(ctx, px + (n % 22), py + ((n >>> 4) % 20), 3, 2, "#9aa3ac");
  ink(ctx, px + ((n >>> 8) % 24), py + ((n >>> 11) % 18), 4, 1, "#5c646c");
  const at = (dx, dy) => ground[y + dy]?.[x + dx];
  // Curbs only where the slab meets grass / trees / water — not where a
  // sidewalk or dirt path continues the walk. That is what used to draw
  // a hard seam when a sidewalk stub cut a vertical road in half.
  const curbUp = !isPavement(at(0, -1));
  const curbDown = !isPavement(at(0, 1));
  const curbLeft = !isPavement(at(-1, 0));
  const curbRight = !isPavement(at(1, 0));
  if (curbUp) {
    ink(ctx, px, py, TILE, 3, "#4a515a");
    ink(ctx, px, py, TILE, 1, "#c5ccd4");
  }
  if (curbDown) {
    ink(ctx, px, py + TILE - 3, TILE, 3, "#4a515a");
    ink(ctx, px, py + TILE - 1, TILE, 1, "#9aa3ab");
  }
  if (curbLeft) {
    ink(ctx, px, py, 3, TILE, "#4a515a");
    ink(ctx, px, py, 1, TILE, "#c5ccd4");
  }
  if (curbRight) {
    ink(ctx, px + TILE - 3, py, 3, TILE, "#4a515a");
    ink(ctx, px + TILE - 1, py, 1, TILE, "#9aa3ab");
  }
  // Intentionally no crosswalk / zebra / lane-dash paint. Unique town
  // layouts put sidewalks next to roads often; the old neighbor check
  // then striped whole intersections and long street runs white.
}

function drawRoad(ctx, px, py, x, y, ground) {
  paintAsphaltTile(ctx, px, py, x, y, ground);
}

function drawPebble(ctx, px, py, x, y) {
  const theme = activeTheme;
  const n = hash(x, y);
  ink(ctx, px, py, TILE, TILE, theme.pebbleBase);
  ink(ctx, px, py + TILE - 3, TILE, 3, theme.pebbleEdge);
  const stones = [[4, 6], [14, 8], [22, 18], [8, 20], [18, 24]];
  stones.forEach(([sx, sy], index) => {
    const tone = (n + index) % 3;
    const color = theme.pebbleStones[tone] || theme.pebbleStones[0];
    ink(ctx, px + sx, py + sy, 5, 4, OUTLINE);
    ink(ctx, px + sx + 1, py + sy + 1, 3, 2, color);
  });
  if ((n + x) % 4 === 0) {
    ink(ctx, px + 2, py + 2, 1, 2, theme.pebbleMoss);
    ink(ctx, px + TILE - 4, py + TILE - 6, 1, 2, theme.pebbleMoss);
  }
}

function drawCobble(ctx, px, py, x, y) {
  ink(ctx, px, py, TILE, TILE, "#8f8578");
  const stones = [
    [1, 1, 9, 7], [11, 1, 10, 7], [22, 1, 9, 7],
    [1, 9, 12, 7], [14, 9, 8, 7], [23, 9, 8, 7],
    [1, 17, 8, 7], [10, 17, 11, 7], [22, 17, 9, 7],
    [1, 25, 14, 6], [16, 25, 15, 6],
  ];
  for (const [sx, sy, sw, sh] of stones) {
    const tone = (x + y + sx + sy) % 3;
    const fill = tone === 0 ? "#e4d9cc" : tone === 1 ? "#cbbba8" : "#b3a494";
    const dark = tone === 0 ? "#8d8276" : "#6e655c";
    ink(ctx, px + sx, py + sy, sw, sh, OUTLINE);
    if (sw > 2 && sh > 2) {
      ink(ctx, px + sx + 1, py + sy + 1, sw - 2, sh - 2, fill);
      ink(ctx, px + sx + 1, py + sy + 1, sw - 3, 1, "#f4efe8");
      ink(ctx, px + sx + 1, py + sy + sh - 2, sw - 2, 1, dark);
    }
  }
}

function drawSidewalk(ctx, px, py, x, y, ground) {
  // Pale slabs, lighter than the asphalt and the cobble plaza, so the
  // walk reads as a path from the curb to the door. Edges that meet a
  // road stay open (no dark lip) so the seam reads as a join, not a cut.
  const n = hash(x, y);
  ink(ctx, px, py, TILE, TILE, activeTheme.sidewalk || "#d7d0c3");
  const at = (dx, dy) => ground?.[y + dy]?.[x + dx];
  if (!isPavement(at(0, -1))) ink(ctx, px, py, TILE, 1, "#f6f1e6");
  if (!isPavement(at(0, 1))) ink(ctx, px, py + TILE - 2, TILE, 2, "#a9a193");
  ink(ctx, px + 15, py + 2, 2, TILE - 4, "#b7b0a2");
  ink(ctx, px + 2, py + 15, TILE - 4, 2, "#b7b0a2");
  ink(ctx, px + 3 + (n % 8), py + 5, 4, 1, "#eee8dc");
  ink(ctx, px + 18, py + 22, 5, 1, "#c4bdb0");
}

function drawStep(ctx, px, py) {
  ink(ctx, px, py, TILE, TILE, "#b7aa9a");
  ink(ctx, px, py, TILE, TILE, "#cfc4b4");
  ink(ctx, px + 2, py + 4, TILE - 4, 2, "#f4f0e8");
  ink(ctx, px + 2, py + 14, TILE - 4, 2, "#8d8478");
  ink(ctx, px + 2, py + 22, TILE - 4, 2, "#f4f0e8");
  ink(ctx, px, py + TILE - 3, TILE, 3, "#6e6860");
}

function dirtStyle(x, y) {
  if (x >= 12 && x <= 23 && y >= 10 && y <= 19) return "cobble";
  // Park loop, the south trail, and the mountain path are the same pebble
  // dirt. The old check only knew the three gate tiles at x=30.
  if (y >= 22 && x >= 14) return "pebble";
  if (y <= 7 && x >= 27) return "pebble";
  if (x === 26 && y >= 11 && y <= 18) return "pebble";
  return "step";
}

function drawDirt(ctx, px, py, x, y) {
  const style = dirtStyle(x, y);
  if (style === "cobble") drawCobble(ctx, px, py, x, y);
  else if (style === "pebble") drawPebble(ctx, px, py, x, y);
  else drawStep(ctx, px, py);
}

function drawTree(ctx, px, py, x, y) {
  drawGrass(ctx, px, py, x, y);
  const theme = activeTheme;
  if (theme.treeShape === "conifer") {
    drawConifer(ctx, px, py, x, y);
    return;
  }
  if (theme.treeShape === "elm") {
    drawElm(ctx, px, py);
    return;
  }
  if (theme.treeShape === "liveoak") {
    drawLiveOak(ctx, px, py);
    return;
  }
  const cx = px + 16;
  const top = py + 3;
  const bands = [8, 12, 16, 20, 22, 24, 24, 22, 18, 14];
  bands.forEach((w, i) => {
    ink(ctx, cx - (w + 2) / 2, top + i * 2, w + 2, 2, OUTLINE);
  });
  bands.forEach((w, i) => {
    const color = i > 7 ? theme.treeBands[2] : i < 3 ? theme.treeBands[0] : theme.treeBands[1];
    ink(ctx, cx - w / 2, top + i * 2, w, 2, color);
  });
  ink(ctx, cx - 5, top + 4, 6, 3, theme.treeHighlight);
  ink(ctx, cx - 3, top + 18, 6, 10, OUTLINE);
  ink(ctx, cx - 2, top + 19, 4, 8, theme.treeTrunk);
  ink(ctx, cx - 2, top + 19, 1, 8, theme.treeTrunkLit);
}

/** Tall spruce / pine. Denser and pointier than Brick City's round trees. */
function drawConifer(ctx, px, py, x, y) {
  const theme = activeTheme;
  const cx = px + 16;
  const top = py + 1;
  // Three stacked triangles, dark teal-green with near-black shadow.
  const tiers = [
    { y: 0, w: 10 },
    { y: 6, w: 16 },
    { y: 14, w: 22 },
    { y: 22, w: 26 },
  ];
  for (const tier of tiers) {
    const mid = top + tier.y;
    ink(ctx, cx - tier.w / 2 - 1, mid, tier.w + 2, 8, OUTLINE);
    ink(ctx, cx - tier.w / 2, mid + 1, tier.w, 6, theme.treeBands[1]);
    ink(ctx, cx - tier.w / 2 + 2, mid + 1, Math.max(2, tier.w / 2 - 2), 3, theme.treeBands[0]);
    ink(ctx, cx + 1, mid + 3, Math.max(2, tier.w / 2 - 2), 3, theme.treeBands[2]);
  }
  ink(ctx, cx - 2, top + 2, 3, 2, theme.treeHighlight);
  ink(ctx, cx - 2, top + 28, 4, 4, OUTLINE);
  ink(ctx, cx - 1, top + 28, 2, 3, theme.treeTrunk);
}

/** Wide, low canopy. A live oak, not a round candy tree and not an elm. */
function drawLiveOak(ctx, px, py) {
  const theme = activeTheme;
  const cx = px + 16;
  ink(ctx, cx - 15, py + 12, 30, 12, theme.treeBands[1]);
  ink(ctx, cx - 12, py + 8, 24, 10, theme.treeBands[0]);
  ink(ctx, cx - 6, py + 10, 10, 4, theme.treeHighlight);
  ink(ctx, cx - 14, py + 16, 8, 4, theme.treeBands[2]);
  ink(ctx, cx + 4, py + 16, 8, 4, theme.treeBands[2]);
  ink(ctx, cx - 2, py + 20, 4, 10, theme.treeTrunk);
  ink(ctx, cx - 1, py + 20, 1, 8, theme.treeTrunkLit);
}

function drawElm(ctx, px, py) {
  const theme = activeTheme;
  const cx = px + 16;
  // Wider and lower than Brick City's round tree. A street elm.
  ink(ctx, cx - 14, py + 10, 28, 14, theme.treeBands[1]);
  ink(ctx, cx - 10, py + 6, 20, 10, theme.treeBands[0]);
  ink(ctx, cx - 6, py + 8, 8, 4, theme.treeHighlight);
  ink(ctx, cx - 2, py + 20, 4, 10, theme.treeTrunk);
  ink(ctx, cx - 1, py + 20, 1, 8, theme.treeTrunkLit);
}

function drawWater(ctx, px, py, x, y, frame, ground) {
  const theme = activeTheme;
  const deep = theme.waterDeep || (frame ? "#2f86c8" : "#2676b4");
  const mid = theme.water || (frame ? "#2f86c8" : "#2676b4");
  ink(ctx, px, py, TILE, TILE, frame ? mid : deep);
  // Two crisp ripple bars. artPolish owns the coordinates so the overlay
  // glint on big towns uses the same snap, not a new random speckle.
  for (const glint of waterGlints(frame ? 1 : 0)) {
    ink(ctx, px + glint.x, py + glint.y, glint.w, glint.h, theme.waterLite || glint.color);
  }
  const shore = (dx, dy) => ground[y + dy]?.[x + dx] !== "w";
  if (shore(0, -1)) ink(ctx, px, py, TILE, 2, "#1a4e78");
  if (shore(0, 1)) ink(ctx, px, py + TILE - 2, TILE, 2, "#143e60");
  if (shore(-1, 0)) ink(ctx, px, py, 2, TILE, "#1a4e78");
  if (shore(1, 0)) ink(ctx, px + TILE - 2, py, 2, TILE, "#1a4e78");
  if (hash(x, y) % 3 === 0) {
    ink(ctx, px + 8, py + 10, 16, 2, OUTLINE);
    ink(ctx, px + 6, py + 12, 20, 6, OUTLINE);
    ink(ctx, px + 8, py + 18, 16, 2, OUTLINE);
    ink(ctx, px + 10, py + 12, 12, 6, "#3f9a45");
    ink(ctx, px + 8, py + 14, 16, 2, "#2f7a32");
    ink(ctx, px + 14, py + 13, 3, 2, "#8ed36a");
    ink(ctx, px + 18, py + 10, 2, 2, "#f2c14e");
  }
}

function drawTrack(ctx, px, py, x, y, ground) {
  const n = hash(x, y);
  const theme = activeTheme;
  const base = theme.trackSurface
    ? ((x + y) % 2 === 0 ? theme.trackSurface : (theme.trackSurfaceAlt || theme.trackSurface))
    : ((x + y) % 2 === 0 ? "#d0453c" : "#c43c34");
  ink(ctx, px, py, TILE, TILE, base);
  if (theme.trackLanes) drawLakeportLanes(ctx, px, py, theme);
  ink(ctx, px + (n % 20), py + 6, 6, 2, "#e86a62");
  ink(ctx, px + 4, py + 22, 8, 2, "#a32e28");
  const at = (dx, dy) => ground[y + dy]?.[x + dx];
  // White only on an edge that leaves the lane. Neighboring "k" tiles
  // share that edge, so a corner stays one curve instead of a loose square.
  const edge = (code) => code !== "k";
  if (edge(at(0, -1))) ink(ctx, px, py, TILE, 3, "#f7f7f7");
  if (edge(at(0, 1))) ink(ctx, px, py + TILE - 3, TILE, 3, "#f7f7f7");
  if (edge(at(-1, 0))) ink(ctx, px, py, 3, TILE, "#f7f7f7");
  if (edge(at(1, 0))) ink(ctx, px + TILE - 3, py, 3, TILE, "#f7f7f7");
  const boundaries = [edge(at(0, -1)), edge(at(0, 1)), edge(at(-1, 0)), edge(at(1, 0))].filter(Boolean).length;
  if (boundaries === 2 && edge(at(0, -1)) && edge(at(0, 1))) {
    ink(ctx, px + 4, py + 15, TILE - 8, 2, "#f7f7f7");
  } else if (boundaries === 2 && edge(at(-1, 0)) && edge(at(1, 0))) {
    ink(ctx, px + 15, py + 4, 2, TILE - 8, "#f7f7f7");
  }
}

function drawInfield(ctx, px, py, x, y) {
  const theme = activeTheme;
  ink(ctx, px, py, TILE, TILE, theme.infield);
  ink(ctx, px + 6, py + 10, 3, 2, theme.infieldLit);
  ink(ctx, px + 18, py + 20, 4, 2, theme.infieldShade);
  if (hash(x, y) % 5 === 0) drawFlower(ctx, px + 14, py + 14, x + y);
}

function drawRock(ctx, px, py, x, y, ground) {
  const theme = activeTheme;
  const rock = (dx, dy) => ground[y + dy]?.[x + dx] === "o";
  const buried = rock(0, -1) && rock(0, 1) && rock(-1, 0) && rock(1, 0);
  if (buried) ink(ctx, px, py, TILE, TILE, theme.rockFill[2] || "#6a737c");
  else drawGrass(ctx, px, py, x, y);
  const shift = (x + y) % 3;
  const tone = (x * 2 + y) % 3;
  const fill = theme.rockFill[tone] || theme.rockFill[0];
  ink(ctx, px + 2 + shift, py + 5, 26, 22, OUTLINE);
  ink(ctx, px + 3 + shift, py + 6, 24, 20, fill);
  ink(ctx, px + 5 + shift, py + 7, 10, 4, theme.rockLit);
  ink(ctx, px + 8 + shift, py + 16, 12, 3, theme.rockShade);
  ink(ctx, px + 6 + shift, py + 20, 16, 4, theme.rockShade);
}

function drawTile(ctx, code, x, y, ground, waterFrame) {
  const px = x * TILE;
  const py = y * TILE;
  switch (code) {
    case "r":
      drawRoad(ctx, px, py, x, y, ground);
      break;
    case "x":
      // Shared stamp uses "x" for park / trail pads. On Ridgeview those
      // read as dusty tan pebble paths, not leftover asphalt.
      if (activeTheme.id === "ridgeview" || activeTheme.trailPaint === "pebble") drawPebble(ctx, px, py, x, y);
      else drawRoad(ctx, px, py, x, y, ground);
      break;
    case "d":
      // dirtStyle's cobble / pebble boxes are Brick City tile coordinates.
      // Ridgeview's plaza (x 22–35, y 18–24) crosses the cobble corner, so
      // two columns beside the church painted as a stray gray cobble patch
      // while the rest of the plaza mixed pebble and pale steps. This
      // town's only "d" is that plaza. Paint it as the same dusty pebble
      // as the trails. Flatland still uses dirtStyle — its dirt rect sits
      // inside the cobble box and was left as-is.
      if (activeTheme.id === "ridgeview" || activeTheme.plazaPaint === "pebble") drawPebble(ctx, px, py, x, y);
      else drawDirt(ctx, px, py, x, y);
      break;
    case "h":
      drawDeepGrass(ctx, px, py, x, y);
      break;
    case "s":
      drawSidewalk(ctx, px, py, x, y, ground);
      break;
    case "t":
      drawTree(ctx, px, py, x, y);
      break;
    case "f":
      drawFlowerBed(ctx, px, py, x, y);
      break;
    case "w":
      drawWater(ctx, px, py, x, y, waterFrame, ground);
      break;
    case "k":
      drawTrack(ctx, px, py, x, y, ground);
      break;
    case "i":
      drawInfield(ctx, px, py, x, y);
      break;
    case "o":
      drawRock(ctx, px, py, x, y, ground);
      break;
    case "n":
      drawCobble(ctx, px, py, x, y);
      break;
    default:
      drawGrass(ctx, px, py, x, y);
  }
  paintGroundEdges(ctx, code, x, y, ground);
}

/**
 * Shore foam, trail feather, and sidewalk shade. The bands are painted
 * on this tile only. Asphalt ("r") gets an empty list on purpose.
 */
function paintGroundEdges(ctx, code, x, y, ground) {
  const bands = groundEdgeBands(code, {
    n: ground[y - 1]?.[x],
    s: ground[y + 1]?.[x],
    w: ground[y]?.[x - 1],
    e: ground[y]?.[x + 1],
  });
  const px = x * TILE;
  const py = y * TILE;
  for (const band of bands) {
    ink(ctx, px + band.x, py + band.y, band.w, band.h, band.color);
  }
}

function box(ctx, x, y, w, h, fill, light, dark) {
  ink(ctx, x, y, w, h, OUTLINE);
  if (w <= 2 || h <= 2) return;
  ink(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  if (w > 5 && h > 5) {
    ink(ctx, x + 2, y + 2, w - 5, 1, light);
    ink(ctx, x + 2, y + h - 2, w - 4, 1, dark);
    ink(ctx, x + w - 2, y + 2, 1, h - 4, dark);
  }
}

function shingles(ctx, x, y, w, h, base, dark, light) {
  box(ctx, x, y, w, h, base, light, dark);
  for (let row = 3; row < h - 2; row += 5) {
    ink(ctx, x + 1, y + row, w - 2, 1, dark);
    const offset = Math.floor(row / 5) % 2 === 0 ? 3 : 7;
    for (let col = offset; col < w - 2; col += 8) ink(ctx, x + col, y + row, 1, 4, dark);
  }
  // Roof drip edge: a dark lip plus a light ridge so the eave reads.
  ink(ctx, x + 1, y + h - 3, w - 2, 2, dark);
  ink(ctx, x + 2, y + 2, w - 4, 1, light);
}

function brickCourses(ctx, x, y, w, h) {
  box(ctx, x, y, w, h, "#c45a3c", "#e07a5c", "#8d3a28");
  for (let row = 3; row < h - 2; row += 6) {
    ink(ctx, x + 1, y + row, w - 2, 1, "#f0d2b4");
    const offset = Math.floor(row / 6) % 2 === 0 ? 2 : 8;
    for (let col = offset; col < w - 2; col += 12) ink(ctx, x + col, y + row, 1, 6, "#f0d2b4");
  }
}

function woodSiding(ctx, x, y, w, h) {
  box(ctx, x, y, w, h, "#e4c08a", "#f6e2bc", "#a87848");
  for (let row = 4; row < h - 2; row += 5) ink(ctx, x + 2, y + row, w - 4, 1, "#b8884e");
  ink(ctx, x + 2, y + h - 8, w - 4, 6, "#c45a3c");
  for (let col = 4; col < w - 4; col += 10) ink(ctx, x + col, y + h - 8, 1, 6, "#f0d2b4");
}

function windowPane(ctx, x, y, w, h) {
  // Wood frame around the glass so panes read as windows, not blue boxes.
  // lighting.js uses the same (x, y, w, h) for the night glow, so the
  // frame sits outside that rectangle and the glow stays on the glass.
  ink(ctx, x - 2, y - 2, w + 4, h + 4, "#3e2614");
  ink(ctx, x - 1, y - 1, w + 2, h + 2, "#c4956a");
  box(ctx, x, y, w, h, "#1c3c55", "#9fd8ea", "#163044");
  ink(ctx, x + 2, y + 2, w - 4, Math.floor(h * 0.45), "#d8f4ff");
  ink(ctx, x + 2, y + 2 + Math.floor(h * 0.45), w - 4, h - 4 - Math.floor(h * 0.45), "#6eb4d4");
  ink(ctx, x + Math.floor(w / 2) - 1, y + 2, 2, h - 4, "#f7fbfc");
  ink(ctx, x + 2, y + Math.floor(h / 2) - 1, w - 4, 2, "#f7fbfc");
  ink(ctx, x + 3, y + 3, 2, 2, "#ffffff");
  ink(ctx, x - 1, y + h, w + 2, 2, "#6b4428");
}

function doorPanel(ctx, x, y, w, h, color) {
  const tone = tones(color);
  box(ctx, x, y, w, h, tone.base, tone.light, tone.dark);
  ink(ctx, x + 3, y + 4, w - 6, 1, tone.dark);
  ink(ctx, x + 3, y + Math.floor(h * 0.55), w - 6, 1, tone.dark);
  ink(ctx, x + w - 7, y + Math.floor(h * 0.48), 3, 3, "#f2c14e");
}

/** Two shallow steps under a door. Drawn inside the building footprint. */
function doorSteps(ctx, x, y, w) {
  ink(ctx, x - 4, y, w + 8, 6, "#cfc6b8");
  ink(ctx, x - 4, y, w + 8, 1, "#f6f1e6");
  ink(ctx, x - 6, y + 6, w + 12, 5, "#b8b0a2");
  ink(ctx, x - 6, y + 10, w + 12, 1, "#8d877c");
}

function planterBox(ctx, x, y, salt = 0) {
  box(ctx, x, y, 18, 10, "#6b4428", "#c4956a", "#3e2614");
  ink(ctx, x + 2, y + 2, 14, 4, "#3d6b3a");
  drawFlower(ctx, x + 5, y + 1, salt);
  drawFlower(ctx, x + 11, y, salt + 2);
}

function mailbox(ctx, x, y) {
  // Small roadside box. Original pixels, no postal logo.
  box(ctx, x + 4, y + 10, 4, 12, "#6b4428", "#c4956a", "#3e2614");
  box(ctx, x, y, 16, 12, "#214e8f", "#4a7ec4", "#163044");
  ink(ctx, x + 2, y + 3, 8, 2, "#9fd8ea");
  ink(ctx, x + 12, y + 4, 3, 4, "#f2c14e");
}

function bench(ctx, x, y) {
  ink(ctx, x + 2, y + 10, 4, 8, "#6b4428");
  ink(ctx, x + 26, y + 10, 4, 8, "#6b4428");
  box(ctx, x, y + 4, 32, 8, "#c4956a", "#e8d0a4", "#6b4428");
  ink(ctx, x + 2, y + 2, 28, 3, "#a07848");
}

function bikeRack(ctx, x, y) {
  // Three steel loops. Not a brand mark.
  ink(ctx, x, y + 14, 36, 2, "#5c656e");
  for (let i = 0; i < 3; i += 1) {
    const bx = x + 2 + i * 12;
    ink(ctx, bx, y + 2, 2, 14, "#8a9098");
    ink(ctx, bx + 8, y + 2, 2, 14, "#8a9098");
    ink(ctx, bx, y, 10, 2, "#c5ccd2");
  }
}

function stripedAwning(ctx, x, y, w, h, a, b) {
  ink(ctx, x, y, w, h, OUTLINE);
  for (let i = 1; i < w - 1; i += 8) {
    const color = Math.floor(i / 8) % 2 === 0 ? a : b;
    ink(ctx, x + i, y + 1, Math.min(8, w - 1 - i), h - 5, color);
  }
  for (let i = 2; i < w - 4; i += 8) {
    ink(ctx, x + i, y + h - 5, 6, 2, a);
    ink(ctx, x + i, y + h - 3, 6, 3, OUTLINE);
  }
}

function crate(ctx, x, y, fruits) {
  box(ctx, x, y, 30, 20, "#c4956a", "#e8d0a4", "#6b4428");
  fruits.forEach((color, index) => {
    const fx = x + 4 + (index % 3) * 8;
    const fy = y + 4 + Math.floor(index / 3) * 7;
    ink(ctx, fx, fy, 6, 6, OUTLINE);
    ink(ctx, fx + 1, fy + 1, 4, 4, color);
    ink(ctx, fx + 2, fy + 2, 1, 1, "#fff4c2");
  });
}

function drawLantern(ctx, x, y) {
  ink(ctx, x, y - 8, 1, 8, OUTLINE);
  box(ctx, x - 4, y - 2, 9, 10, "#f2c14e", "#fff1c2", "#8a5a20");
  ink(ctx, x - 2, y + 1, 5, 4, "#fff6d0");
}

function drawHFence(ctx, x, y, length) {
  if (length < 8) return;
  ink(ctx, x, y + 4, length, 4, OUTLINE);
  ink(ctx, x, y + 5, length, 2, "#e2c090");
  ink(ctx, x, y + 10, length, 4, OUTLINE);
  ink(ctx, x, y + 11, length, 2, "#a07848");
  const posts = Math.max(1, Math.round(length / 16));
  for (let i = 0; i <= posts; i += 1) {
    const px = x + Math.round((i * (length - 4)) / posts);
    box(ctx, px, y, 5, 18, "#6b4428", "#c4956a", "#3e2614");
  }
}

function drawVFence(ctx, x, y, length) {
  if (length < 8) return;
  ink(ctx, x + 4, y, 4, length, OUTLINE);
  ink(ctx, x + 5, y, 2, length, "#e2c090");
  ink(ctx, x + 10, y, 4, length, OUTLINE);
  ink(ctx, x + 11, y, 2, length, "#a07848");
  const posts = Math.max(1, Math.round(length / 16));
  for (let i = 0; i <= posts; i += 1) {
    const py = y + Math.round((i * (length - 4)) / posts);
    box(ctx, x, py, 18, 5, "#6b4428", "#c4956a", "#3e2614");
  }
}

function paintFence(ctx, fence) {
  if (!fence) return;
  if (fence.kind === "h") drawHFence(ctx, fence.x, fence.y, fence.w);
  else drawVFence(ctx, fence.x, fence.y, fence.h);
}

function paintBoard(ctx, sign) {
  if (!sign) return;
  labeledSign(ctx, sign.x, sign.y, sign.text);
}

function scenePart(scene, id) {
  return scene.signs.find((item) => item.id === id) || scene.fences.find((item) => item.id === id);
}

function boardRect(id, text, x, y) {
  // Same size labeledSign paints: 2× mini font, plus the wooden frame.
  const scale = 2;
  return {
    id,
    kind: "board",
    text,
    x,
    y,
    w: text.length * 4 * scale + 12,
    h: 5 * scale + 12,
  };
}

function hFence(id, x, y, length) {
  // Posts are 18px tall. The rect is the whole rail, not just the boards,
  // so a sign that clips a post still counts as an overlap.
  return { id, kind: "h", x, y, w: length, h: 18 };
}

function vFence(id, x, y, length) {
  return { id, kind: "v", x, y, w: 18, h: length };
}

function buildingOrigin(id) {
  const building = BUILDINGS.find((item) => item.id === id);
  return { x: building.x * TILE, y: building.y * TILE };
}

/**
 * Every name board and every wooden fence, in pixels. Tests compare these
 * rectangles to each other and to the walk grid. Draw functions read the
 * same objects, so a moved sign cannot forget to move its hit box.
 *
 * The 5K board is inset on sidewalk tile (26, 11). The track's west rail
 * used to be painted on that same tile, after the sign, so the letters
 * disappeared and the gate looked shut. Corner posts now sit on the grass
 * tiles beside the oval, and the gate tiles in town.js stay empty.
 */
export function sceneryLayout() {
  const home = buildingOrigin("home");
  const gym = buildingOrigin("gym");
  const store = buildingOrigin("store");
  const grocery = buildingOrigin("grocery");
  const signs = [
    boardRect("home", "HOME", home.x + 70, home.y + 2),
    boardRect("grocery", "GROCERY", grocery.x + 78, grocery.y + 24),
    boardRect("gym", "GYM", gym.x + 78, gym.y + 8),
    boardRect("store", "RUN STORE", store.x + 48, store.y + 78),
    boardRect("clinic", "PT", buildingOrigin("clinic").x + 108, buildingOrigin("clinic").y + 4),
    // TANGENTLINE is 12 letters. It sits on the black wall to the right of
    // the roaster window, and it stops at the wall's right edge.
    boardRect("cafe", "TANGENTLINE", buildingOrigin("cafe").x + 122, buildingOrigin("cafe").y + 42),
    boardRect("mountain", "MOUNTAIN", 30 * TILE - 36, 6 * TILE - 30),
    // Road row above the park fence. The old y crossed into the rail's tile.
    boardRect("park", "PARK", 18 * TILE - 22, 21 * TILE + 4),
    // East-west road, one tile above the track's north rail.
    boardRect("track", "TRACK", 27 * TILE + 6, 9 * TILE + 6),
    boardRect("5k", "5K", 26 * TILE + 2, 11 * TILE + 6),
    // East expansion landmarks. Original boards, brand colors only.
    // Garden board on grass west of the beds (tiles 48–49, y=9). Keeps
    // clear of the north rail and the gate path at x=52.
    boardRect("garden", "GARDEN", 48 * TILE + 4, 9 * TILE + 4),
    boardRect("library", "NOOK", 54 * TILE + 8, 5 * TILE + 4),
    boardRect("kiln", "KILN", 57 * TILE + 8, 20 * TILE + 4),
    boardRect("club", "CLUB", 49 * TILE + 10, 25 * TILE + 4),
    {
      id: "depot",
      kind: "label",
      text: "DEPOT",
      x: 19 * TILE + 8,
      y: 16 * TILE + 2,
      w: 5 * 4,
      h: 5,
    },
    {
      id: "banner-5k",
      kind: "banner",
      text: "5K",
      x: 27 * TILE + 4,
      y: 12 * TILE + 2,
      w: 26,
      h: 28,
    },
    ...CITY_SIGNS.map((sign) => ({
      id: sign.id,
      kind: "city",
      text: "BC",
      x: sign.tx * TILE,
      y: sign.ty * TILE,
      w: TILE,
      h: TILE,
    })),
    {
      id: "activity",
      kind: "kiosk",
      text: "RUN",
      x: ACTIVITY_BOARD.kiosk.tx * TILE,
      y: ACTIVITY_BOARD.kiosk.ty * TILE,
      w: TILE,
      h: TILE,
    },
  ];
  const parkX0 = 15 * TILE + 8;
  const parkX1 = 31 * TILE - 8;
  const fences = [
    vFence("home-west", home.x + 4, home.y + 96, 40),
    vFence("home-east", home.x + 7 * TILE - 20, home.y + 96, 40),
    hFence("gym-fence", gym.x + 16, gym.y + 7 * TILE - 20, 70),
    hFence("store-fence", store.x + 16, store.y + 5 * TILE - 20, 7 * TILE - 40),
    hFence("park-north-west", parkX0, 22 * TILE + 18, 2 * TILE),
    hFence("park-north-east", 21 * TILE, 22 * TILE + 18, parkX1 - 21 * TILE),
    // Gap at the south rail where the trail leaves the pond loop (tile x=22).
    // One solid rail used to read as a fence across the path.
    hFence("park-south-west", parkX0, 28 * TILE + 4, 22 * TILE - 8 - parkX0),
    hFence("park-south-east", 23 * TILE + 8, 28 * TILE + 4, parkX1 - (23 * TILE + 8)),
    vFence("park-west", parkX0, 23 * TILE, 5 * TILE),
    vFence("park-east", 31 * TILE - 4, 23 * TILE, 5 * TILE),
    hFence("track-north", 27 * TILE + 2, 10 * TILE + 7, 7 * TILE - 8),
    hFence("track-south", 27 * TILE + 2, 19 * TILE + 6, 7 * TILE - 8),
    vFence("track-east", 34 * TILE + 8, 11 * TILE + 2, 8 * TILE - 4),
    vFence("track-west-north", 27 * TILE + 8, 11 * TILE + 2, TILE - 4),
    vFence("track-west-south", 27 * TILE + 8, 18 * TILE + 2, TILE - 4),
    // Community garden rail. Gap at tile x=52 is the gate onto the path.
    // Collision comes from LANDMARKS beds, not from these painted rails.
    hFence("garden-north", 50 * TILE, 9 * TILE + 22, 5 * TILE),
    hFence("garden-south-west", 50 * TILE, 13 * TILE - 6, TILE + 8),
    hFence("garden-south-east", 53 * TILE + 8, 13 * TILE - 6, 2 * TILE),
    vFence("garden-west", 49 * TILE + 14, 10 * TILE, 3 * TILE - 4),
    vFence("garden-east", 57 * TILE - 6, 10 * TILE, 3 * TILE - 4),
  ];
  return { signs, fences };
}

/** Tiles a rectangle paints on. A 1px spill still counts. */
export function tilesTouchedBy(rect) {
  const tiles = [];
  const x0 = Math.floor(rect.x / TILE);
  const y0 = Math.floor(rect.y / TILE);
  const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
  const y1 = Math.floor((rect.y + rect.h - 1) / TILE);
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) tiles.push({ tx, ty });
  }
  return tiles;
}

function labeledSign(ctx, x, y, text) {
  const scale = 2;
  const width = text.length * 4 * scale + 12;
  const height = 5 * scale + 12;
  box(ctx, x, y, width, height, "#f7f1e4", "#fff8ea", "#6b4428");
  ink(ctx, x + 2, y + 2, width - 4, 4, "#1d4ed8");
  paintOutlinedText(ctx, text, x + 6, y + 8, "#1c140f", scale);
}

function chimney(ctx, x, y) {
  brickCourses(ctx, x, y, 16, 28);
  ink(ctx, x - 1, y, 18, 4, "#4a4038");
  ink(ctx, x + 4, y + 8, 4, 2, "#2a241c");
}

/** Paint every window from a composition, always relative to the building origin. */
function paintCompWindows(ctx, ox, oy, windows) {
  for (const pane of windows || []) {
    windowPane(ctx, ox + pane.x, oy + pane.y, pane.w, pane.h);
  }
}

function paintCompDoor(ctx, ox, oy, door, color, withSteps = false) {
  if (!door) return;
  doorPanel(ctx, ox + door.x, oy + door.y, door.w, door.h, color);
  if (withSteps) doorSteps(ctx, ox + door.x, oy + door.y + door.h, door.w);
}

function drawStretchFigure(ctx, x, y) {
  // A runner folded forward, hands toward the feet. A clinic mark, not a
  // cross. The body is original pixels in the same outline style as the
  // townspeople.
  ink(ctx, x + 10, y, 8, 8, OUTLINE);
  ink(ctx, x + 11, y + 1, 6, 6, "#f3c7a4");
  ink(ctx, x + 12, y + 2, 2, 2, "#1c1c1c");
  ink(ctx, x + 6, y + 8, 16, 6, OUTLINE);
  ink(ctx, x + 7, y + 9, 14, 4, "#1f6f78");
  ink(ctx, x + 4, y + 12, 6, 10, OUTLINE);
  ink(ctx, x + 5, y + 13, 4, 8, "#1f6f78");
  ink(ctx, x + 16, y + 12, 6, 12, OUTLINE);
  ink(ctx, x + 17, y + 13, 4, 10, "#24366b");
  ink(ctx, x + 8, y + 18, 8, 4, OUTLINE);
  ink(ctx, x + 9, y + 19, 6, 2, "#f3c7a4");
}

function drawRoaster(ctx, x, y) {
  // Hopper, a steel drum full of beans, and a warm glow in the drum.
  // Original pixels. Not a bird and not a wordmark.
  ink(ctx, x + 10, y, 24, 6, "#8a9098");
  ink(ctx, x + 14, y + 5, 16, 6, "#2a2e33");
  ink(ctx, x + 4, y + 10, 36, 20, "#c5ccd2");
  ink(ctx, x + 6, y + 12, 32, 16, "#3a4048");
  ink(ctx, x + 8, y + 14, 28, 12, "#1a1c1f");
  ink(ctx, x + 12, y + 16, 16, 8, "#8a4b1a");
  ink(ctx, x + 16, y + 18, 8, 4, "#e07a32");
  ink(ctx, x + 18, y + 30, 6, 6, "#8a9098");
}

/**
 * Building drawers — every type reads compositionFor(id) from buildingKit.js.
 * Roof, wall, door, and windows share one relative composition so a theme
 * restyle cannot stack a second pane or misplace a door.
 */

/** Chalet shell from a composition (no extra center window). */
function drawChaletFromComp(ctx, ox, oy, comp) {
  const theme = activeTheme;
  const roof = comp.roof;
  const wall = comp.wall;
  ink(ctx, ox + wall.x - 4, oy + roof.y, wall.w + 8, comp.tilesH * TILE - roof.y, theme.chaletWallShade);
  shingles(ctx, ox + roof.x, oy + roof.y, roof.w, roof.h, theme.slateRoof, theme.slateRoofDark, theme.slateRoofLit);
  ink(ctx, ox + roof.x + roof.w / 2 - 8, oy + roof.y - 12, 16, 14, theme.slateRoofDark);
  ink(ctx, ox + roof.x + roof.w / 2 - 6, oy + roof.y - 10, 12, 10, theme.slateRoof);
  box(ctx, ox + wall.x, oy + wall.y, wall.w, wall.h, theme.chaletWall, theme.chaletWallLit, theme.chaletWallShade);
  ink(ctx, ox + wall.x + 8, oy + wall.y + 16, wall.w - 16, 4, theme.chaletWood);
  paintCompWindows(ctx, ox, oy, comp.windows);
  if (comp.windows?.[0]) {
    const pane = comp.windows[0];
    ink(ctx, ox + pane.x - 10, oy + pane.y, 8, pane.h, theme.chaletWood);
    ink(ctx, ox + pane.x + pane.w + 2, oy + pane.y, 8, pane.h, theme.chaletWood);
  }
  paintCompDoor(ctx, ox, oy, comp.door, theme.chaletWood, false);
}

/** South-facing Auburn grocery from the kit. */
function drawAuburnFromComp(ctx, ox, oy, comp) {
  const theme = activeTheme;
  const wall = comp.wall;
  ink(ctx, ox + 16, oy + 8, comp.tilesW * TILE - 32, comp.tilesH * TILE - 8, theme.auburnBrickShade);
  box(ctx, ox + 16, oy + 8, comp.tilesW * TILE - 32, 28, theme.auburnFalse, "#fff8ea", "#8a6840");
  ink(ctx, ox + 20, oy + 12, comp.tilesW * TILE - 40, 4, theme.accentTeal);
  box(ctx, ox + wall.x, oy + wall.y, wall.w, wall.h, theme.auburnBrick, theme.auburnBrickLit, theme.auburnBrickShade);
  for (let row = wall.y + 4; row < wall.y + wall.h - 4; row += 6) {
    ink(ctx, ox + wall.x + 2, oy + row, wall.w - 4, 1, "#f0d2b4");
  }
  if (comp.awning) {
    stripedAwning(ctx, ox + comp.awning.x, oy + comp.awning.y, comp.awning.w, comp.awning.h, theme.accentTeal, theme.accentWhite);
  }
  ink(ctx, ox + wall.x - 4, oy + wall.y + wall.h - 10, wall.w + 8, 10, theme.auburnBoardwalk);
  paintCompWindows(ctx, ox, oy, comp.windows);
  paintCompDoor(ctx, ox, oy, comp.door, theme.chaletWood, true);
}

function drawRidgeHome(ctx, ox, oy, scene) {
  const comp = compositionFor("home");
  const foot = comp.tilesH * TILE;
  paintFence(ctx, scenePart(scene, "home-west"));
  paintFence(ctx, scenePart(scene, "home-east"));
  drawChaletFromComp(ctx, ox, oy, comp);
  ink(ctx, ox + 88, oy + 144, 50, 16, "#d7d0c3");
  ink(ctx, ox + 84, oy + foot - 8, 58, 8, "#cfc6b8");
  drawLantern(ctx, ox + 112, oy + 108);
  mailbox(ctx, ox + 70, oy + 120);
  paintBoard(ctx, scenePart(scene, "home"));
}

function drawRidgeGrocery(ctx, ox, oy, scene) {
  drawAuburnFromComp(ctx, ox, oy, compositionFor("grocery"));
  crate(ctx, ox + 32, oy + 5 * TILE - 28, ["#e23d3d", "#f2c14e", "#3d9a4a"]);
  paintBoard(ctx, scenePart(scene, "grocery"));
}

function drawRidgeGym(ctx, ox, oy, scene) {
  const theme = activeTheme;
  const comp = compositionFor("gym");
  ink(ctx, ox + comp.wall.x - 4, oy + comp.roof.y, comp.wall.w + 8, comp.tilesH * TILE - comp.roof.y, theme.chaletWallShade);
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, theme.slateRoof, theme.slateRoofDark, theme.slateRoofLit);
  box(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h, theme.chaletWall, theme.chaletWallLit, theme.chaletWallShade);
  ink(ctx, ox + comp.wall.x + 8, oy + comp.wall.y + 18, comp.wall.w - 16, 4, theme.chaletWood);
  paintCompWindows(ctx, ox, oy, comp.windows);
  paintCompDoor(ctx, ox, oy, comp.door, theme.chaletWood, false);
  ink(ctx, ox + comp.tilesW * TILE - 10, oy + comp.door.y + 22, 8, 32, "#cfc6b8");
  bikeRack(ctx, ox + 48, oy + comp.tilesH * TILE - 28);
  paintFence(ctx, scenePart(scene, "gym-fence"));
  paintBoard(ctx, scenePart(scene, "gym"));
}

function drawRidgeStore(ctx, ox, oy, scene) {
  const theme = activeTheme;
  const comp = compositionFor("store");
  ink(ctx, ox + 16, oy, comp.tilesW * TILE - 32, comp.tilesH * TILE, theme.auburnBrickShade);
  paintCompDoor(ctx, ox, oy, comp.door, theme.chaletWood, true);
  stripedAwning(ctx, ox + comp.awning.x, oy + comp.awning.y, comp.awning.w, comp.awning.h, theme.accentTeal, theme.accentWhite);
  box(ctx, ox + 16, oy + comp.awning.y + comp.awning.h, comp.tilesW * TILE - 32, 22, theme.auburnFalse, "#fff8ea", "#8a6840");
  ink(ctx, ox + 20, oy + comp.awning.y + comp.awning.h + 4, comp.tilesW * TILE - 40, 4, theme.accentTeal);
  box(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h, theme.auburnBrick, theme.auburnBrickLit, theme.auburnBrickShade);
  paintCompWindows(ctx, ox, oy, comp.windows);
  ink(ctx, ox + 20, oy + comp.tilesH * TILE - 12, comp.tilesW * TILE - 40, 10, theme.auburnBoardwalk);
  drawSneaker(ctx, ox + 70, oy + 100);
  paintFence(ctx, scenePart(scene, "store-fence"));
  paintBoard(ctx, scenePart(scene, "store"));
}

function drawRidgeClinic(ctx, ox, oy, scene) {
  const theme = activeTheme;
  const comp = compositionFor("clinic");
  ink(ctx, ox + 16, oy, comp.tilesW * TILE - 24, comp.tilesH * TILE, theme.chaletWallShade);
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, theme.slateRoof, theme.slateRoofDark, theme.slateRoofLit);
  box(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h, theme.chaletWall, theme.chaletWallLit, theme.chaletWallShade);
  paintCompDoor(ctx, ox, oy, comp.door, theme.accentTeal, true);
  drawStretchFigure(ctx, ox + 36, oy + 78);
  paintCompWindows(ctx, ox, oy, comp.windows);
  paintBoard(ctx, scenePart(scene, "clinic"));
}

function drawRidgeCafe(ctx, ox, oy, scene) {
  const theme = activeTheme;
  const comp = compositionFor("cafe");
  ink(ctx, ox + 12, oy, comp.tilesW * TILE - 20, comp.tilesH * TILE, theme.chaletWallShade);
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, theme.slateRoof, theme.slateRoofDark, theme.slateRoofLit);
  box(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h, theme.chaletWall, theme.chaletWallLit, theme.chaletWallShade);
  ink(ctx, ox + comp.wall.x + 8, oy + comp.wall.y + 18, comp.wall.w - 16, 4, theme.chaletWood);
  paintCompDoor(ctx, ox, oy, comp.door, theme.accentWhite, true);
  paintCompWindows(ctx, ox, oy, comp.windows);
  drawRoaster(ctx, ox + 42, oy + 52);
  paintStringBulbs(ctx, ox, oy);
  bench(ctx, ox + 130, oy + 100);
  planterBox(ctx, ox + 48, oy + 102, 3);
  paintBoard(ctx, scenePart(scene, "cafe"));
}

/** Four warm bulbs. The same offsets feed the night shimmer. */
function paintStringBulbs(ctx, ox, oy) {
  ink(ctx, ox + 36, oy + 44, 68, 1, "#3a2418");
  for (let i = 0; i < 4; i += 1) {
    ink(ctx, ox + 40 + i * 16, oy + 46, 4, 4, i % 2 ? "#fff6d0" : "#f2c14e");
  }
}

function drawCafe(ctx, ox, oy, scene) {
  const comp = compositionFor("cafe");
  ink(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, 14, "#2a2e33");
  ink(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, 3, "#b7bcc2");
  ink(ctx, ox + comp.wall.x, oy + comp.wall.y - 10, comp.wall.w, 90, "#f7f7f7");
  ink(ctx, ox + comp.wall.x + 6, oy + comp.wall.y - 4, comp.wall.w - 12, 70, "#141414");
  ink(ctx, ox + comp.wall.x + 6, oy + 96, comp.wall.w - 12, 20, "#8d8680");
  paintCompDoor(ctx, ox, oy, comp.door, "#f4f4f4", true);
  ink(ctx, ox + comp.door.x + 6, oy + comp.door.y + 4, 14, 10, "#9fd8ea");
  paintCompWindows(ctx, ox, oy, comp.windows);
  drawRoaster(ctx, ox + 42, oy + 52);
  ink(ctx, ox + 34, oy + 52, 80, 2, "#d8f4ff");
  paintStringBulbs(ctx, ox, oy);
  bench(ctx, ox + 130, oy + 100);
  planterBox(ctx, ox + 48, oy + 102, 3);
  paintBoard(ctx, scenePart(scene, "cafe"));
}

function drawClinic(ctx, ox, oy, scene) {
  const comp = compositionFor("clinic");
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, "#2f6f78", "#1a454c", "#7eb8c4");
  box(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h, "#f4f1e8", "#fffaf2", "#8a8174");
  paintCompDoor(ctx, ox, oy, comp.door, "#1f6f78", true);
  ink(ctx, ox + comp.door.x + 4, oy + comp.door.y + 6, 20, 16, "#d8f4ff");
  drawStretchFigure(ctx, ox + 36, oy + 78);
  paintCompWindows(ctx, ox, oy, comp.windows);
  planterBox(ctx, ox + 40, oy + 108, 1);
  planterBox(ctx, ox + 140, oy + 108, 4);
  paintBoard(ctx, scenePart(scene, "clinic"));
}

function drawHome(ctx, ox, oy, scene) {
  const comp = compositionFor("home");
  const foot = comp.tilesH * TILE;
  paintFence(ctx, scenePart(scene, "home-west"));
  paintFence(ctx, scenePart(scene, "home-east"));
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, "#b33a32", "#7a241c", "#d45a48");
  chimney(ctx, ox + 156, oy + 8);
  woodSiding(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h);
  paintCompWindows(ctx, ox, oy, comp.windows);
  paintCompDoor(ctx, ox, oy, comp.door, "#2f6b3a", false);
  ink(ctx, ox + 88, oy + 144, 50, 16, "#d7d0c3");
  ink(ctx, ox + 88, oy + 144, 50, 1, "#f6f1e6");
  ink(ctx, ox + 84, oy + foot - 8, 58, 8, "#cfc6b8");
  ink(ctx, ox + 84, oy + foot - 2, 58, 2, "#8d877c");
  drawLantern(ctx, ox + 112, oy + 108);
  mailbox(ctx, ox + 70, oy + 120);
  planterBox(ctx, ox + 36, oy + 118, 1);
  planterBox(ctx, ox + 170, oy + 118, 4);
  paintBoard(ctx, scenePart(scene, "home"));
  drawFlower(ctx, ox + 40, oy + 108, 1);
  drawFlower(ctx, ox + 176, oy + 108, 4);
}

function drawGrocery(ctx, ox, oy, scene) {
  const comp = compositionFor("grocery");
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, "#8d3a32", "#5e221c", "#c45a48");
  brickCourses(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h);
  stripedAwning(ctx, ox + comp.awning.x, oy + comp.awning.y, comp.awning.w, comp.awning.h, "#2f7a45", "#f4f7f2");
  paintCompWindows(ctx, ox, oy, comp.windows);
  paintCompDoor(ctx, ox, oy, comp.door, "#214e8f", true);
  crate(ctx, ox + 32, oy + 5 * TILE - 28, ["#e23d3d", "#f2c14e", "#3d9a4a", "#e23d3d", "#f2c14e", "#7ec85a"]);
  crate(ctx, ox + 196, oy + 5 * TILE - 28, ["#3d9a4a", "#e23d3d", "#f2c14e", "#7ec85a", "#e23d3d", "#f2c14e"]);
  planterBox(ctx, ox + 48, oy + 72, 2);
  planterBox(ctx, ox + 178, oy + 72, 5);
  drawLantern(ctx, ox + 128, oy + 96);
  paintBoard(ctx, scenePart(scene, "grocery"));
}

function drawDumbbell(ctx, x, y) {
  ink(ctx, x, y + 2, 22, 12, OUTLINE);
  ink(ctx, x + 1, y + 3, 6, 10, "#d0d4da");
  ink(ctx, x + 15, y + 3, 6, 10, "#d0d4da");
  ink(ctx, x + 6, y + 6, 10, 4, "#f7f7f7");
  ink(ctx, x + 2, y + 4, 2, 2, "#ffffff");
}

function drawGym(ctx, ox, oy, scene) {
  const comp = compositionFor("gym");
  ink(ctx, ox + comp.wall.x - 4, oy + comp.roof.y, comp.wall.w + 8, comp.tilesH * TILE - comp.roof.y, "#8d3a28");
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, "#3c4654", "#232a33", "#6a7380");
  brickCourses(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h);
  paintCompWindows(ctx, ox, oy, comp.windows);
  paintCompDoor(ctx, ox, oy, comp.door, "#214e8f", false);
  ink(ctx, ox + comp.tilesW * TILE - 10, oy + comp.door.y + 22, 8, 32, "#cfc6b8");
  ink(ctx, ox + comp.tilesW * TILE - 10, oy + comp.door.y + 22, 8, 1, "#f6f1e6");
  ink(ctx, ox + comp.door.x + 4, oy + comp.door.y + 8, 12, 14, "#9fd8ea");
  box(ctx, ox + 70, oy + 18, 28, 18, "#f3e2c0", "#fff8ea", "#6b4428");
  drawDumbbell(ctx, ox + 73, oy + 21);
  drawLantern(ctx, ox + comp.tilesW * TILE - 36, oy + 88);
  bikeRack(ctx, ox + 48, oy + comp.tilesH * TILE - 28);
  planterBox(ctx, ox + 140, oy + comp.tilesH * TILE - 24, 2);
  paintFence(ctx, scenePart(scene, "gym-fence"));
  paintBoard(ctx, scenePart(scene, "gym"));
  drawFlower(ctx, ox + 24, oy + 180, 2);
}

function drawSneaker(ctx, x, y) {
  box(ctx, x, y, 26, 16, "#f3e2c0", "#fff8ea", "#6b4428");
  ink(ctx, x + 4, y + 7, 14, 5, "#f7f7f7");
  ink(ctx, x + 14, y + 5, 7, 5, "#2aa6a0");
  ink(ctx, x + 4, y + 11, 16, 2, OUTLINE);
  ink(ctx, x + 6, y + 8, 4, 1, "#e23b3b");
}

function drawStore(ctx, ox, oy, scene) {
  const comp = compositionFor("store");
  ink(ctx, ox + 20, oy, comp.tilesW * TILE - 40, comp.tilesH * TILE, "#8d3a28");
  paintCompDoor(ctx, ox, oy, comp.door, "#214e8f", true);
  stripedAwning(ctx, ox + comp.awning.x, oy + comp.awning.y, comp.awning.w, comp.awning.h, "#2a4f8f", "#f7f7f7");
  shingles(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, "#b33a32", "#7a241c", "#d45a48");
  brickCourses(ctx, ox + comp.wall.x, oy + comp.wall.y, comp.wall.w, comp.wall.h);
  paintCompWindows(ctx, ox, oy, comp.windows);
  drawSneaker(ctx, ox + 70, oy + 110);
  crate(ctx, ox + 28, oy + 52, ["#f7f7f7", "#2aa6a0", "#e23b3b"]);
  crate(ctx, ox + 164, oy + 52, ["#24366b", "#f7f7f7", "#2aa6a0"]);
  mailbox(ctx, ox + 48, oy + 56);
  planterBox(ctx, ox + 150, oy + 118, 3);
  drawLantern(ctx, ox + 112, oy + 48);
  paintFence(ctx, scenePart(scene, "store-fence"));
  paintBoard(ctx, scenePart(scene, "store"));
}

function drawFountain(ctx, frame) {
  const x = 17 * TILE;
  const y = 14 * TILE;
  box(ctx, x + 2, y + 2, 60, 60, "#d9d2c6", "#f7f3ec", "#7a746c");
  ink(ctx, x + 8, y + 8, 48, 48, frame ? "#3a92cc" : "#2d7eb8");
  ink(ctx, x + 12, y + 14 + (frame ? 2 : 0), 14, 2, "#d4f2fb");
  ink(ctx, x + 34, y + 30 - (frame ? 2 : 0), 12, 2, "#8fd0ea");
  box(ctx, x + 18, y + 18, 28, 28, "#cfc6b8", "#f7f3ec", "#6e6860");
  ink(ctx, x + 22, y + 22, 20, 20, frame ? "#7ec4e6" : "#5aadd4");
  box(ctx, x + 26, y + 10, 12, 18, "#b7aa9c", "#f4f0e8", "#6e6860");
  ink(ctx, x + 28, y + 16, 8, 6, "#eaf8ff");
  const spark = frame ? 3 : 0;
  ink(ctx, x + 14 + spark, y + 12, 2, 2, "#ffffff");
  ink(ctx, x + 44 - spark, y + 40, 2, 2, "#ffffff");
  ink(ctx, x + 30, y + 8 + spark, 2, 2, "#fff6d0");
}

/**
 * Trail gatehouse. tx/ty is the mat tile (Brick City default 30,6).
 * Opaque stone base first so grass never chops the posts into columns.
 */
function drawGate(ctx, open, scene, at = { tx: 30, ty: 6 }) {
  const x = at.tx * TILE;
  const y = (at.ty - 1) * TILE;
  ink(ctx, x - 8, y, TILE + 16, TILE, "#7a848e");
  box(ctx, x - 8, y, 14, TILE, "#9aa3ab", "#d5dee6", "#5c656e");
  box(ctx, x + 26, y, 14, TILE, "#9aa3ab", "#d5dee6", "#5c656e");
  box(ctx, x - 8, y, TILE + 16, 10, "#8a949e", "#d5dee6", "#5c656e");
  windowPane(ctx, x - 4, y + 14, 8, 10);
  windowPane(ctx, x + 30, y + 14, 8, 10);
  if (!open) {
    box(ctx, x + 4, y + 12, 24, 6, "#c4956a", "#e8d0a4", "#6b4428");
    box(ctx, x + 4, y + 20, 24, 6, "#c4956a", "#e8d0a4", "#6b4428");
    ink(ctx, x + 14, y + 10, 4, 20, "#6b4428");
  } else {
    box(ctx, x - 6, y + 12, 8, 18, "#c4956a", "#e8d0a4", "#6b4428");
    box(ctx, x + 30, y + 12, 8, 18, "#c4956a", "#e8d0a4", "#6b4428");
    drawPebble(ctx, x, y, at.tx, at.ty - 1);
  }
  paintBoard(ctx, scenePart(scene, "mountain"));
}

function drawParkAndTrackSigns(ctx, scene) {
  // After the fences. These three used to be painted first, and the
  // west track rail then covered the 5K letters.
  for (const id of ["park", "track", "5k"]) paintBoard(ctx, scenePart(scene, id));
  // East expansion name boards.
  for (const id of ["garden", "library", "kiln", "club"]) {
    const sign = scenePart(scene, id);
    if (sign) paintBoard(ctx, sign);
  }
}

/**
 * Crop / flower salt for a garden bed id. Different beds get different
 * plant colors so the rows read as mixed plantings, not one green slab.
 */
function gardenCropSalt(id) {
  if (id.endsWith("-a")) return 0;
  if (id.endsWith("-b")) return 2;
  if (id.endsWith("-c")) return 1;
  if (id.endsWith("-d")) return 3;
  if (id.endsWith("-e")) return 4;
  return 1;
}

function drawRaisedBed(ctx, x, y, w, h, salt) {
  // Wood frame, dark soil, then a few crop / flower pixels.
  box(ctx, x + 1, y + 2, w - 2, h - 4, "#6b4428", "#c4956a", "#3e2614");
  ink(ctx, x + 3, y + 4, w - 6, h - 8, "#3a2818");
  ink(ctx, x + 3, y + 4, w - 6, 2, "#5a4030");
  const crops = ["#3d9a4a", "#e23b3b", "#f2c14e", "#e56aa0", "#7ec85a"];
  const leaves = ["#245c22", "#3d6b3a", "#1b5c24"];
  for (let row = 0; row < Math.max(1, Math.floor((h - 10) / 8)); row += 1) {
    for (let col = 0; col < Math.max(1, Math.floor((w - 10) / 8)); col += 1) {
      const cx = x + 5 + col * 8 + ((row + salt) % 2);
      const cy = y + 6 + row * 8;
      ink(ctx, cx, cy + 2, 1, 3, leaves[(salt + col) % leaves.length]);
      ink(ctx, cx - 1, cy, 3, 2, crops[(salt + col + row) % crops.length]);
      ink(ctx, cx, cy - 1, 1, 1, "#fff4c2");
    }
  }
}

function drawGardenShed(ctx, x, y, w, h) {
  // Small tool shed: shingled roof, wood door, one tiny window.
  shingles(ctx, x + 2, y, w - 4, 14, "#8d3a32", "#5e221c", "#c45a48");
  box(ctx, x + 4, y + 12, w - 8, h - 14, "#c4956a", "#e8d0a4", "#6b4428");
  doorPanel(ctx, x + Math.floor(w / 2) - 8, y + 18, 16, h - 24, "#6b4428");
  windowPane(ctx, x + 8, y + 18, 10, 10);
  ink(ctx, x + 6, y + h - 4, w - 12, 3, "#8d877c");
}

function drawScarecrow(ctx, x, y) {
  // Stick figure with a straw hat. Original pixels, not a borrowed sprite.
  ink(ctx, x + 14, y + 20, 4, 12, "#6b4428");
  ink(ctx, x + 6, y + 22, 20, 3, "#c4956a");
  box(ctx, x + 10, y + 10, 12, 12, "#e23b3b", "#f06a5a", "#8d221c");
  ink(ctx, x + 12, y + 12, 3, 3, "#1c1c1c");
  ink(ctx, x + 17, y + 12, 3, 3, "#1c1c1c");
  box(ctx, x + 8, y + 4, 16, 8, "#f2c14e", "#fff1c2", "#8a5a20");
  ink(ctx, x + 6, y + 10, 20, 2, "#c4956a");
}

function drawWateringCan(ctx, x, y) {
  box(ctx, x + 6, y + 10, 16, 12, "#5c656e", "#a0a8b0", "#2a2e33");
  ink(ctx, x + 10, y + 6, 8, 6, "#8a9098");
  ink(ctx, x + 20, y + 12, 8, 3, "#8a9098");
  ink(ctx, x + 26, y + 10, 3, 6, "#5c656e");
  ink(ctx, x + 8, y + 12, 4, 2, "#d8f4ff");
}

function drawToolRack(ctx, x, y) {
  box(ctx, x + 4, y + 4, 24, 6, "#6b4428", "#c4956a", "#3e2614");
  ink(ctx, x + 8, y + 8, 2, 18, "#8a9098");
  ink(ctx, x + 14, y + 8, 2, 18, "#c4956a");
  ink(ctx, x + 20, y + 8, 2, 18, "#8a9098");
  ink(ctx, x + 6, y + 8, 6, 4, "#3d6b3a");
  ink(ctx, x + 18, y + 8, 6, 4, "#3d6b3a");
}

/** Dirt path through the garden gate. Visual only — tiles stay walkable. */
function drawGardenPath(ctx) {
  // drawPebble paints a full tile using (tx, ty) only for the stone salt.
  for (const [tx, ty] of [[52, 10], [52, 11], [52, 12], [51, 12]]) {
    drawPebble(ctx, tx * TILE, ty * TILE, tx, ty);
  }
}

/**
 * Solid east-expansion props. Footprints come from LANDMARKS in town.js
 * so collision and paint stay on the same tiles.
 */
function drawLandmarks(ctx) {
  drawGardenPath(ctx);
  for (const mark of LANDMARKS) {
    const x = mark.tx * TILE;
    const y = mark.ty * TILE;
    const w = mark.w * TILE;
    const h = mark.h * TILE;
    if (mark.id.startsWith("garden-bed")) {
      drawRaisedBed(ctx, x, y, w, h, gardenCropSalt(mark.id));
    } else if (mark.id === "garden-shed") {
      drawGardenShed(ctx, x, y, w, h);
    } else if (mark.id === "garden-scarecrow") {
      drawScarecrow(ctx, x, y);
    } else if (mark.id === "garden-can") {
      drawWateringCan(ctx, x, y);
    } else if (mark.id === "garden-tools") {
      drawToolRack(ctx, x, y);
    } else if (mark.id.startsWith("library")) {
      box(ctx, x + 2, y + 2, w - 4, h - 4, "#6b4428", "#c4956a", "#3e2614");
      ink(ctx, x + 8, y + 8, w - 16, 4, "#1d4ed8");
      ink(ctx, x + 8, y + 16, w - 16, 4, "#f7f1e4");
      ink(ctx, x + 8, y + 24, w - 16, 4, "#e23b3b");
      planterBox(ctx, x + 4, y + h - 12, 2);
    } else if (mark.id.startsWith("kiln")) {
      box(ctx, x + 4, y + 2, w - 8, h - 4, "#8d3a32", "#c45a48", "#5e221c");
      ink(ctx, x + w / 2 - 4, y - 6, 8, 10, "#5c656e");
      // Warm ember glow in the kiln mouth.
      ink(ctx, x + 12, y + h - 18, w - 24, 10, "#3a1c10");
      ink(ctx, x + 16, y + h - 14, w - 32, 4, "#e07a32");
    } else if (mark.id.startsWith("club-post")) {
      box(ctx, x + 10, y + 4, 12, h - 6, "#6b4428", "#c4956a", "#3e2614");
      ink(ctx, x + 8, y + 2, 16, 6, "#f2c14e");
    }
  }
}

function drawActivityBoard(ctx, scene) {
  // Drawn from the same rectangle as the solid post in town.js. The
  // board sits in the top of the tile so a runner standing on the mat
  // below does not cover the word. The three stripes are the menu:
  // easy, speed, and the 5K clock. Original pixels, no borrowed mark.
  const sign = scenePart(scene, "activity");
  if (!sign) return;
  const x = sign.x;
  const y = sign.y;
  box(ctx, x + 14, y + 20, 4, 12, "#6b4428", "#c4956a", "#3e2614");
  box(ctx, x + 3, y + 2, 26, 20, "#f3e2c0", "#fff8ea", "#6b4428");
  ink(ctx, x + 6, y + 1, 8, 3, "#8d6a3a");
  ink(ctx, x + 8, y + 0, 4, 2, "#c4a574");
  paintOutlinedText(ctx, "RUN", x + 8, y + 5, "#1c140f", 1);
  ink(ctx, x + 6, y + 12, 20, 2, "#3d9a4a");
  ink(ctx, x + 6, y + 15, 20, 2, "#e07a32");
  ink(ctx, x + 6, y + 18, 20, 2, "#1d4ed8");
}

function drawCityPost(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  const theme = activeTheme;
  const initials = theme.id === "ridgeview"
    ? "RV"
    : theme.id === "flatland"
      ? "FL"
      : theme.id === "lakeport"
        ? "LP"
        : "BC";
  const stripe = theme.id === "flatland"
    ? (theme.sunset || "#E25B2A")
    : theme.id === "ridgeview"
      ? theme.accentTeal
      : theme.id === "lakeport"
        ? (theme.navy || "#0A1E32")
        : "#1d4ed8";
  box(ctx, x + 13, y + 18, 6, 14, theme.chaletWood || "#6b4428", theme.chaletWoodLit || "#c4956a", "#3e2614");
  box(ctx, x + 1, y + 1, 30, 20, "#f7f1e4", "#fff8ea", "#6b4428");
  ink(ctx, x + 2, y + 2, 28, 4, stripe);
  paintOutlinedText(ctx, initials, x + 7, y + 8, "#1c140f", 2);
}

function drawDepot(ctx, scene) {
  const x = 19 * TILE;
  const y = 16 * TILE;
  box(ctx, x + 2, y + 4, 8, TILE - 4, "#6b4428", "#c4956a", "#3e2614");
  box(ctx, x + 54, y + 4, 8, TILE - 4, "#6b4428", "#c4956a", "#3e2614");
  shingles(ctx, x, y, 64, 16, "#8d3a32", "#5e221c", "#c45a48");
  box(ctx, x + 14, y + 14, 36, 18, "#f3e2c0", "#fff8ea", "#6b4428");
  windowPane(ctx, x + 18, y + 16, 12, 10);
  ink(ctx, x + 8, y + TILE - 4, 48, 4, "#d7d0c3");
  const label = scenePart(scene, "depot");
  paintOutlinedText(ctx, label.text, label.x, label.y, "#fff8ea", 1);
}

function drawLampPost(ctx, x, y) {
  box(ctx, x - 2, y - 28, 5, 28, "#3a4048", "#8b949e", "#23282e");
  box(ctx, x - 7, y - 34, 15, 8, "#2a241c", "#f2c14e", "#8a5a20");
  ink(ctx, x - 4, y - 32, 9, 4, "#fff1c2");
}

function drawBanner(ctx, scene) {
  const sign = scenePart(scene, "banner-5k");
  const x = sign.x;
  const y = sign.y;
  ink(ctx, x, y, 4, 28, "#f4f4f4");
  ink(ctx, x + 4, y, 22, 10, "#e23b3b");
  ink(ctx, x + 4, y + 10, 18, 8, "#f2c14e");
  paintOutlinedText(ctx, "5K", x + 6, y + 2, "#fff8ea", 1);
}

function drawTrailMarker(ctx) {
  ink(ctx, 16 * TILE + 8, 23 * TILE - 16, 4, 18, "#6b4428");
  box(ctx, 16 * TILE + 2, 23 * TILE - 22, 16, 10, "#f2c14e", "#fff1c2", "#8a5a20");
}

/**
 * A warm paver, one tile, original pixels. Sidewalk is pale gray
 * (#d7d0c3). This is brick red with a gold lip so it still reads when
 * the dusk wash darkens the whole map: the lip is light gold, and the
 * courses stay darker than that lip in every slot.
 */
function drawActivationPad(ctx, tx, ty) {
  const px = tx * TILE;
  const py = ty * TILE;
  ink(ctx, px, py, TILE, TILE, "#3e1c10");
  ink(ctx, px + 2, py + 2, TILE - 4, TILE - 4, "#f2c14e");
  ink(ctx, px + 4, py + 4, TILE - 8, TILE - 8, "#c4512c");
  ink(ctx, px + 4, py + 14, TILE - 8, 2, "#8d3a28");
  ink(ctx, px + 4, py + 24, TILE - 8, 2, "#8d3a28");
  ink(ctx, px + 14, py + 4, 2, 10, "#8d3a28");
  ink(ctx, px + 22, py + 16, 2, 8, "#8d3a28");
  ink(ctx, px + 6, py + 6, 10, 2, "#fff1c2");
  ink(ctx, px + 6, py + 8, 2, 4, "#f6d7a2");
}

/**
 * Paint every stand-here square. Returns the same list the grid uses,
 * so a test can compare the rects to the interaction tiles.
 */
export function paintActivationPads(ctx, world) {
  const tiles = activationTiles(world);
  for (const tile of tiles) drawActivationPad(ctx, tile.tx, tile.ty);
  return tiles;
}

function drawAreaFences(ctx, scene) {
  for (const fence of scene.fences) {
    if (
      fence.id.startsWith("park")
      || fence.id.startsWith("track")
      || fence.id.startsWith("garden")
    ) {
      paintFence(ctx, fence);
    }
  }
}

/**
 * Paint that sits on top of the ground for one town: lamps, banners,
 * string lights. Brick City and Ridgeview have none of this layer.
 * Keep it off asphalt. paintAsphaltTile already drew the gray slab,
 * and a second coat (crosswalk bars, a finish stripe) used to hide
 * from the road test because the ground letter was still "r".
 */
export function paintTownDressing(ctx, worldId, theme) {
  if (worldId === "lakeport") drawLakeportScenery(ctx, theme);
  if (worldId === "flatland") drawFlatlandScenery(ctx, theme);
}

/**
 * The whole town, painted once. Overworld turns this into a Pixi texture.
 * Water has two frames so the pond and the fountain can blink without
 * redrawing the buildings. Streetlamps are drawn here too; their glow is
 * a separate layer that only turns on at dusk.
 */
export function renderWorld(state, waterFrame = 0) {
  // Active map: Brick City, Ridgeview, Flatland, or a road between towns.
  const world = buildActiveWorld(state);
  activeTheme = themeFor(world.id);
  const isBrick = world.id === "brick-city" || !world.id;
  const isRidge = world.id === "ridgeview";
  const scene = isBrick ? sceneryLayout() : sceneryLayoutForWorld(world);
  const canvas = document.createElement("canvas");
  // This world's grid, not the 72×66 constant. Lakeport and Flatland are larger.
  const rows = world.ground.length;
  const cols = world.ground[0].length;
  canvas.width = cols * TILE;
  canvas.height = rows * TILE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      drawTile(ctx, world.ground[y][x], x, y, world.ground, waterFrame);
    }
  }
  // After the ground, before buildings and signs. The 5K letters paint
  // later, so they sit on the mat instead of hiding under it.
  paintActivationPads(ctx, world);
  const buildings = world.buildings || BUILDINGS;
  const ridgeBuildings = activeTheme.buildingStyle === "ridgeview";
  const lakeBuildings = activeTheme.buildingStyle === "lakeport";
  const flatBuildings = activeTheme.buildingStyle === "flatland";
  for (const building of buildings) {
    const px = building.x * TILE;
    const py = building.y * TILE;
    if (flatBuildings) {
      drawFlatlandBuilding(ctx, building, activeTheme);
    } else if (lakeBuildings) {
      drawLakeportBuilding(ctx, building, activeTheme);
    } else if (ridgeBuildings) {
      if (building.id === "home") drawRidgeHome(ctx, px, py, scene);
      if (building.id === "grocery") drawRidgeGrocery(ctx, px, py, scene);
      if (building.id === "gym") drawRidgeGym(ctx, px, py, scene);
      if (building.id === "store") drawRidgeStore(ctx, px, py, scene);
      if (building.id === "clinic") drawRidgeClinic(ctx, px, py, scene);
      if (building.id === "cafe") drawRidgeCafe(ctx, px, py, scene);
    } else {
      if (building.id === "home") drawHome(ctx, px, py, scene);
      if (building.id === "grocery") drawGrocery(ctx, px, py, scene);
      if (building.id === "gym") drawGym(ctx, px, py, scene);
      if (building.id === "store") drawStore(ctx, px, py, scene);
      if (building.id === "clinic") drawClinic(ctx, px, py, scene);
      if (building.id === "cafe") drawCafe(ctx, px, py, scene);
    }
    // Flatland doors come from flatlandOpenings, so that file paints its
    // own depth. Everyone else shares the kit door box.
    if (!flatBuildings) {
      const comp = compositionFor(building.id);
      if (comp) paintBuildingDepth(ctx, px, py, comp, lakeBuildings ? "stone" : "wood");
    }
  }
  const mountainPlace = (world.places || []).find((place) => place.id === "mountain");
  if (isBrick) {
    drawFountain(ctx, waterFrame);
    drawLandmarks(ctx);
    drawActivityBoard(ctx, scene);
    drawGate(ctx, world.mountainOpen, scene, mountainPlace || { tx: 30, ty: 6 });
    drawDepot(ctx, scene);
    for (const lamp of townLights().lamps) drawLampPost(ctx, lamp.x, lamp.y);
    drawAreaFences(ctx, scene);
    drawParkAndTrackSigns(ctx, scene);
  } else {
    drawLandmarksFrom(ctx, world.landmarks || []);
    // Lamps and banners. Road paint does not belong here. The layout
    // test calls this same function and rejects any color on an "r" tile
    // that is not the gray slab. See "Plain gray roads".
    paintTownDressing(ctx, world.id, activeTheme);
    drawDepotAt(ctx, world);
    if (world.activityBoard) drawActivityBoardAt(ctx, world.activityBoard);
    // No far-north peak scraps. Those were three stacked gray rectangles
    // painted into the pine border, the same kind of leftover as the
    // rock-pile slabs. The tree ring is the north edge.
    if (mountainPlace) drawGate(ctx, world.mountainOpen, scene, mountainPlace);
    // Same order as Brick City: rails first, then the trailhead board so
    // letters sit on top of any rail that brushes the entrance tile.
    if (isRidge) {
      drawAreaFences(ctx, scene);
      const parkSign = scenePart(scene, "park");
      if (parkSign) drawTrailheadSign(ctx, parkSign);
      // Same painter as the trailhead. Kind check so a future cream
      // "track" label is not drawn as a second wooden board.
      const trackBoard = scene.signs.find((item) => item.kind === "trailhead" && item.id === "track");
      if (trackBoard) drawTrailheadSign(ctx, trackBoard);
    }
  }
  // One welcome post per map.
  const signs = world.signs || CITY_SIGNS;
  for (const sign of signs) drawCityPost(ctx, sign.tx, sign.ty);
  if (isBrick && state?.milestones?.includes("banner")) drawBanner(ctx, scene);
  if (isBrick && state?.milestones?.includes("flowers")) {
    drawFlowerBed(ctx, 13 * TILE, 12 * TILE, 13, 12);
    drawFlowerBed(ctx, 22 * TILE, 17 * TILE, 22, 17);
    drawFlowerBed(ctx, 14 * TILE, 18 * TILE, 14, 18);
  }
  if (isBrick && state?.milestones?.includes("trail-marker")) drawTrailMarker(ctx);
  // Pennant cloth, after the walls, so a flag on a gantry is not hidden.
  // The breezy tip is not in this pass. Overworld draws that.
  for (const anchor of feltPennantAnchors(world, state)) {
    paintRects(ctx, feltPennantBody(anchor.x, anchor.y, anchor));
  }
  return canvas;
}

/** Short original words. Three letters fit the wide part of the triangle. */
function pennantWord(town, id) {
  const words = {
    "brick-city": { home: "BC", grocery: "MKT", gym: "GYM", store: "RUN", clinic: "PT", cafe: "CUP" },
    ridgeview: { home: "INN", grocery: "MKT", gym: "GYM", store: "RUN", clinic: "PT", cafe: "CUP" },
    lakeport: { home: "INN", grocery: "MRT", gym: "LP", store: "BAY", clinic: "PT", cafe: "INK" },
  };
  return words[town]?.[id] || KIT_PENNANT_OFFSET[id]?.text || "RUN";
}

function considerPennant(anchors, ground, anchor) {
  const full = { w: 24, h: 14, ...anchor };
  if (pennantHitsAsphalt(ground, full)) return;
  anchors.push(full);
}

/**
 * Where a felt pennant hangs. Every anchor is checked against asphalt
 * before it is kept. Building spots use the kit or Flatland openings so
 * the cloth does not cover a door or a window.
 */
export function feltPennantAnchors(world, state) {
  const town = world?.id || "brick-city";
  const palette = feltPalette(town);
  const ground = world?.ground || [];
  const anchors = [];
  const add = (anchor) => considerPennant(anchors, ground, { palette, ...anchor });

  for (const building of world?.buildings || []) {
    const ox = building.x * TILE;
    const oy = building.y * TILE;
    if (building.face === "flatland") {
      const open = flatlandOpenings(building);
      const local = { ...flatlandPennantLocal(building.w), text: building.id === "store" ? "OAK" : building.id === "cafe" ? "CUP" : "FL" };
      if (!pennantClearsOpenings(local, open.door, open.windows)) continue;
      add({ x: ox + local.x, y: oy + local.y, w: local.w, h: local.h, text: local.text });
      continue;
    }
    const spot = KIT_PENNANT_OFFSET[building.id];
    const comp = compositionFor(building.id);
    if (spot && comp && pennantClearsOpenings({ ...spot, w: 24, h: 14 }, comp.door, comp.windows)) {
      add({ x: ox + spot.x, y: oy + spot.y, text: pennantWord(town, building.id) });
    }
    // A second flag on the gym roof, clear of the kit windows (those start lower).
    if (building.id === "gym") {
      add({ x: ox + 40, y: oy + 36, text: town === "lakeport" ? "LP" : "GYM" });
    }
  }

  const marks = world?.landmarks || [];
  const mark = (id) => marks.find((item) => item.id === id);

  if (town === "brick-city") {
    add({ x: 17 * TILE + 6, y: 14 * TILE + 8, w: 20, h: 12, text: "BC" });
    if (state?.milestones?.includes("banner")) {
      add({ x: 27 * TILE + 4, y: 12 * TILE + 8, w: 20, h: 12, text: "5K" });
    }
  }

  if (town === "ridgeview") {
    const church = mark("church");
    if (church) add({ x: church.tx * TILE + 8, y: church.ty * TILE + 48, text: "RV" });
    const arch = mark("race-arch");
    if (arch) add({ x: arch.tx * TILE + 6, y: arch.ty * TILE + 16, w: 22, h: 12, text: "GO" });
    const post = mark("trail-post-b");
    if (post) add({ x: post.tx * TILE + 4, y: post.ty * TILE + 4, w: 20, h: 12, text: "TRL" });
  }

  if (town === "lakeport") {
    for (const flag of LAKEPORT_DRESSING.pennants) {
      add({
        x: flag.tx * TILE + 2,
        y: flag.ty * TILE + 6,
        w: 24,
        h: 12,
        text: String(flag.text || "").slice(0, 3),
      });
    }
    const gantry = mark("finish-gantry");
    if (gantry) {
      add({ x: gantry.tx * TILE + 4, y: gantry.ty * TILE + 8, w: 22, h: 12, text: "FIN" });
      add({ x: gantry.tx * TILE + gantry.w * TILE - 28, y: gantry.ty * TILE + 8, w: 22, h: 12, text: "LP" });
    }
    const stands = mark("track-stands");
    if (stands) add({ x: stands.tx * TILE + 10, y: stands.ty * TILE + 12, text: "BAY" });
    const hall = mark("state-hall");
    if (hall) add({ x: hall.tx * TILE + 8, y: hall.ty * TILE + 24, text: "LP" });
  }

  if (town === "flatland") {
    const capitol = mark("capitol");
    if (capitol) add({ x: capitol.tx * TILE + 18, y: capitol.ty * TILE + 44, text: "DOM" });
    const bridge = mark("bridge-west");
    if (bridge) add({ x: bridge.tx * TILE + 8, y: bridge.ty * TILE + 20, w: 20, h: 12, text: "BAT" });
    const chute = FLATLAND_DRESSING.chute;
    if (chute) add({ x: chute.tx * TILE + 6, y: chute.ty * TILE + 8, w: 18, h: 12, text: "GO" });
  }

  return anchors;
}

/** Cafe bulbs and Flatland's patio string. Skips any bulb that landed on asphalt. */
export function ambientStringLights(world) {
  const lights = [];
  const ground = world?.ground || [];
  const push = (x, y) => {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (ground[ty]?.[tx] === "r") return;
    lights.push({ x, y });
  };
  for (const building of world?.buildings || []) {
    if (building.id !== "cafe") continue;
    const ox = building.x * TILE;
    const oy = building.y * TILE;
    if (building.face === "flatland") {
      for (let i = 0; i < 5; i += 1) push(ox + 26 + i * 28, oy + TILE + 20);
    } else {
      for (let i = 0; i < 4; i += 1) push(ox + 42 + i * 16, oy + 48);
    }
  }
  if (world?.id === "flatland") {
    for (const bulb of FLATLAND_DRESSING.lights) {
      push(bulb.tx * TILE + 14, bulb.ty * TILE + 4);
    }
  }
  return lights;
}

/**
 * Generic scenery boards for non–Brick City maps. Ridgeview also gets the
 * trailhead park entrance (wooden TRAILS board + rustic rails) from
 * RIDGEVIEW_PARK_ENTRANCE, and the track booth's wooden TRACK board from
 * RIDGEVIEW_TRACK_ENTRANCE, so tests and paint share one list.
 */
export function sceneryLayoutForWorld(world) {
  const buildings = world.buildings || [];
  const origin = (id) => {
    const building = buildings.find((item) => item.id === id);
    if (!building) return { x: 0, y: 0 };
    return { x: building.x * TILE, y: building.y * TILE };
  };
  const home = origin("home");
  const gym = origin("gym");
  const store = origin("store");
  const grocery = origin("grocery");
  const clinic = origin("clinic");
  const cafe = origin("cafe");
  const depot = (world.places || []).find((p) => p.id === "depot");
  const initials = (world.info?.name || "??").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "??";
  const parkScene = world.id === "ridgeview" ? parkEntranceScene(RIDGEVIEW_PARK_ENTRANCE) : { signs: [], fences: [] };
  const trackBoard = world.id === "ridgeview" ? trailheadSign(RIDGEVIEW_TRACK_ENTRANCE.sign) : null;
  return {
    signs: [
      boardRect("home", "INN", home.x + 70, home.y + 2),
      boardRect("grocery", "GROCERY", grocery.x + 78, grocery.y + 24),
      boardRect("gym", "GYM", gym.x + 78, gym.y + 8),
      boardRect("store", "RUN STORE", store.x + 48, store.y + 78),
      boardRect("clinic", "PT", clinic.x + 108, clinic.y + 4),
      boardRect("cafe", "CAFE", cafe.x + 122, cafe.y + 42),
      {
        id: "depot",
        kind: "label",
        text: "DEPOT",
        x: (depot?.tx ?? 19) * TILE + 8,
        y: ((depot?.ty ?? 17) - 1) * TILE + 2,
        w: 5 * 4,
        h: 5,
      },
      ...parkScene.signs,
      ...(trackBoard ? [trackBoard] : []),
      ...(world.signs || []).map((sign) => ({
        id: sign.id,
        kind: "city",
        text: initials,
        x: sign.tx * TILE,
        y: sign.ty * TILE,
        w: TILE,
        h: TILE,
      })),
    ],
    fences: parkScene.fences,
  };
}

/**
 * Wooden name board shared by the trailhead and the track booth.
 * Wide enough for the mini font at 2× plus a wood frame. An accent
 * tints the plank stripe (lane red on TRACK). Leave it off for TRAILS
 * so that board keeps the alpine teal.
 */
function trailheadSign(sign) {
  if (!sign?.text) return null;
  const scale = 2;
  const text = sign.text;
  const w = text.length * 4 * scale + 16;
  const h = 5 * scale + 20;
  const board = {
    id: sign.id,
    kind: "trailhead",
    text,
    x: sign.tx * TILE + 2,
    y: sign.ty * TILE + 2,
    w,
    h,
  };
  if (sign.accent) board.accent = sign.accent;
  return board;
}

/**
 * Turn tile-based park entrance data into pixel boards and rails.
 * Fence posts are inset so gate tiles (dirt spine, gym door gap) stay
 * clear of rail paint. Split west segments share one tx so the gym
 * opening looks like a gate between two finished rails.
 */
function parkEntranceScene(entrance) {
  const board = trailheadSign(entrance?.sign);
  if (!board) return { signs: [], fences: [] };
  const signs = [board];
  const fences = (entrance.fences || []).map((fence) => {
    if (fence.kind === "h") {
      return hFence(
        fence.id,
        fence.tx * TILE + 8,
        fence.ty * TILE + 14,
        Math.max(8, fence.len * TILE - 16),
      );
    }
    return vFence(
      fence.id,
      fence.tx * TILE + 8,
      fence.ty * TILE + 2,
      Math.max(8, fence.len * TILE - 4),
    );
  });
  return { signs, fences };
}

/**
 * Alpine wooden trailhead board — two posts, a plank face, a small peak
 * cap, and a readable label. Original pixels; not the cream city board.
 */
function drawTrailheadSign(ctx, sign) {
  if (!sign) return;
  const theme = activeTheme;
  const x = sign.x;
  const y = sign.y;
  const w = sign.w;
  const h = Math.max(22, sign.h - 8);
  const wood = theme.chaletWood || "#3e2a18";
  const woodLit = theme.chaletWoodLit || "#6b4428";
  // Twin posts under the plank.
  box(ctx, x + 4, y + 10, 5, 26, wood, woodLit, "#1a1008");
  box(ctx, x + w - 9, y + 10, 5, 26, wood, woodLit, "#1a1008");
  // Weathered cedar plank (Auburn / Chamonix trailhead mood).
  box(ctx, x, y + 2, w, h, "#c4a06a", "#e8d0a4", "#8a6840");
  // TRAILS keeps teal. TRACK passes the lane red so the booth stripe
  // matches the oval instead of looking like a second trailhead.
  ink(ctx, x + 2, y + 4, w - 4, 3, sign.accent || theme.accentTeal || "#2f6f6a");
  // Tiny peak mark above the board — original chevron, not a brand mark.
  ink(ctx, x + w / 2 - 4, y - 4, 8, 4, theme.accentTeal || "#2f6f6a");
  ink(ctx, x + w / 2 - 2, y - 6, 4, 4, theme.accentWhite || "#f7f7f7");
  paintOutlinedText(ctx, sign.text, x + 8, y + 10, "#1c140f", 2);
}

function drawLandmarksFrom(ctx, landmarks) {
  for (const mark of landmarks) {
    const x = mark.tx * TILE;
    const y = mark.ty * TILE;
    const w = mark.w * TILE;
    const h = mark.h * TILE;
    if (activeTheme.buildingStyle === "flatland" && drawFlatlandLandmark(ctx, mark, activeTheme)) {
      continue;
    }
    if (activeTheme.buildingStyle === "lakeport" && drawLakeportLandmark(ctx, mark, activeTheme)) {
      continue;
    }
    if (mark.id.startsWith("garden-bed")) {
      drawRaisedBed(ctx, x, y, w, h, gardenCropSalt(mark.id));
    } else if (mark.id === "garden-shed") {
      drawGardenShed(ctx, x, y, w, h);
    } else if (mark.id === "garden-scarecrow") {
      drawScarecrow(ctx, x, y);
    } else if (mark.id === "garden-can") {
      drawWateringCan(ctx, x, y);
    } else if (mark.id === "garden-tools") {
      drawToolRack(ctx, x, y);
    } else if (mark.id.startsWith("kiln")) {
      // Kept for an old id. Flatland's rebuild dropped its kiln block.
      // Ridgeview's copy was already gone (a solid red rectangle, no door).
      box(ctx, x + 4, y + 2, w - 8, h - 4, "#8d3a32", "#c45a48", "#5e221c");
      ink(ctx, x + 12, y + h - 18, w - 24, 10, "#3a1c10");
      ink(ctx, x + 16, y + h - 14, w - 32, 4, "#e07a32");
    } else if (mark.id === "church") {
      drawChurch(ctx, x, y, w, h);
    } else if (mark.id === "race-arch") {
      drawRaceArch(ctx, x, y, w, h);
    } else if (mark.id.startsWith("trail-post")) {
      drawTrailPost(ctx, x, y);
    }
  }
}

/**
 * White church with a steeple and a small onion-dome cap. Landmark only —
 * not a shop, not a race menu. Original design; no real parish mark.
 */
function drawChurch(ctx, x, y, w, h) {
  const theme = activeTheme;
  const bodyH = Math.max(24, h - 36);
  // Opaque base across the whole landmark footprint so grass columns
  // cannot show through between steeple / wall / door pieces.
  ink(ctx, x, y, w, h, theme.churchWall || "#f7f7f7");
  shingles(ctx, x + 4, y + 28, w - 8, 18, theme.churchSlate || theme.slateRoof, theme.slateRoofDark, theme.slateRoofLit);
  box(ctx, x + 8, y + 42, w - 16, bodyH, theme.churchWall || "#f7f7f7", "#ffffff", "#c8c0b4");
  // Steeple
  ink(ctx, x + w / 2 - 8, y + 8, 16, 24, theme.churchSlate || theme.slateRoof);
  ink(ctx, x + w / 2 - 6, y + 10, 12, 20, theme.slateRoofLit || "#8a9098");
  // Onion-dome cap (seafoam accent, not a copied silhouette)
  ink(ctx, x + w / 2 - 10, y + 2, 20, 10, theme.churchDome || theme.accentTeal);
  ink(ctx, x + w / 2 - 6, y, 12, 6, theme.accentWhite);
  ink(ctx, x + w / 2 - 2, y - 4, 4, 6, theme.accentBlack);
  windowPane(ctx, x + w / 2 - 10, y + 52, 20, 28);
  doorPanel(ctx, x + w / 2 - 10, y + h - 28, 20, 24, theme.chaletWood || "#3e2a18");
  // Depth uses the same door box the panels just painted. A slit in the
  // steeple is ornament, not a second entrance.
  paintBuildingDepth(ctx, x, y, {
    tilesW: Math.max(1, Math.round(w / TILE)),
    tilesH: Math.max(1, Math.round(h / TILE)),
    facing: "south",
    roof: { x: 4, y: 28, w: Math.max(8, w - 8), h: 18 },
    wall: { x: 8, y: 42, w: Math.max(8, w - 16), h: Math.max(8, bodyH) },
    door: { x: Math.round(w / 2 - 10), y: h - 28, w: 20, h: 24 },
  }, "wood");
  ink(ctx, x + Math.round(w / 2) - 2, y + 16, 4, 8, theme.accentWhite || "#f7f7f7");
  ink(ctx, x + Math.round(w / 2) - 1, y + 18, 2, 4, theme.accentTeal || "#2f6f6a");
}

/** Race start/finish arch over the plaza. Original text only. */
function drawRaceArch(ctx, x, y, w, h) {
  const theme = activeTheme;
  ink(ctx, x + 4, y + 8, 6, h - 8, theme.chaletWood || "#3e2a18");
  ink(ctx, x + w - 10, y + 8, 6, h - 8, theme.chaletWood || "#3e2a18");
  box(ctx, x + 2, y, w - 4, 16, theme.accentTeal, theme.accentWhite, theme.accentBlack);
  paintOutlinedText(ctx, "RIDGE", x + Math.max(4, w / 2 - 18), y + 4, "#1c140f", 1);
  // A small chevron on the beam. The cloth pennant hangs under it.
  ink(ctx, x + 10, y + 6, 5, 2, theme.accentWhite || "#f7f7f7");
  ink(ctx, x + 16, y + 6, 5, 2, theme.accentTeal || "#2f6f6a");
}

function drawTrailPost(ctx, x, y) {
  const theme = activeTheme;
  ink(ctx, x + 14, y + 8, 4, 24, theme.chaletWood || "#3e2a18");
  box(ctx, x + 4, y + 4, 24, 12, "#f2c14e", "#fff1c2", "#8a5a20");
  paintOutlinedText(ctx, "TRAIL", x + 6, y + 6, "#1c140f", 1);
}

function drawDepotAt(ctx, world) {
  const depot = (world.places || []).find((p) => p.id === "depot");
  if (!depot) return;
  const theme = activeTheme;
  const x = depot.tx * TILE;
  const y = (depot.ty - 1) * TILE;
  if (theme.buildingStyle === "ridgeview") {
    box(ctx, x + 2, y + 4, 8, TILE - 4, theme.chaletWood, theme.chaletWoodLit, "#1a1008");
    box(ctx, x + 54, y + 4, 8, TILE - 4, theme.chaletWood, theme.chaletWoodLit, "#1a1008");
    shingles(ctx, x, y, 64, 16, theme.slateRoof, theme.slateRoofDark, theme.slateRoofLit);
    box(ctx, x + 14, y + 14, 36, 18, theme.chaletWall, theme.chaletWallLit, theme.chaletWallShade);
  } else if (theme.buildingStyle === "flatland") {
    box(ctx, x + 2, y + 4, 8, TILE - 4, theme.timberShade || "#3E2A1C", theme.timber || "#6B4A32", "#1a1008");
    box(ctx, x + 54, y + 4, 8, TILE - 4, theme.timberShade || "#3E2A1C", theme.timber || "#6B4A32", "#1a1008");
    shingles(ctx, x, y, 64, 16, theme.ink || "#121416", "#2A2E32", theme.sunset || "#E25B2A");
    box(ctx, x + 14, y + 14, 36, 18, theme.limestone || "#E7D7B8", theme.limestoneLit || "#F3E6D0", theme.limestoneShade || "#B7A48A");
  } else {
    box(ctx, x + 2, y + 4, 8, TILE - 4, "#6b4428", "#c4956a", "#3e2614");
    box(ctx, x + 54, y + 4, 8, TILE - 4, "#6b4428", "#c4956a", "#3e2614");
    shingles(ctx, x, y, 64, 16, "#8d3a32", "#5e221c", "#c45a48");
    box(ctx, x + 14, y + 14, 36, 18, "#f3e2c0", "#fff8ea", "#6b4428");
  }
  paintOutlinedText(ctx, "DEPOT", x + 8, y + 2, "#fff8ea", 1);
}

function drawActivityBoardAt(ctx, board) {
  const x = board.kiosk.tx * TILE;
  const y = board.kiosk.ty * TILE;
  const theme = activeTheme;
  const wood = theme.timber || "#6b4428";
  const face = theme.limestone || "#f3e2c0";
  box(ctx, x + 14, y + 20, 4, 12, theme.timberShade || "#6b4428", wood, "#3e2614");
  box(ctx, x + 3, y + 2, 26, 20, face, theme.limestoneLit || "#fff8ea", theme.ink || "#6b4428");
  if (theme.sunset) ink(ctx, x + 5, y + 4, 22, 2, theme.sunset);
  paintOutlinedText(ctx, "RUN", x + 8, y + 8, "#1c140f", 1);
}
