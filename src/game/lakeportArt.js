/**
 * lakeportArt.js
 * Original pixels for Lakeport. art.js calls these so the town file stays
 * a street plan. Colors come from the Lakeport theme (Tracksmith navy,
 * cream, burgundy, brass, forest) and from Oxford Pennant's felt pennants
 * (navy field, cardinal, felt gold). No logos, no copied storefront.
 *
 * The Brass Stoop is the running shop: brownstone, a stoop at the north
 * door, dark painted wood, gold letters, a warm lamp in the bay window.
 * The oval's extra paint (lanes, brick wall, stands) sits around the
 * shared TRACK_ROWS stamp. That oval is the game's lane. The real place
 * it is based on is named in docs/NOTES.md.
 *
 * Felt pennants are not drawn here. art.js places them from one list
 * (walls, the finish gantry, the stands) and Overworld sways the tip.
 * This file still paints the stone shell, the dome ribs, and the gantry
 * bar those flags hang from.
 */

import { TILE } from "@/game/maps/shared";
import { compositionFor } from "@/game/buildingKit";
import { LAKEPORT_DRESSING } from "@/game/maps/layouts/lakeportLayout";

const MINI = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  I: ["111", "010", "010", "010", "111"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  Y: ["101", "101", "010", "010", "010"],
  " ": ["000", "000", "000", "000", "000"],
};

function ink(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function paintText(ctx, text, x, y, color, scale = 1) {
  const letters = String(text).toUpperCase();
  for (let i = 0; i < letters.length; i += 1) {
    const rows = MINI[letters[i]] || MINI[" "];
    rows.forEach((row, ry) => {
      [...row].forEach((bit, rx) => {
        if (bit === "1") ink(ctx, x + (i * 4 + rx) * scale, y + ry * scale, scale, scale, color);
      });
    });
  }
}

function courses(ctx, x, y, w, h, base, lit, shade, mortar) {
  ink(ctx, x, y, w, h, shade);
  ink(ctx, x + 1, y + 1, w - 2, h - 2, base);
  for (let row = 3; row < h - 2; row += 5) {
    ink(ctx, x + 1, y + row, w - 2, 1, mortar);
    const offset = Math.floor(row / 5) % 2 === 0 ? 2 : 7;
    for (let col = offset; col < w - 2; col += 10) ink(ctx, x + col, y + row, 1, 4, shade);
  }
  ink(ctx, x + 2, y + 2, Math.max(2, w / 3), 1, lit);
}

function bay(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.cream);
  ink(ctx, x + 2, y + 2, w - 4, h - 4, "#1A2744");
  ink(ctx, x + 4, y + 4, w - 8, h - 10, "#F4E9D7");
  ink(ctx, x + w / 2 - 1, y + 4, 2, h - 10, theme.navy);
  ink(ctx, x + 6, y + h - 8, 3, 3, theme.brass);
}

function stoopSteps(ctx, x, y, w, theme) {
  ink(ctx, x - 4, y, w + 8, 4, theme.mortar);
  ink(ctx, x - 2, y + 4, w + 4, 3, "#D9CBB6");
  ink(ctx, x, y + 7, w, 3, theme.cream);
}

function facade(ctx, ox, oy, comp, theme) {
  const wall = comp.wall || { x: 20, y: 40, w: 80, h: 40 };
  courses(
    ctx,
    ox + wall.x,
    oy + wall.y,
    wall.w,
    wall.h,
    theme.brownstone,
    theme.brownstoneLit,
    theme.brownstoneShade,
    theme.mortar,
  );
  if (comp.roof) {
    ink(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, comp.roof.h, theme.navy);
    ink(ctx, ox + comp.roof.x, oy + comp.roof.y, comp.roof.w, 3, theme.brass);
    // Cornice lip under the brass line. The felt flag is a separate pass.
    ink(ctx, ox + comp.roof.x + 2, oy + comp.roof.y + comp.roof.h - 2, comp.roof.w - 4, 1, theme.feltCream || theme.cream);
  }
}

/**
 * One of the six kit buildings, in Lakeport paint. Door boxes stay the
 * composition's, so the mat on the map still lines up.
 */
