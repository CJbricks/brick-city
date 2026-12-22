/**
 * artPolish.js
 * Shared pixel-craft for the four towns: building depth, ground edges,
 * felt pennants, water glints, NPC silhouette extras, and the pixel
 * contact shadow under a runner's feet.
 *
 * Why a separate file: the drawers in art.js, lakeportArt.js, and
 * flatlandArt.js stay the painters. This file is the measuring tape.
 * Door rectangles still come from buildingKit.js or flatlandOpenings.
 * These helpers only add pixels around those boxes. They never move a
 * door, a mat, or a collision tile.
 *
 * Roads stay plain gray. groundEdgeBands and the pennant span check
 * both refuse the letter "r". A pennant may sit on a building footprint
 * or on sidewalk / park dressing. It may not lay a stripe on asphalt.
 *
 * Felt pennants are original pixels in the shape of a wool pennant
 * (hoist, stitched spine, border, chevron, ties). The colors are town
 * palettes, not a copied logo and not a real brand name. The hoist is
 * the "body" and is painted once on the map. The tip and the tassels
 * are the "fly". Overworld draws the fly every frame and shifts it by
 * one pixel on frame 1, which is the breeze. prefers-reduced-motion
 * keeps frame 0.
 *
 * See "Art style polish" in docs/NOTES.md.
 */

import { TILE } from "@/game/maps/shared";

export const ASPHALT_CODE = "r";

/** Crisp shadow and trim colors. Solid bands, not one-pixel noise. */
export const DEPTH_COLORS = {
  shadow: "#2a2218",
  frame: "#1c140f",
  cornice: "#fff6e4",
  stone: "#c8bfb2",
  wood: "#6b4428",
};

export const EDGE_COLORS = {
  bank: "#c4b48a",
  foam: "#e7f4f8",
  feather: "#5e7a40",
  trail: "#a89068",
  sidewalk: "#9a9286",
};

/**
 * Heritage felt colors, one set per town. Field, trim, and accent stay
 * far enough apart that a 14px pennant still reads after the camera scale.
 */
export const FELT_PALETTES = {
  "brick-city": {
    field: "#8d3a28",
    trim: "#f3e2c0",
    accent: "#245c32",
    stitch: "#fff6e4",
    tassel: "#f2c14e",
    ink: "#fff6e4",
  },
  ridgeview: {
    field: "#1e4a38",
    trim: "#f4e9d7",
    accent: "#c4a24a",
    stitch: "#fff8ea",
    tassel: "#e8d0a4",
    ink: "#fff8ea",
  },
  flatland: {
    field: "#121416",
    trim: "#e25b2a",
    accent: "#e7d7b8",
    stitch: "#f7f4ee",
    tassel: "#c98986",
    ink: "#f7f4ee",
  },
  lakeport: {
    field: "#0A2240",
    trim: "#F3EDE1",
    accent: "#922C48",
    stitch: "#CFC393",
    tassel: "#9A825C",
    ink: "#F3EDE1",
  },
};

export function feltPalette(townId) {
  return FELT_PALETTES[townId] || FELT_PALETTES["brick-city"];
}

export function hexColor(hex) {
  return Number.parseInt(String(hex).replace("#", ""), 16);
}

const GLYPHS = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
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
  Y: ["101", "101", "010", "010", "010"],
  "5": ["111", "100", "111", "001", "111"],
  " ": ["000", "000", "000", "000", "000"],
};

function pushRect(list, x, y, w, h, color, part) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw < 1 || rh < 1) return;
  list.push({ x: rx, y: ry, w: rw, h: rh, color, part });
}

/** How wide the cloth is on this row. Longest at the middle, short at the tips. */
export function pennantRowSpan(row, height, width) {
  const mid = Math.floor((height - 1) / 2);
  const dist = Math.abs(row - mid);
  const inset = mid === 0 ? 0 : Math.round((dist / mid) * (width * 0.45));
  return Math.max(8, width - inset);
}

