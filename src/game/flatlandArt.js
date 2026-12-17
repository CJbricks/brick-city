/**
 * flatlandArt.js
 * Original pixels for Flatland. art.js calls these so the town file stays
 * a street plan.
 *
 * Doors and windows come from flatlandOpenings / landmarkOpenings, not from
 * a second hand-placed list. The door fills the entrance tile and sits flush
 * on the street edge, which is the same tile the mat stands next to. Windows
 * share a column and a floor so they line up. Night glow reads the same
 * rects (see lighting.js).
 *
 * Colors are the Flatland theme: limestone, pink granite, live oak, sunset,
 * lake blue, plus Rappid's black and red and The Loop's coral and wood.
 * No logos, no brand names on the walls. See "Flatland" in docs/NOTES.md.
 *
 * Door and window rectangles stay in flatlandOpenings / landmarkOpenings.
 * artPolish paints the eave shadow, cornice, and the threshold on those
 * same boxes. Felt pennants are placed by art.js, inside the footprint,
 * and never on an asphalt tile.
 */

import { TILE } from "@/game/maps/shared";
import { rectInsideFootprint, rectsOverlap } from "@/game/buildingKit";
import { FLATLAND_DRESSING } from "@/game/maps/layouts/flatlandLayout";
import { paintBuildingDepth } from "@/game/artPolish";

const MINI = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  K: ["101", "101", "110", "101", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "111"],
  V: ["101", "101", "101", "101", "010"],
  W: ["101", "101", "111", "111", "101"],
  Y: ["101", "101", "010", "010", "010"],
  " ": ["000", "000", "000", "000", "000"],
};

function ink(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function paintText(ctx, text, x, y, color, scale = 1) {
  const letters = String(text).toUpperCase();
  let cursor = 0;
  for (let i = 0; i < letters.length; i += 1) {
    const rows = MINI[letters[i]] || MINI[" "];
    rows.forEach((row, ry) => {
      [...row].forEach((bit, rx) => {
        if (bit === "1") ink(ctx, x + (cursor + rx) * scale, y + ry * scale, scale, scale, color);
      });
    });
    cursor += 4;
  }
}

function courses(ctx, x, y, w, h, base, lit, shade, mortar) {
  ink(ctx, x, y, w, h, shade);
  ink(ctx, x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2), base);
  for (let row = 4; row < h - 2; row += 6) {
    ink(ctx, x + 1, y + row, Math.max(0, w - 2), 1, mortar);
    const offset = Math.floor(row / 6) % 2 === 0 ? 3 : 8;
    for (let col = offset; col < w - 2; col += 11) {
      ink(ctx, x + col, y + row - 3, 1, 3, shade);
    }
  }
  if (w > 6 && h > 4) ink(ctx, x + 2, y + 2, Math.max(2, Math.floor(w / 3)), 1, lit);
}

/**
 * Door and window rects for one kit building, in pixels from the building
 * origin. The door occupies the entrance tile and is flush with the street
 * edge of the footprint. Windows sit on a shared column and a shared floor,
 * never on the door tile and never on the roof row.
 */