export function drawLakeportBuilding(ctx, building, theme) {
  const comp = compositionFor(building.id);
  if (!comp) return;
  const ox = building.x * TILE;
  const oy = building.y * TILE;
  if (building.id === "store") {
    drawBrassStoop(ctx, ox, oy, comp, theme);
    return;
  }
  facade(ctx, ox, oy, comp, theme);
  (comp.windows || []).forEach((pane, index) => {
    bay(ctx, ox + pane.x - 2, oy + pane.y - 2, pane.w + 4, pane.h + 6, theme);
    if (index === 0 && building.id === "home") {
      // A second bay so the inn reads as a row house, not a shed.
      bay(ctx, ox + pane.x + 40, oy + pane.y + 8, 18, 22, theme);
    }
  });
  if (comp.door) {
    ink(ctx, ox + comp.door.x, oy + comp.door.y, comp.door.w, comp.door.h, theme.navy);
    ink(ctx, ox + comp.door.x + 4, oy + comp.door.y + 4, comp.door.w - 8, 8, theme.brass);
    stoopSteps(ctx, ox + comp.door.x, oy + comp.door.y + comp.door.h - 2, comp.door.w, theme);
  }
  if (building.id === "cafe") {
    ink(ctx, ox + 24, oy + 70, 70, 28, "#2A1C14");
    ink(ctx, ox + 30, oy + 76, 24, 16, "#F4E9D7");
    // Same bulb spacing as Brick City's cafe, so the night shimmer matches.
    ink(ctx, ox + 36, oy + 44, 68, 1, theme.navy);
    for (let i = 0; i < 4; i += 1) {
      ink(ctx, ox + 40 + i * 16, oy + 46, 4, 4, i % 2 ? theme.feltCream || theme.cream : theme.brass);
    }
  }
}

function drawBrassStoop(ctx, ox, oy, comp, theme) {
  // Full brownstone shell, then the dark shopfront on the street face.
  courses(ctx, ox + 8, oy + 20, comp.tilesW * TILE - 16, comp.tilesH * TILE - 28, theme.brownstone, theme.brownstoneLit, theme.brownstoneShade, theme.mortar);
  ink(ctx, ox + 12, oy + 8, comp.tilesW * TILE - 24, 22, theme.shopWood);
  ink(ctx, ox + 16, oy + 12, comp.tilesW * TILE - 32, 3, theme.brass);
  paintText(ctx, "BRASS STOOP", ox + 36, oy + 18, theme.brass, 1);
  (comp.windows || []).forEach((pane) => {
    bay(ctx, ox + pane.x - 4, oy + pane.y - 2, pane.w + 10, pane.h + 12, theme);
  });
  if (comp.door) {
    // Stoop in front of the north door. The mat on the sidewalk is the step you stand on.
    stoopSteps(ctx, ox + comp.door.x - 6, oy + comp.door.y, comp.door.w + 12, theme);
    ink(ctx, ox + comp.door.x, oy + comp.door.y + 8, comp.door.w, comp.door.h - 8, theme.shopWood);
    ink(ctx, ox + comp.door.x + 4, oy + comp.door.y + 14, 6, 8, theme.brass);
    ink(ctx, ox + comp.door.x + comp.door.w - 8, oy + comp.door.y + 16, 3, 3, "#F4E9D7");
  }
}

function drawRow(ctx, x, y, w, h, theme) {
  courses(ctx, x + 2, y + 6, w - 4, h - 8, theme.brownstone, theme.brownstoneLit, theme.brownstoneShade, theme.mortar);
  ink(ctx, x + 4, y, w - 8, 8, theme.navy);
  ink(ctx, x + 6, y + 2, w - 12, 2, theme.brass);
  const panes = Math.max(1, Math.floor((w - 16) / 18));
  for (let i = 0; i < panes; i += 1) bay(ctx, x + 8 + i * 18, y + 16, 14, 18, theme);
  stoopSteps(ctx, x + w / 2 - 10, y + h - 10, 20, theme);
}

function drawDome(ctx, x, y, w, h, theme) {
  courses(ctx, x + 8, y + 28, w - 16, h - 30, theme.brownstone, theme.brownstoneLit, theme.brownstoneShade, theme.mortar);
  ink(ctx, x + 14, y + h - 16, 8, 14, theme.navy);
  ink(ctx, x + w - 22, y + h - 16, 8, 14, theme.navy);
  ink(ctx, x + w / 2 - 16, y + 10, 32, 22, theme.cream);
  ink(ctx, x + w / 2 - 12, y + 4, 24, 12, theme.brass);
  ink(ctx, x + w / 2 - 6, y, 12, 8, theme.feltGold || theme.brass);
  ink(ctx, x + w / 2 - 2, y - 4, 4, 6, theme.cream);
  // Ribs on the drum so the dome is not one flat oval.
  ink(ctx, x + w / 2 - 18, y + 14, 2, 14, theme.brownstoneLit);
  ink(ctx, x + w / 2 - 1, y + 12, 2, 16, theme.brass);
  ink(ctx, x + w / 2 + 16, y + 14, 2, 14, theme.brownstoneLit);
  ink(ctx, x + 10, y + h - 8, w - 20, 3, theme.brownstoneShade);
}