/**
 * One felt pennant as solid rectangles.
 * Body: hoist, spine, field, border, chevron, letters. It does not move.
 * Fly: the pointed tip and the tassels. Frame 1 shifts those by 1px.
 */
export function feltPennantRects(x, y, options = {}) {
  const width = options.w || 24;
  const height = options.h || 14;
  const palette = options.palette || FELT_PALETTES["brick-city"];
  const sway = options.reduced || !options.frame ? 0 : 1;
  const rects = [];
  const left = x + 4;
  const fly = 3;

  // Ties stay on the hoist. Tassels are the loose ends, so they sway.
  pushRect(rects, x, y + 1, 1, 3, palette.stitch, "body");
  pushRect(rects, x, y + height - 4, 1, 3, palette.stitch, "body");
  pushRect(rects, x + sway, y + height, 2, 2, palette.tassel, "fly");
  pushRect(rects, x + sway, y - 2, 2, 2, palette.tassel, "fly");

  // Stitched spine. The light column is the stitch, the trim is the binding.
  pushRect(rects, x + 1, y, 3, height, palette.trim, "body");
  pushRect(rects, x + 2, y + 1, 1, height - 2, palette.stitch, "body");

  for (let row = 0; row < height; row += 1) {
    const span = pennantRowSpan(row, height, width);
    const cloth = Math.max(fly, span - fly);
    pushRect(rects, left, y + row, cloth, 1, palette.field, "body");
    pushRect(rects, left + cloth + sway, y + row, fly, 1, palette.field, "fly");
  }

  // Border trim along the long edges, stopping before the point so the
  // fly can move without leaving a frozen outline behind.
  pushRect(rects, left, y, Math.max(4, width - 10), 1, palette.trim, "body");
  pushRect(rects, left, y + height - 1, Math.max(4, width - 10), 1, palette.trim, "body");

  // Two-step chevron near the hoist. A stripe of cloth, not a road marking.
  pushRect(rects, left + 2, y + 3, 4, 1, palette.accent, "body");
  pushRect(rects, left + 4, y + 5, 4, 1, palette.accent, "body");
  pushRect(rects, left + 2, y + height - 5, 4, 1, palette.accent, "body");

  const word = String(options.text || "").toUpperCase().slice(0, 3);
  if (word) {
    let cursor = left + 2;
    for (const letter of word) {
      const glyph = GLYPHS[letter] || GLYPHS[" "];
      glyph.forEach((glyphRow, gy) => {
        [...glyphRow].forEach((bit, gx) => {
          if (bit === "1") pushRect(rects, cursor + gx, y + 4 + gy, 1, 1, palette.ink, "body");
        });
      });
      cursor += 4;
    }
  }

  return rects;
}

export function feltPennantBody(x, y, options) {
  return feltPennantRects(x, y, { ...options, frame: 0, reduced: true }).filter((rect) => rect.part === "body");
}

export function feltPennantFly(x, y, options) {
  return feltPennantRects(x, y, options).filter((rect) => rect.part === "fly");
}

export function paintRects(ctx, rects) {
  for (const rect of rects) {
    ctx.fillStyle = rect.color;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }
}

/** Tiles a pixel rectangle touches. A 1px spill still counts. */
export function tilesForPixelRect(rect, tile = TILE) {
  const tiles = [];
  const x0 = Math.floor(rect.x / tile);
  const y0 = Math.floor(rect.y / tile);
  const x1 = Math.floor((rect.x + rect.w - 1) / tile);
  const y1 = Math.floor((rect.y + rect.h - 1) / tile);
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) tiles.push({ tx, ty });
  }
  return tiles;
}

/**
 * True when the pennant, including the breezy tip, paints an asphalt tile.
 * Callers skip that anchor. The ground letter stays "r" either way.
 */
export function pennantHitsAsphalt(ground, anchor) {
  const rects = feltPennantRects(anchor.x, anchor.y, { ...anchor, frame: 1, reduced: false });
  for (const rect of rects) {
    for (const tile of tilesForPixelRect(rect)) {
      if (ground?.[tile.ty]?.[tile.tx] === ASPHALT_CODE) return true;
    }
  }
  return false;
}