export function flatlandOpenings(building) {
  const lx = building.door.x - building.x;
  const ly = building.door.y - building.y;
  const tilesW = building.w;
  const tilesH = building.h;
  let door;
  let sign;
  let floors = [];
  let columns = [];

  if (ly === 0) {
    door = { x: lx * TILE + 8, y: 0, w: TILE - 16, h: TILE - 6 };
    const leftW = Math.max(8, lx * TILE - 12);
    sign = { x: 4, y: 4, w: leftW, h: 10 };
    floors = [1, 2].filter((row) => row < tilesH);
    columns = [lx - 2, lx + 2].filter((col) => col >= 0 && col < tilesW);
  } else if (ly === tilesH - 1) {
    door = { x: lx * TILE + 8, y: ly * TILE + 6, w: TILE - 16, h: TILE - 6 };
    sign = { x: 8, y: TILE + 4, w: tilesW * TILE - 16, h: 12 };
    floors = [ly - 2, ly - 1].filter((row) => row >= 1);
    columns = [lx - 2, lx + 2].filter((col) => col >= 0 && col < tilesW);
  } else if (lx === tilesW - 1) {
    door = { x: lx * TILE + 6, y: ly * TILE + 4, w: TILE - 6, h: TILE - 8 };
    sign = { x: lx * TILE + 4, y: (ly - 1) * TILE + 8, w: TILE - 8, h: 12 };
    floors = [];
    for (let row = 1; row <= tilesH - 2; row += 2) floors.push(row);
    columns = [lx - 4, lx - 2].filter((col) => col >= 0 && col < tilesW);
  } else {
    door = { x: lx * TILE + 4, y: ly * TILE + 4, w: TILE - 8, h: TILE - 8 };
    sign = { x: 8, y: 8, w: 40, h: 10 };
    floors = [1];
    columns = [1];
  }

  const windows = [];
  for (const row of floors) {
    for (const col of columns) {
      if (col === lx && row === ly) continue;
      windows.push({
        x: col * TILE + 6,
        y: row * TILE + 6,
        w: TILE - 12,
        h: TILE - 16,
      });
    }
  }
  return { door, windows, sign, lx, ly };
}

/**
 * Same idea for a landmark. lx/ly is the door tile. The door is flush to
 * `edge`. Windows stack in columns that are not that door tile, or directly
 * above it when the facade is a tower.
 */
export function landmarkOpenings(mark) {
  if (mark.lx == null || mark.edge == null) return { door: null, windows: [] };
  const lx = mark.lx;
  const ly = mark.ly;
  let door;
  if (mark.edge === "south") {
    door = { x: lx * TILE + 6, y: ly * TILE + 8, w: TILE - 12, h: TILE - 8 };
  } else if (mark.edge === "north") {
    door = { x: lx * TILE + 6, y: 0, w: TILE - 12, h: Math.min(TILE - 8, mark.h * TILE - 4) };
  } else if (mark.edge === "east") {
    door = { x: mark.w * TILE - (TILE - 6), y: ly * TILE + 4, w: TILE - 6, h: TILE - 8 };
  } else {
    door = { x: 0, y: ly * TILE + 4, w: TILE - 6, h: TILE - 8 };
  }
  const windows = [];
  const tall = mark.h >= 4;
  if (mark.id === "tower") {
    for (const row of [1, 3, 5]) {
      windows.push({ x: lx * TILE + 8, y: row * TILE + 6, w: TILE - 16, h: TILE - 16 });
    }
  } else if (tall) {
    const cols = [];
    for (let col = 1; col < mark.w; col += 2) {
      if (col !== lx) cols.push(col);
    }
    const rows = mark.edge === "north" ? [1] : [1, mark.h >= 6 ? 3 : 1];
    const uniqueRows = [...new Set(rows)].filter((row) => row < ly || mark.edge === "north");
    for (const row of uniqueRows) {
      for (const col of cols) {
        windows.push({ x: col * TILE + 6, y: row * TILE + 8, w: TILE - 14, h: 16 });
      }
    }
  } else if (mark.h >= 2 && mark.edge === "north") {
    const y = TILE + 4;
    if (y + 12 < mark.h * TILE) {
      windows.push({ x: 6, y, w: 16, h: 12 });
      if (mark.w >= 3) windows.push({ x: mark.w * TILE - 22, y, w: 16, h: 12 });
    }
  } else if (mark.h >= 2 && mark.edge === "south") {
    windows.push({ x: 6, y: 6, w: 16, h: 12 });
    if (mark.w >= 3) windows.push({ x: mark.w * TILE - 22, y: 6, w: 16, h: 12 });
  }
  return { door, windows };
}