function drawHall(ctx, x, y, w, h, theme) {
  courses(ctx, x + 4, y + 16, w - 8, h - 18, theme.brownstone, theme.brownstoneLit, theme.brownstoneShade, theme.mortar);
  ink(ctx, x + w / 2 - 8, y, 16, 28, theme.brass);
  ink(ctx, x + w / 2 - 4, y - 6, 8, 10, theme.feltGold || theme.brass);
  ink(ctx, x + 10, y + 28, 14, 18, "#1A2744");
  ink(ctx, x + w - 24, y + 28, 14, 18, "#1A2744");
  ink(ctx, x + 12, y + 30, 10, 8, "#F4E9D7");
  ink(ctx, x + 8, y + h - 6, w - 16, 2, theme.brass);
}

function drawLibrary(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.cream);
  ink(ctx, x + 2, y + 2, w - 4, 8, theme.navy);
  const arches = 3;
  const span = Math.floor((w - 16) / arches);
  for (let i = 0; i < arches; i += 1) {
    const ax = x + 8 + i * span;
    ink(ctx, ax, y + 16, span - 4, 22, theme.navy);
    ink(ctx, ax + 2, y + 18, span - 8, 10, "#F4E9D7");
    ink(ctx, ax + 2, y + 28, span - 8, 8, "#1A2744");
  }
  ink(ctx, x + w / 2 - 8, y + h - 16, 16, 14, theme.shopWood);
}

function drawGantry(ctx, x, y, w, h, theme) {
  ink(ctx, x + 2, y, 4, h + 18, theme.navy);
  ink(ctx, x + w - 6, y, 4, h + 18, theme.navy);
  ink(ctx, x, y, w, 8, theme.cardinal);
  ink(ctx, x, y + 8, w, 3, theme.feltGold || theme.brass);
  // Stitch ticks on the bar. The felt flags hang from art.js, not from the road.
  ink(ctx, x + 8, y + 2, 1, 4, theme.cream);
  ink(ctx, x + w - 10, y + 2, 1, 4, theme.cream);
  paintText(ctx, "MILE", x + 6, y + 1, theme.cream, 1);
}

function drawBleachers(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.brownstoneShade);
  for (let row = 2; row < h - 2; row += 4) {
    ink(ctx, x + 2, y + row, w - 4, 3, row % 8 === 2 ? theme.cardinal : theme.navy);
  }
  ink(ctx, x + 4, y + 2, w - 8, 2, theme.feltGold || theme.brass);
}

function drawBoathouse(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.navy);
  ink(ctx, x + 2, y + 2, w - 4, 4, theme.cream);
  ink(ctx, x + 6, y + 8, w / 2, h - 12, "#16324A");
  ink(ctx, x + w / 2 + 4, y + 8, 10, h - 12, theme.shopWood);
  paintText(ctx, "OAR", x + 4, y + 2, theme.navy, 1);
}

function drawSubway(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.cream);
  ink(ctx, x + 4, y + 2, w - 8, h - 4, theme.navy);
  ink(ctx, x + 8, y + 6, w - 16, h - 8, "#0E2438");
  ink(ctx, x + w / 2 - 2, y - 4, 4, 6, theme.brass);
  ink(ctx, x + w / 2 - 4, y - 8, 8, 4, theme.feltGold || theme.brass);
}

function drawNeon(ctx, x, y, w, h, theme) {
  // A square rooftop lamp sign. Original word. Not a triangle, not orange.
  ink(ctx, x + w / 2 - 3, y + h - 8, 6, 8, theme.shopWood);
  ink(ctx, x + 2, y, w - 4, h - 6, theme.navy);
  ink(ctx, x + 4, y + 2, w - 8, h - 10, "#12304A");
  paintText(ctx, "BAY", x + 6, y + 4, theme.cream, 1);
  ink(ctx, x + 4, y + h - 12, w - 8, 2, theme.brass);
}

function drawBridgeTower(ctx, x, y, w, h, theme) {
  ink(ctx, x + w / 2 - 3, y, 6, h, theme.cream);
  ink(ctx, x + w / 2 - 1, y, 2, h, theme.navy);
  ink(ctx, x, y + 4, w, 3, theme.brass);
  // Cables toward the deck. Paint only; the road under them stays open.
  ink(ctx, x + w / 2, y + 6, 18, 1, theme.cream);
  ink(ctx, x + w / 2, y + 10, 14, 1, theme.brass);
}