/** Wall spots that miss the shared kit doors and windows. */
export const KIT_PENNANT_OFFSET = {
  home: { x: 160, y: 92, text: "BC" },
  grocery: { x: 90, y: 58, text: "MKT" },
  gym: { x: 140, y: 84, text: "GYM" },
  store: { x: 80, y: 100, text: "RUN" },
  clinic: { x: 36, y: 80, text: "PT" },
  cafe: { x: 150, y: 58, text: "CUP" },
};

/** Upper-right of a Flatland shell, clear of a north or south door. */
export function flatlandPennantLocal(tilesW) {
  return { x: tilesW * TILE - 40, y: 16, w: 22, h: 12, text: "FL" };
}

function overlaps(a, b) {
  if (!a || !b) return false;
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function pennantClearsOpenings(local, door, windows) {
  const rect = { x: local.x, y: local.y, w: local.w || 24, h: local.h || 14 };
  if (overlaps(rect, door)) return false;
  return !(windows || []).some((pane) => overlaps(rect, pane));
}

function clipRect(rect, maxW, maxH) {
  const x0 = Math.max(0, rect.x);
  const y0 = Math.max(0, rect.y);
  const x1 = Math.min(maxW, rect.x + rect.w);
  const y1 = Math.min(maxH, rect.y + rect.h);
  if (x1 - x0 < 1 || y1 - y0 < 1) return null;
  return { ...rect, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function rangesOverlap(a0, a1, b0, b1) {
  return a0 < b1 && a1 > b0;
}

/** Split a band so the door opening is not striped by the base shadow. */
function subtractInterval(rect, door, axis) {
  if (!door) return [rect];
  if (axis === "x") {
    if (!rangesOverlap(rect.x, rect.x + rect.w, door.x, door.x + door.w)) return [rect];
    if (!rangesOverlap(rect.y, rect.y + rect.h, door.y, door.y + door.h)) return [rect];
    const parts = [];
    if (door.x > rect.x) parts.push({ ...rect, w: door.x - rect.x });
    const right = door.x + door.w;
    if (right < rect.x + rect.w) parts.push({ ...rect, x: right, w: rect.x + rect.w - right });
    return parts;
  }
  if (!rangesOverlap(rect.y, rect.y + rect.h, door.y, door.y + door.h)) return [rect];
  if (!rangesOverlap(rect.x, rect.x + rect.w, door.x, door.x + door.w)) return [rect];
  const parts = [];
  if (door.y > rect.y) parts.push({ ...rect, h: door.y - rect.y });
  const below = door.y + door.h;
  if (below < rect.y + rect.h) parts.push({ ...rect, y: below, h: rect.y + rect.h - below });
  return parts;
}

export function eaveShadowRect(roof) {
  if (!roof || roof.w < 4) return null;
  return { x: roof.x + 2, y: roof.y + roof.h, w: Math.max(2, roof.w - 4), h: 3, color: DEPTH_COLORS.shadow };
}

export function awningShadowRect(awning) {
  if (!awning || awning.w < 4) return null;
  return { x: awning.x + 2, y: awning.y + awning.h, w: Math.max(2, awning.w - 4), h: 2, color: DEPTH_COLORS.shadow };
}

export function corniceRects(roof) {
  if (!roof || roof.w < 4) return [];
  return [
    { x: roof.x + 2, y: roof.y + 1, w: Math.max(2, roof.w - 4), h: 2, color: DEPTH_COLORS.cornice },
    { x: roof.x + 1, y: roof.y + roof.h - 2, w: Math.max(2, roof.w - 2), h: 1, color: DEPTH_COLORS.cornice },
  ];
}

/**
 * South and east contact shadows, inside the footprint, with a gap where
 * the door meets that edge. The building reads as sitting on the ground
 * without a bar across the threshold.
 */
export function baseEdgeRects(comp) {
  if (!comp?.tilesW || !comp?.tilesH) return [];
  const footW = comp.tilesW * TILE;
  const footH = comp.tilesH * TILE;
  const south = { x: 2, y: footH - 3, w: footW - 4, h: 3, color: DEPTH_COLORS.shadow, edge: "south" };
  const east = { x: footW - 3, y: 2, w: 3, h: footH - 4, color: DEPTH_COLORS.shadow, edge: "east" };
  return [
    ...subtractInterval(south, comp.door, "x"),
    ...subtractInterval(east, comp.door, "y"),
  ];
}

/**
 * Dark jambs just outside the door, clipped so they stay on the building.
 * The threshold uses the door's own street-edge pixels, so it is flush
 * and does not step onto the road.
 */
export function doorDepth(door, facing = "south", material = "wood") {
  if (!door) return null;
  const t = 2;
  const step = 3;
  const frame = [
    { x: door.x - t, y: door.y, w: t, h: door.h, color: DEPTH_COLORS.frame },
    { x: door.x + door.w, y: door.y, w: t, h: door.h, color: DEPTH_COLORS.frame },
  ];
  let threshold;
  if (facing === "north") {
    frame.push({ x: door.x - t, y: door.y + door.h, w: door.w + t * 2, h: t, color: DEPTH_COLORS.frame });
    threshold = { x: door.x, y: door.y, w: door.w, h: step };
  } else if (facing === "east") {
    frame.push({ x: door.x - t, y: door.y - t, w: t, h: door.h + t, color: DEPTH_COLORS.frame });
    threshold = { x: door.x + door.w - step, y: door.y, w: step, h: door.h };
  } else if (facing === "west") {
    frame.push({ x: door.x + door.w, y: door.y - t, w: t, h: door.h + t, color: DEPTH_COLORS.frame });
    threshold = { x: door.x, y: door.y, w: step, h: door.h };
  } else {
    frame.push({ x: door.x - t, y: door.y - t, w: door.w + t * 2, h: t, color: DEPTH_COLORS.frame });
    threshold = { x: door.x, y: door.y + door.h - step, w: door.w, h: step };
  }
  threshold.color = material === "stone" ? DEPTH_COLORS.stone : DEPTH_COLORS.wood;
  return { frame, threshold };
}

export function depthPaintList(comp, material = "wood") {
  if (!comp?.tilesW || !comp?.tilesH) return [];
  const maxW = comp.tilesW * TILE;
  const maxH = comp.tilesH * TILE;
  const raw = [];
  const eave = eaveShadowRect(comp.roof);
  if (eave) raw.push(eave);
  raw.push(...corniceRects(comp.roof));
  const awning = awningShadowRect(comp.awning);
  if (awning) raw.push(awning);
  raw.push(...baseEdgeRects(comp));
  const depth = doorDepth(comp.door, comp.facing || "south", material);
  if (depth) {
    raw.push(...depth.frame);
    raw.push(depth.threshold);
  }
  const painted = [];
  for (const rect of raw) {
    const clipped = clipRect(rect, maxW, maxH);
    if (clipped) painted.push(clipped);
  }
  return painted;
}

export function paintBuildingDepth(ctx, ox, oy, comp, material = "wood") {
  paintRects(ctx, depthPaintList(comp, material).map((rect) => ({
    ...rect,
    x: ox + rect.x,
    y: oy + rect.y,
  })));
}

/**
 * Bands on THIS tile only. Asphalt, track, and the old "x" road stamp
 * return nothing, so a helper cannot decorate a street.
 * Foam and banks sit on water. Feather sits on grass beside dirt, and
 * on dirt beside grass. Sidewalk shade sits on the walk where it meets
 * lawn, not where it meets a road.
 */
export function groundEdgeBands(code, neighbors = {}) {
  if (code === "r" || code === "x" || code === "k") return [];
  const bands = [];
  const edge = {
    n: { x: 0, y: 0, w: TILE, h: 3 },
    s: { x: 0, y: TILE - 3, w: TILE, h: 3 },
    w: { x: 0, y: 0, w: 3, h: TILE },
    e: { x: TILE - 3, y: 0, w: 3, h: TILE },
  };
  const foam = {
    n: { x: 2, y: 3, w: TILE - 4, h: 2 },
    s: { x: 2, y: TILE - 5, w: TILE - 4, h: 2 },
    w: { x: 3, y: 2, w: 2, h: TILE - 4 },
    e: { x: TILE - 5, y: 2, w: 2, h: TILE - 4 },
  };
  const grass = code === "g" || code === "f" || code === "h" || code === "t";
  const thin = {
    n: { x: 0, y: 0, w: TILE, h: 2 },
    s: { x: 0, y: TILE - 2, w: TILE, h: 2 },
    w: { x: 0, y: 0, w: 2, h: TILE },
    e: { x: TILE - 2, y: 0, w: 2, h: TILE },
  };
  for (const dir of ["n", "s", "w", "e"]) {
    const next = neighbors[dir];
    if (!next) continue;
    if (code === "w" && next !== "w") {
      bands.push({ kind: "bank", ...edge[dir], color: EDGE_COLORS.bank });
      bands.push({ kind: "foam", ...foam[dir], color: EDGE_COLORS.foam });
    }
    if (grass && next === "d") {
      bands.push({ kind: "feather", ...thin[dir], color: EDGE_COLORS.feather });
    }
    if (code === "d" && (next === "g" || next === "f" || next === "h" || next === "t")) {
      bands.push({ kind: "trail", ...edge[dir], color: EDGE_COLORS.trail });
    }
    if (code === "s" && next !== "r" && next !== "x" && next !== "s" && next !== "d" && next !== "k") {
      bands.push({ kind: "sidewalk", ...edge[dir], color: EDGE_COLORS.sidewalk });
    }
  }
  return bands;
}

/** Two-frame sun glints. Every coordinate is an integer inside the tile. */
export function waterGlints(frame = 0) {
  const shift = frame ? 3 : 0;
  return [
    { x: 4 + shift, y: 8, w: 8, h: 2, color: "#d4f2fb" },
    { x: 14 - shift, y: 18, w: 8, h: 2, color: "#8fd0ea" },
    { x: 8, y: 25, w: 6, h: 1, color: "#f4fbff" },
  ];
}

export const AMBIENT_MS = 680;

export function ambientFrame(elapsedMs, reducedMotion) {
  if (reducedMotion) return 0;
  const ms = Number.isFinite(elapsedMs) ? elapsedMs : 0;
  return Math.floor(ms / AMBIENT_MS) % 2;
}

export function swayOffset(frame, reducedMotion) {
  if (reducedMotion) return 0;
  return frame ? 1 : 0;
}

export const NPC_HATS = ["cap", "beanie", "headband", "visor"];
export const NPC_GEAR = ["none", "pack", "bib", "jacket"];

/**
 * Pixel contact shadow under a runner's feet. Whole numbers only, so
 * the blob stays crisp after the camera scale. Two stacked bands: a
 * wider soft edge and a darker core. The overworld draws these on the
 * ground; they are not part of the 32×40 sprite, so a walk bob does
 * not lift the shadow off the tile.
 */
export function contactShadowRects(x, y) {
  const cx = Math.round(Number(x) || 0);
  const cy = Math.round(Number(y) || 0);
  return [
    { x: cx - 7, y: cy - 2, w: 14, h: 3, color: "#1c140f", alpha: 0.5 },
    { x: cx - 4, y: cy - 1, w: 8, h: 2, color: "#10180a", alpha: 0.68 },
  ];
}

export function hashId(id) {
  let n = 2166136261;
  const text = String(id || "");
  for (let i = 0; i < text.length; i += 1) {
    n ^= text.charCodeAt(i);
    n = Math.imul(n, 16777619);
  }
  return n >>> 0;
}

/** Stable hat and gear for one townsperson. The same id always matches. */
export function npcStyleFor(id) {
  const n = hashId(id);
  return {
    hat: NPC_HATS[n % NPC_HATS.length],
    gear: NPC_GEAR[(n >>> 4) % NPC_GEAR.length],
  };
}

function paintCells(rows, x, y, w, h, fill, outline) {
  const height = rows.length;
  const width = rows[0]?.length || 0;
  for (let yy = 0; yy < h; yy += 1) {
    for (let xx = 0; xx < w; xx += 1) {
      const px = x + xx;
      const py = y + yy;
      if (py < 0 || py >= height || px < 0 || px >= width) continue;
      const edge = xx === 0 || yy === 0 || xx === w - 1 || yy === h - 1;
      rows[py][px] = edge ? outline : fill;
    }
  }
}

function stampNpc(rows, x, y, body) {
  if (y < 0 || y >= rows.length || !body) return;
  for (let i = 0; i < body.length; i += 1) {
    const xx = x + i;
    if (xx < 0 || xx >= rows[y].length) continue;
    if (body[i] !== ".") rows[y][xx] = body[i];
  }
}

function capBox(copy) {
  let top = -1;
  let bot = -1;
  let left = copy[0]?.length || 32;
  let right = -1;
  for (let y = 0; y < copy.length; y += 1) {
    for (let x = 0; x < copy[y].length; x += 1) {
      const ch = copy[y][x];
      if (ch !== "C" && ch !== "P" && ch !== "B" && ch !== "c" && ch !== "p") continue;
      if (top < 0) top = y;
      bot = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  if (top < 0) return null;
  return { top, bot, left, right };
}

function clearCap(copy, box) {
  for (let y = box.top; y <= box.bot; y += 1) {
    for (let x = Math.max(0, box.left - 1); x <= Math.min(copy[y].length - 1, box.right + 1); x += 1) {
      const ch = copy[y][x];
      if (ch === "C" || ch === "P" || ch === "B" || ch === "c" || ch === "p" || ch === "o") {
        copy[y][x] = ".";
      }
    }
  }
}

function stampHatOnHead(copy, skin, lines) {
  // Sit the cuff on the forehead. Stamping from the old cap top left a
  // bald gap, because a beanie is shorter than a brimmed cap.
  const width = lines[0]?.length || 0;
  const x = Math.floor(((copy[0]?.length || 32) - width) / 2);
  const y0 = Math.max(0, skin - lines.length);
  lines.forEach((line, index) => stampNpc(copy, x, y0 + index, line));
}

/**
 * Extra hat and gear on a finished runner frame.
 * Hats are restamped as their own shapes (beanie, band, visor) so they
 * sit inside a dark outline instead of recoloring the cap and keeping
 * the brim. Letters stay in the shared palette. Cap with no gear is
 * the player look: the rows come back unchanged.
 */
export function applyNpcStyle(rows, style, pose = "down") {
  const copy = rows.map((line) => line.split(""));
  if (!style || (style.hat === "cap" && (style.gear === "none" || !style.gear))) {
    return copy.map((line) => line.join(""));
  }
  const height = copy.length;
  const width = copy[0]?.length || 0;
  let skin = copy.findIndex((line) => line.includes("s"));
  if (skin < 1) skin = Math.min(12, height - 1);

  const box = capBox(copy);
  if (box && style.hat === "beanie") {
    clearCap(copy, box);
    if (pose === "side") {
      stampHatOnHead(copy, skin, [
        "..ohHHho..",
        ".oHHHHHHo.",
        ".oHHHHHHo.",
        ".oNNNNNNo.",
        "..oooooo..",
      ]);
    } else {
      stampHatOnHead(copy, skin, [
        "..ohHHHHho..",
        ".oHHHHHHHHo.",
        ".oHHHHHHHHo.",
        ".oNNNNNNNNo.",
        "..oooooooo..",
      ]);
    }
  } else if (box && style.hat === "headband") {
    clearCap(copy, box);
    if (pose === "side") {
      stampHatOnHead(copy, skin, [
        "..ohHHho..",
        ".oHHHHHHo.",
        ".oHHHHHHo.",
        ".oRRRRRRo.",
        "..oooooo..",
      ]);
    } else {
      stampHatOnHead(copy, skin, [
        "..ohHHHHho..",
        ".oHHHHHHHHo.",
        ".ohHHHHHHho.",
        ".oRRRRRRRRo.",
        "..oooooooo..",
      ]);
    }
  } else if (box && style.hat === "visor") {
    // Open crown: hair shows above a short brim. The panel letter is
    // gone so the visor does not read as a full cap.
    for (let y = box.top; y <= box.bot; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const ch = copy[y][x];
        if (ch === "P" || ch === "p" || ch === "C" || ch === "c") copy[y][x] = y <= box.top + 1 ? "H" : "C";
      }
    }
  }

  if (style.gear === "jacket") {
    for (let y = 0; y < height; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        if ((copy[y][x] === "T" || copy[y][x] === "u" || copy[y][x] === "t")
          && (copy[y][x - 1] === "o" || copy[y][x + 1] === "o")) {
          copy[y][x] = "N";
        }
      }
    }
    // Zipper down the chest, still inside the shirt.
    const zip = copy.findIndex((line) => line.includes("R") || line.includes("T"));
    if (zip >= 0 && pose !== "side") {
      const mid = Math.floor(width / 2);
      for (let y = zip; y < Math.min(height, zip + 4); y += 1) {
        if (copy[y][mid] === "T" || copy[y][mid] === "R" || copy[y][mid] === "t") copy[y][mid] = "N";
      }
    }
  }

  if (style.gear === "bib" && pose !== "up") {
    let y = copy.findIndex((line) => line.includes("R"));
    if (y < 0) y = Math.min(height - 7, skin + 4);
    const mid = Math.floor(width / 2);
    const half = pose === "side" ? 2 : 3;
    for (let yy = 0; yy < 5; yy += 1) {
      for (let xx = -half; xx <= half; xx += 1) {
        const py = y + yy;
        const px = mid + xx;
        if (py < 0 || py >= height || px < 0 || px >= width) continue;
        const ch = copy[py][px];
        if (ch !== "T" && ch !== "R" && ch !== "t" && ch !== "u" && ch !== "N" && ch !== "A") continue;
        const edge = yy === 0 || yy === 4 || xx === -half || xx === half;
        copy[py][px] = edge ? "o" : yy === 2 ? "R" : "P";
      }
    }
  }

  if (style.gear === "pack") {
    const alreadyPacked = copy.some((line) => line.includes("A"));
    let y = copy.findIndex((line) => line.join("").includes("TTT") || line.join("").includes("AAA"));
    if (y < 0) y = Math.min(height - 8, skin + 2);
    if (!(alreadyPacked && (pose === "up" || pose === "side"))) {
      if (pose === "up") {
        const x = Math.floor(width / 2) - 4;
        stampNpc(copy, x, y, ".oooooo.");
        stampNpc(copy, x, y + 1, "oAaaaaAo");
        stampNpc(copy, x, y + 2, "oAAAAAAo");
        stampNpc(copy, x, y + 3, "oAAAAAjo");
        stampNpc(copy, x, y + 4, ".oooooo.");
      } else if (pose === "side") {
        stampNpc(copy, 9, y, ".oooo.");
        stampNpc(copy, 9, y + 1, "oaaAAo");
        stampNpc(copy, 9, y + 2, "oAAAAo");
        stampNpc(copy, 9, y + 3, "oAAjjo");
        stampNpc(copy, 9, y + 4, ".oooo.");
      } else {
        // Front view: thicker straps so a pack reads even without the bag.
        const mid = Math.floor(width / 2);
        for (let yy = 0; yy < 3; yy += 1) {
          const py = y + yy;
          if (py < 0 || py >= height) continue;
          if ("TtTuR".includes(copy[py][mid - 4])) copy[py][mid - 4] = "A";
          if ("TtTuR".includes(copy[py][mid + 3])) copy[py][mid + 3] = "A";
        }
      }
    }
  }

  return copy.map((line) => line.join(""));
}