function problemsFor(id, rects, tilesW, tilesH) {
  const problems = [];
  rects.forEach((rect, index) => {
    if (!rect) return;
    if (!rectInsideFootprint(rect, tilesW, tilesH, 0)) {
      problems.push(`${id}: part ${index} outside footprint`);
    }
    for (let j = index + 1; j < rects.length; j += 1) {
      if (rects[j] && rectsOverlap(rect, rects[j])) {
        problems.push(`${id}: parts ${index} and ${j} overlap`);
      }
    }
  });
  return problems;
}

/** Empty list means the doors and windows follow the rhythm. */
export function auditFlatlandFaces(buildings, landmarks) {
  const problems = [];
  for (const building of buildings) {
    const open = flatlandOpenings(building);
    const flush = open.ly === 0
      ? open.door.y === 0
      : open.ly === building.h - 1
        ? open.door.y + open.door.h === building.h * TILE
        : open.lx === building.w - 1
          ? open.door.x + open.door.w === building.w * TILE
          : open.door.x === 0;
    if (!flush) problems.push(`${building.id}: door is not flush with the street edge`);
    const tile = {
      x: open.lx * TILE,
      y: open.ly * TILE,
      w: TILE,
      h: TILE,
    };
    if (!rectsOverlap(open.door, tile)) problems.push(`${building.id}: door misses the entrance tile`);
    const ys = new Map();
    const xs = new Map();
    for (const pane of open.windows) {
      const row = Math.floor(pane.y / TILE);
      const col = Math.floor(pane.x / TILE);
      if (row === open.ly && col === open.lx) problems.push(`${building.id}: window on the door tile`);
      if (ys.has(row) && ys.get(row) !== pane.y) problems.push(`${building.id}: floor ${row} is not level`);
      ys.set(row, pane.y);
      if (xs.has(col) && xs.get(col) !== pane.x) problems.push(`${building.id}: column ${col} is not plumb`);
      xs.set(col, pane.x);
    }
    problems.push(...problemsFor(building.id, [open.door, open.sign, ...open.windows], building.w, building.h));
  }
  for (const mark of landmarks) {
    const open = landmarkOpenings(mark);
    if (!open.door) continue;
    const flush = mark.edge === "north"
      ? open.door.y === 0
      : mark.edge === "south"
        ? open.door.y + open.door.h === mark.h * TILE
        : true;
    if (!flush) problems.push(`${mark.id}: door is not flush with ${mark.edge}`);
    problems.push(...problemsFor(mark.id, [open.door, ...open.windows], mark.w, mark.h));
  }
  return problems;
}

function pane(ctx, x, y, w, h, theme) {
  ink(ctx, x, y, w, h, theme.limestoneLit || "#F3E6D0");
  ink(ctx, x + 2, y + 2, Math.max(1, w - 4), Math.max(1, h - 4), "#16324A");
  ink(ctx, x + 3, y + 3, Math.max(1, w - 8), Math.max(1, h - 8), "#8FB8C9");
  ink(ctx, x + Math.floor(w / 2) - 1, y + 3, 2, Math.max(1, h - 8), theme.ink);
  ink(ctx, x + 3, y + Math.floor(h / 2), Math.max(1, w - 8), 1, theme.ink);
  ink(ctx, x + 4, y + h - 6, 3, 3, theme.sunset);
}

function doorSlab(ctx, rect, ox, oy, theme, knob) {
  const x = ox + rect.x;
  const y = oy + rect.y;
  ink(ctx, x, y, rect.w, rect.h, theme.timberShade);
  ink(ctx, x + 2, y + 2, rect.w - 4, rect.h - 4, theme.timber);
  ink(ctx, x + 4, y + 4, rect.w - 8, Math.max(2, rect.h - 10), theme.timberLit);
  ink(ctx, x + Math.floor(rect.w / 2) - 1, y + 4, 2, Math.max(2, rect.h - 10), theme.timberShade);
  if (knob) ink(ctx, x + rect.w - 7, y + rect.h - 12, 3, 3, theme.sunset);
}