function drawTrackWall(ctx, x, y, w, h, theme) {
  courses(ctx, x, y, w, h, theme.brownstone, theme.brownstoneLit, theme.brownstoneShade, theme.mortar);
  for (let row = 4; row < h - 4; row += 8) ink(ctx, x + 2, y + row, 4, 3, "#1E4A38");
}

function drawStands(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.navy);
  for (let row = 4; row < h - 4; row += 6) {
    ink(ctx, x + 3, y + row, w - 6, 4, row % 12 === 4 ? theme.cardinal : theme.cream);
  }
  ink(ctx, x, y, w, 3, theme.brass);
  ink(ctx, x + 6, y + 8, 10, 2, theme.cream);
}

/** Landmark ids this file knows. False lets art.js try the shared drawers. */
export function drawLakeportLandmark(ctx, mark, theme) {
  const x = mark.tx * TILE;
  const y = mark.ty * TILE;
  const w = mark.w * TILE;
  const h = mark.h * TILE;
  if (mark.id.startsWith("row-")) {
    drawRow(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "capitol-dome") {
    drawDome(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "state-hall") {
    drawHall(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "library-hall") {
    drawLibrary(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "finish-gantry") {
    drawGantry(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "bleachers") {
    drawBleachers(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "boathouse-house") {
    drawBoathouse(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "subway-head") {
    drawSubway(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "neon-bay") {
    drawNeon(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "bridge-west" || mark.id === "bridge-east") {
    drawBridgeTower(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "track-wall") {
    drawTrackWall(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "track-stands") {
    drawStands(ctx, x, y, w, h, theme);
    return true;
  }
  if (mark.id === "bakery-front" || mark.id === "bookshop-front" || mark.id === "milliner-front" || mark.id === "pub-front" || mark.id === "lobby-front") {
    courses(ctx, x + 2, y + 4, w - 4, h - 6, theme.brownstone, theme.brownstoneLit, theme.brownstoneShade, theme.mortar);
    ink(ctx, x + 4, y, w - 8, 8, mark.id === "pub-front" ? theme.shopWood : theme.cardinal);
    bay(ctx, x + 8, y + 12, Math.min(28, w - 20), 16, theme);
    if (mark.id === "lobby-front") stoopSteps(ctx, x + 8, y + h - 8, 16, theme);
    const word = mark.id === "bakery-front" ? "ROLL" : mark.id === "bookshop-front" ? "READ" : mark.id === "milliner-front" ? "CAP" : mark.id === "pub-front" ? "ELM" : "INN";
    paintText(ctx, word, x + 6, y + 1, theme.cream, 1);
    return true;
  }
  if (mark.id === "yard-bell") {
    ink(ctx, x + 12, y + 4, 4, 24, theme.navy);
    ink(ctx, x + 6, y, 16, 10, theme.brass);
    return true;
  }
  return false;
}

/**
 * Banners and lamps. None of these block a tile.
 * Do not paint stripes on asphalt here. The old Banner Street finish
 * bars sat on "r" tiles after the gray slab, so the road test missed
 * them. Hang pennants on sidewalk tiles, not on a cross street.
 */
export function drawLakeportScenery(ctx, theme) {
  const dress = LAKEPORT_DRESSING;
  for (const lamp of dress.lamps) {
    const x = lamp.tx * TILE + 12;
    const y = lamp.ty * TILE;
    ink(ctx, x, y + 6, 4, 22, theme.navy);
    ink(ctx, x - 4, y, 12, 6, theme.brass);
    ink(ctx, x - 2, y + 2, 8, 3, theme.feltCream || theme.cream);
  }
  // Felt pennants are not drawn in this coat. art.js paints them from
  // LAKEPORT_DRESSING.pennants and skips any cloth that would touch an
  // "r" tile. The Banner Street finish stripe used to live here, on the
  // gray road, so it stays gone.
}

/**
 * Extra lane paint on the shared red oval. Edges stay the white border
 * art.js already draws. These dashes are the inner lanes.
 */
export function drawLakeportLanes(ctx, px, py, theme) {
  const lane = theme.trackLane || theme.cream;
  ink(ctx, px + 8, py + 8, 16, 1, lane);
  ink(ctx, px + 8, py + 22, 16, 1, lane);
  ink(ctx, px + 10, py + 14, 12, 2, theme.brass);
}