function drawOpenings(ctx, ox, oy, open, theme) {
  for (const win of open.windows) pane(ctx, ox + win.x, oy + win.y, win.w, win.h, theme);
  if (open.door) doorSlab(ctx, open.door, ox, oy, theme, true);
}

function facingOf(building) {
  const lx = building.door.x - building.x;
  const ly = building.door.y - building.y;
  if (ly === 0) return "north";
  if (ly === building.h - 1) return "south";
  if (lx === building.w - 1) return "east";
  return "west";
}

/**
 * Shadow, cornice, and a threshold on the opening this file already
 * computed. The door rectangle is not edited.
 */
function polishFace(ctx, ox, oy, tilesW, tilesH, door, facing) {
  const w = tilesW * TILE;
  const h = tilesH * TILE;
  paintBuildingDepth(ctx, ox, oy, {
    tilesW,
    tilesH,
    facing: facing || "south",
    roof: { x: 4, y: 4, w: Math.max(8, w - 8), h: 6 },
    wall: { x: 2, y: 12, w: Math.max(8, w - 4), h: Math.max(8, h - 16) },
    door,
  }, "stone");
}

function shell(ctx, ox, oy, w, h, theme) {
  courses(ctx, ox + 2, oy + 2, w - 4, h - 4, theme.limestone, theme.limestoneLit, theme.limestoneShade, theme.timber);
  ink(ctx, ox + 4, oy + 4, w - 8, 4, theme.ink);
  ink(ctx, ox + 4, oy + 8, w - 8, 2, theme.sunset);
}

export function drawFlatlandBuilding(ctx, building, theme) {
  const open = flatlandOpenings(building);
  const ox = building.x * TILE;
  const oy = building.y * TILE;
  const w = building.w * TILE;
  const h = building.h * TILE;
  if (building.id === "store") {
    drawOakCircuit(ctx, ox, oy, w, h, open, theme);
    return;
  }
  if (building.id === "grocery") {
    drawLimestoneHall(ctx, ox, oy, w, h, open, theme);
    return;
  }
  shell(ctx, ox, oy, w, h, theme);
  // Timber posts at the corners so the stone reads as a frame, not a slab.
  ink(ctx, ox + 2, oy + 12, 4, h - 16, theme.timberShade);
  ink(ctx, ox + w - 6, oy + 12, 4, h - 16, theme.timber);
  if (open.sign) {
    ink(ctx, ox + open.sign.x, oy + open.sign.y, open.sign.w, open.sign.h, theme.ink);
    const label = {
      home: "INN",
      gym: "GYM",
      clinic: "PT",
      cafe: "43",
    }[building.id] || "FL";
    paintText(ctx, label, ox + open.sign.x + 4, oy + open.sign.y + 2, theme.paper, 1);
  }
  drawOpenings(ctx, ox, oy, open, theme);
  if (building.id === "cafe") {
    // String of bulbs under the sign band. Paint only.
    for (let i = 0; i < 5; i += 1) {
      ink(ctx, ox + 24 + i * 28, oy + TILE + 18, 4, 4, i % 2 ? theme.sunset : theme.paper);
    }
  }
  if (building.id === "home") {
    ink(ctx, ox + 16, oy + h - 8, 10, 6, theme.granite);
    ink(ctx, ox + w - 28, oy + h - 8, 10, 6, theme.liveOak || theme.grassA);
  }
  polishFace(ctx, ox, oy, building.w, building.h, open.door, facingOf(building));
}

function drawOakCircuit(ctx, ox, oy, w, h, open, theme) {
  // Limestone pier, then a black shopfront. The red lamp is the only accent.
  courses(ctx, ox + 2, oy + 18, w - 4, h - 22, theme.limestone, theme.limestoneLit, theme.limestoneShade, theme.timber);
  ink(ctx, ox + 8, oy + 2, w - 16, 28, theme.ink);
  ink(ctx, ox + 12, oy + 6, w - 24, 3, theme.loopRed || theme.sunset);
  paintText(ctx, "OAK CIRCUIT", ox + 28, oy + 12, theme.paper, 1);
  ink(ctx, ox + 4, oy + 30, 6, h - 36, theme.timber);
  ink(ctx, ox + w - 10, oy + 30, 6, h - 36, theme.timberLit);
  drawOpenings(ctx, ox, oy, open, theme);
  // Warm lamp inside the right-hand window. Not a logo.
  const lamp = open.windows[open.windows.length - 1];
  if (lamp) {
    ink(ctx, ox + lamp.x + 6, oy + lamp.y + 6, 6, 6, theme.sunset);
    ink(ctx, ox + lamp.x + 8, oy + lamp.y + 4, 2, 2, theme.paper);
  }
  polishFace(ctx, ox, oy, w / TILE, h / TILE, open.door, "north");
}

function drawLimestoneHall(ctx, ox, oy, w, h, open, theme) {
  courses(ctx, ox + 2, oy + 8, w - 4, h - 12, theme.limestone, theme.limestoneLit, theme.limestoneShade, theme.timber);
  // Timber beam across the top, and a covered entry over the door.
  ink(ctx, ox + 6, oy + 10, w - 12, 6, theme.timberShade);
  ink(ctx, ox + 8, oy + 12, w - 16, 2, theme.timberLit);
  ink(ctx, ox + open.door.x - 10, oy + open.door.y - 8, open.door.w + 20, 8, theme.timber);
  ink(ctx, ox + open.door.x - 8, oy + open.door.y - 6, open.door.w + 16, 2, theme.sunset);
  paintText(ctx, "HALL", ox + 16, oy + 16, theme.ink, 1);
  // Produce crates in the front windows.
  drawOpenings(ctx, ox, oy, open, theme);
  open.windows.forEach((win, index) => {
    const crate = index % 2 === 0 ? "#6B8F3A" : "#C4512C";
    ink(ctx, ox + win.x + 4, oy + win.y + win.h - 8, 8, 6, crate);
    ink(ctx, ox + win.x + 14, oy + win.y + win.h - 7, 6, 5, index % 2 ? "#E7C84A" : "#DF5641");
  });
  polishFace(ctx, ox, oy, w / TILE, h / TILE, open.door, "south");
}

function drawMark(ctx, mark, theme) {
  const x = mark.tx * TILE;
  const y = mark.ty * TILE;
  const w = mark.w * TILE;
  const h = mark.h * TILE;
  const open = landmarkOpenings(mark);
  if (mark.id === "capitol") return drawCapitol(ctx, x, y, w, h, open, theme);
  if (mark.id === "tower") return drawTower(ctx, x, y, w, h, open, theme);
  if (mark.id === "yard-bell") return drawBell(ctx, x, y, theme);
  if (mark.id === "patio") return drawTables(ctx, x, y, w, h, theme);
  if (mark.id === "produce") return drawProduce(ctx, x, y, w, h, open, theme);
  if (mark.id.startsWith("tent")) return drawTent(ctx, x, y, w, h, open, theme);
  if (mark.id.startsWith("truck")) return drawTruck(ctx, x, y, w, h, open, theme);
  if (mark.id.startsWith("bridge")) return drawBridgeTower(ctx, x, y, w, h, theme);
  if (mark.id === "spring-house") return drawSpringHouse(ctx, x, y, w, h, open, theme);
  if (mark.id === "gazebo") return drawGazebo(ctx, x, y, w, h, open, theme);
  // Halls: venue, taco, books, kettle. Stone or timber, door on the edge.
  const wall = mark.id === "kettle-house" ? theme.ink : theme.limestone;
  const wallLit = mark.id === "kettle-house" ? "#2A2E32" : theme.limestoneLit;
  courses(ctx, x + 2, y + 4, w - 4, h - 6, wall, wallLit, theme.limestoneShade, theme.timber);
  ink(ctx, x + 4, y + 2, w - 8, 6, mark.id === "venue-hall" ? theme.sunsetDeep : theme.ink);
  const word = mark.id === "venue-hall"
    ? "WHISTLE"
    : mark.id === "taco-stand"
      ? "CLAY"
      : mark.id === "books-hall"
        ? "BOOKS"
        : "KETTLE";
  paintText(ctx, word, x + 8, y + 3, theme.paper, 1);
  if (open.door) doorSlab(ctx, open.door, x, y, theme, true);
  for (const win of open.windows) pane(ctx, x + win.x, y + win.y, win.w, win.h, theme);
  if (mark.id === "venue-hall") {
    for (let i = 0; i < 4; i += 1) ink(ctx, x + 16 + i * 24, y + h - 16, 3, 3, theme.sunset);
  }
  polishFace(ctx, x, y, mark.w, mark.h, open.door, mark.edge || "south");
  return true;
}

function drawCapitol(ctx, x, y, w, h, open, theme) {
  // Wide grounds read as stone. The dome sits on a pink granite drum.
  courses(ctx, x + 8, y + 36, w - 16, h - 40, theme.granite, theme.graniteLit, theme.graniteShade, theme.limestoneLit);
  ink(ctx, x + 16, y + 28, w - 32, 10, theme.limestone);
  const cols = 6;
  const span = Math.floor((w - 40) / cols);
  for (let i = 0; i < cols; i += 1) {
    const cx = x + 18 + i * span;
    ink(ctx, cx, y + 40, 6, h - 70, theme.limestoneLit);
    ink(ctx, cx + 1, y + 42, 2, h - 76, theme.paper);
  }
  // Dome: stacked bands, not a copied capitol outline.
  ink(ctx, x + w / 2 - 28, y + 16, 56, 18, theme.granite);
  ink(ctx, x + w / 2 - 20, y + 8, 40, 14, theme.graniteLit);
  ink(ctx, x + w / 2 - 12, y + 2, 24, 10, theme.sunset);
  ink(ctx, x + w / 2 - 4, y - 4, 8, 8, theme.paper);
  ink(ctx, x + w / 2 - 1, y - 8, 2, 6, theme.ink);
  ink(ctx, x + w / 2 - 16, y + 10, 2, 12, theme.graniteShade || theme.ink);
  ink(ctx, x + w / 2 - 1, y + 6, 2, 16, theme.sunset);
  ink(ctx, x + w / 2 + 14, y + 10, 2, 12, theme.graniteShade || theme.ink);
  if (open.door) doorSlab(ctx, open.door, x, y, theme, true);
  for (const win of open.windows) pane(ctx, x + win.x, y + win.y, win.w, win.h, theme);
  paintText(ctx, "DOME", x + 12, y + h - 18, theme.ink, 1);
  polishFace(ctx, x, y, w / TILE, h / TILE, open.door, "south");
}

function drawTower(ctx, x, y, w, h, open, theme) {
  courses(ctx, x + 10, y + 16, w - 20, h - 20, theme.limestone, theme.limestoneLit, theme.limestoneShade, theme.timber);
  ink(ctx, x + 6, y + 8, w - 12, 12, theme.granite);
  ink(ctx, x + w / 2 - 10, y + 2, 20, 10, theme.sunset);
  ink(ctx, x + w / 2 - 2, y - 4, 4, 8, theme.ink);
  // Clock faces. Four simple squares, not a seal.
  ink(ctx, x + w / 2 - 8, y + 20, 16, 14, theme.paper);
  ink(ctx, x + w / 2 - 1, y + 22, 2, 8, theme.ink);
  ink(ctx, x + w / 2 - 5, y + 26, 6, 2, theme.ink);
  if (open.door) doorSlab(ctx, open.door, x, y, theme, true);
  for (const win of open.windows) pane(ctx, x + win.x, y + win.y, win.w, win.h, theme);
  polishFace(ctx, x, y, w / TILE, h / TILE, open.door, "south");
}

function drawBell(ctx, x, y, theme) {
  ink(ctx, x + 14, y + 8, 4, 22, theme.timberShade);
  ink(ctx, x + 8, y + 2, 16, 12, theme.sunset);
  ink(ctx, x + 12, y + 6, 8, 6, theme.sunsetDeep);
  ink(ctx, x + 14, y + 14, 4, 4, theme.ink);
}

function drawTables(ctx, x, y, w, h, theme) {
  ink(ctx, x + 4, y + 8, w - 8, 6, theme.timber);
  ink(ctx, x + 8, y + 14, 3, h - 16, theme.timberShade);
  ink(ctx, x + w - 12, y + 14, 3, h - 16, theme.timberShade);
  ink(ctx, x + 6, y + 4, 4, 4, theme.paper);
  ink(ctx, x + w - 12, y + 4, 4, 4, theme.sunset);
}

function drawProduce(ctx, x, y, w, h, open, theme) {
  courses(ctx, x + 2, y + 4, w - 4, h - 6, theme.timber, theme.timberLit, theme.timberShade, theme.limestone);
  ink(ctx, x + 6, y + 8, 12, 10, "#6B8F3A");
  ink(ctx, x + 20, y + 10, 10, 8, "#E7C84A");
  ink(ctx, x + 34, y + 8, 12, 10, "#C4512C");
  ink(ctx, x + 50, y + 10, 10, 8, "#DF5641");
  if (open.door) doorSlab(ctx, open.door, x, y, theme, false);
}

function drawTent(ctx, x, y, w, h, open, theme) {
  ink(ctx, x + 2, y + h - 8, w - 4, 6, theme.timberShade);
  ink(ctx, x + 4, y + 10, w - 8, h - 16, theme.sunsetDeep);
  ink(ctx, x + w / 2 - 8, y + 2, 16, 10, theme.sunset);
  ink(ctx, x + 4, y + 12, 4, h - 18, theme.paper);
  if (open.door) {
    ink(ctx, x + open.door.x, y + open.door.y, open.door.w, open.door.h, "#3A2418");
  }
}

function drawTruck(ctx, x, y, w, h, open, theme) {
  ink(ctx, x + 2, y + 6, w - 4, h - 10, theme.ink);
  ink(ctx, x + 4, y + 8, w - 8, 6, theme.sunset);
  ink(ctx, x + 6, y + h - 8, 8, 6, theme.limestoneShade);
  ink(ctx, x + w - 16, y + h - 8, 8, 6, theme.limestoneShade);
  paintText(ctx, "CART", x + 8, y + 10, theme.paper, 1);
  if (open.door) doorSlab(ctx, open.door, x, y, theme, true);
  for (const win of open.windows) pane(ctx, x + win.x, y + win.y, win.w, win.h, theme);
}

function drawBridgeTower(ctx, x, y, w, h, theme) {
  courses(ctx, x + 2, y + 4, w - 4, h - 6, theme.limestone, theme.limestoneLit, theme.limestoneShade, theme.granite);
  ink(ctx, x + w / 2 - 2, y, 4, h, theme.ink);
  ink(ctx, x + 2, y + 8, w - 4, 2, theme.sunset);
  // Cables toward the deck. The road under them stays open.
  ink(ctx, x + w - 2, y + 10, 10, 1, theme.limestoneLit);
  ink(ctx, x + w - 2, y + 16, 8, 1, theme.sunset);
  // A bat on the limestone, inside the tower, not on the deck.
  ink(ctx, x + 8, y + 24, 10, 2, theme.ink);
  ink(ctx, x + 6, y + 22, 4, 2, theme.ink);
  ink(ctx, x + 16, y + 22, 4, 2, theme.ink);
}

function drawSpringHouse(ctx, x, y, w, h, open, theme) {
  courses(ctx, x + 1, y + 2, w - 2, h - 4, theme.limestone, theme.limestoneLit, theme.limestoneShade, theme.lake);
  ink(ctx, x + 4, y, w - 8, 4, theme.lake);
  if (open.door) doorSlab(ctx, open.door, x, y, theme, false);
}

function drawGazebo(ctx, x, y, w, h, open, theme) {
  ink(ctx, x + 4, y + 2, w - 8, 6, theme.sunset);
  ink(ctx, x + 2, y + 8, 4, h - 10, theme.timber);
  ink(ctx, x + w - 6, y + 8, 4, h - 10, theme.timber);
  ink(ctx, x + 8, y + 10, w - 16, h - 14, theme.limestoneLit);
  if (open.door) doorSlab(ctx, open.door, x, y, theme, false);
  paintText(ctx, "BELL", x + 8, y + 4, theme.paper, 1);
}

/** Landmark ids this file knows. False lets art.js try the shared drawers. */
export function drawFlatlandLandmark(ctx, mark, theme) {
  if (
    mark.id === "capitol"
    || mark.id === "tower"
    || mark.id === "yard-bell"
    || mark.id === "patio"
    || mark.id === "produce"
    || mark.id.startsWith("tent")
    || mark.id.startsWith("truck")
    || mark.id.startsWith("bridge")
    || mark.id === "spring-house"
    || mark.id === "gazebo"
    || mark.id === "venue-hall"
    || mark.id === "taco-stand"
    || mark.id === "books-hall"
    || mark.id === "kettle-house"
  ) {
    drawMark(ctx, mark, theme);
    return true;
  }
  return false;
}

function lampPost(ctx, tx, ty, theme) {
  const x = tx * TILE + 14;
  const y = ty * TILE;
  ink(ctx, x, y + 8, 3, 20, theme.ink);
  ink(ctx, x - 4, y + 2, 11, 6, theme.sunset);
  ink(ctx, x - 2, y + 4, 7, 3, theme.paper);
}

function crosswalk(ctx, tx, ty, theme) {
  const x = tx * TILE;
  const y = ty * TILE;
  // Two limestone bars. Not a zebra, and not painted by the asphalt filler,
  // so the plain-gray road test still sees an "r" tile.
  ink(ctx, x + 4, y + 6, TILE - 8, 3, theme.limestoneLit);
  ink(ctx, x + 4, y + 22, TILE - 8, 3, theme.limestone);
}

/** Lamps, crosswalk bars, string lights, bats, and the start chute. */
export function drawFlatlandScenery(ctx, theme) {
  const dress = FLATLAND_DRESSING;
  for (const lamp of dress.lamps) lampPost(ctx, lamp.tx, lamp.ty, theme);
  for (const tile of dress.crossings) crosswalk(ctx, tile.tx, tile.ty, theme);
  for (const bulb of dress.lights) {
    const x = bulb.tx * TILE + 8;
    const y = bulb.ty * TILE + 2;
    ink(ctx, x, y, 16, 1, theme.ink);
    ink(ctx, x + 6, y + 2, 4, 4, theme.sunset);
  }
  for (const bat of dress.bats) {
    const x = bat.tx * TILE + 6;
    const y = bat.ty * TILE + 4;
    ink(ctx, x, y + 4, 6, 2, theme.ink);
    ink(ctx, x + 8, y + 2, 5, 2, theme.ink);
    ink(ctx, x + 14, y + 5, 4, 2, theme.ink);
    ink(ctx, x + 4, y + 6, 2, 2, theme.limestoneShade);
  }
  if (dress.chute) {
    const x = dress.chute.tx * TILE;
    const y = dress.chute.ty * TILE;
    ink(ctx, x + 2, y, 3, TILE * 2, theme.timber);
    ink(ctx, x + TILE + 8, y, 3, TILE * 2, theme.timber);
    ink(ctx, x, y, TILE + 14, 4, theme.sunset);
    paintText(ctx, "START", x + 4, y + 6, theme.paper, 1);
  }
}
