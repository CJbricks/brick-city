/**
 * layoutEngine.js
 * Applies a per-town layout definition onto a blank ground grid.
 *
 * Why this file exists: Ridgeview and Flatland used to call stampCoreTown,
 * which copied Brick City's door grid and then painted sidewalks on top of
 * asphalt. That left every town looking like a reskin, and it cut vertical
 * roads in half with hard curb edges. Each town now ships its own layout
 * object (roads, buildings, landmarks, track oval) and this helper stamps
 * it without those shortcuts.
 *
 * Layout shape (plain data, easy to tweak):
 *   {
 *     ringTrees: true,
 *     roads: [{ type: "h"|"v"|"rect"|"ortho", ... }],
 *     track: { tx, ty },          // uses the shared TRACK_ROWS oval
 *     scatters: [{ tx, ty, code }],
 *   }
 *
 * Asphalt roads use code "r" only — plain gray paint in art.js, no
 * crosswalk / zebra / hash ground letter. Sidewalks stay "s"; dirt
 * trails stay "d"/"x"; the red track stays "k". See "Plain gray roads"
 * in docs/NOTES.md.
 *
 * networkProblems checks every built town. A street that reaches the
 * tree border is a town exit and is allowed. A street that stops in
 * the lawn is not. destinationKeys is the shared "you meant to stop
 * here" list (mats, doors, the activity board, the city sign).
 *
 * Building / place / NPC lists live beside the layout in each town file.
 * Park / trailhead entrances (sign + paint-only fence + gate tiles) also
 * live there — see RIDGEVIEW_PARK_ENTRANCE and "Town park entrances"
 * in docs/NOTES.md. Rails are scenery, not stamped ground letters.
 * Ridgeview's track booth sign is the same kind of scenery (a board
 * only, no rails) — see RIDGEVIEW_TRACK_ENTRANCE.
 */

import {
  DEFAULT_TRACK_ORIGIN,
  TRACK_ROWS,
  emptyGround,
  fillRect,
  gridLimits,
  hRoad,
  ringTrees,
  vRoad,
  MAP_COLS,
  MAP_ROWS,
} from "@/game/maps/shared";

/**
 * Paint an L-shaped path (x first, then y) so every step shares a full
 * edge. A diagonal of single tiles looks connected but the feet cannot
 * take it.
 */
export function orthoPoints(x0, y0, x1, y1) {
  const points = [];
  let x = x0;
  let y = y0;
  points.push([x, y]);
  while (x !== x1) {
    x += Math.sign(x1 - x);
    points.push([x, y]);
  }
  while (y !== y1) {
    y += Math.sign(y1 - y);
    points.push([x, y]);
  }
  return points;
}

export function paintPoints(ground, points, code) {
  const { cols, rows } = gridLimits(ground);
  for (const [x, y] of points) {
    if (y >= 0 && y < rows && x >= 0 && x < cols) ground[y][x] = code;
  }
}

/**
 * Closed running-track oval. Same TRACK_ROWS shape Brick City uses, so
 * corners share full edges and the white lane border never cuts mid-lane.
 */
export function stampTrackOval(ground, origin = DEFAULT_TRACK_ORIGIN) {
  const { cols, rows } = gridLimits(ground);
  TRACK_ROWS.forEach((row, yy) => {
    [...row].forEach((ch, xx) => {
      if (ch === ".") return;
      const tx = origin.tx + xx;
      const ty = origin.ty + yy;
      if (ty >= 0 && ty < rows && tx >= 0 && tx < cols) {
        ground[ty][tx] = ch === "k" ? "k" : "i";
      }
    });
  });
}

/**
 * Stamp one layout onto a fresh grass grid. Roads first, then dirt and
 * sidewalks, then the track oval (so a booth sidewalk never eats a lane).
 */
export function applyLayout(layout) {
  // cols/rows default to the original town so Ridgeview stays 72×66.
  // Lakeport and Flatland set both because their grids are bigger.
  const cols = layout.cols || MAP_COLS;
  const rows = layout.rows || MAP_ROWS;
  const ground = emptyGround("g", cols, rows);
  if (layout.ringTrees !== false) ringTrees(ground);

  for (const road of layout.roads || []) {
    stampRoadOp(ground, road);
  }

  for (const mark of layout.scatters || []) {
    const { cols: span, rows: depth } = gridLimits(ground);
    if (mark.ty >= 0 && mark.ty < depth && mark.tx >= 0 && mark.tx < span) {
      ground[mark.ty][mark.tx] = mark.code;
    }
  }

  if (layout.track) {
    stampTrackOval(ground, layout.track);
  }

  return ground;
}

function stampRoadOp(ground, road) {
  const code = road.code || "r";
  if (road.type === "h") {
    // width 2 matches Brick City's double-tile streets by default.
    const width = road.width ?? 2;
    for (let row = 0; row < width; row += 1) {
      hRoad(ground, road.y + row, road.x0, road.x1, code);
    }
    return;
  }
  if (road.type === "v") {
    const width = road.width ?? 2;
    for (let col = 0; col < width; col += 1) {
      vRoad(ground, road.x + col, road.y0, road.y1, code);
    }
    return;
  }
  if (road.type === "rect") {
    fillRect(ground, road.x, road.y, road.w, road.h, code);
    return;
  }
  if (road.type === "ortho") {
    paintPoints(ground, orthoPoints(road.x0, road.y0, road.x1, road.y1), code);
    return;
  }
  if (road.type === "poly") {
    // Chain of ortho segments: [[x,y], [x,y], ...]
    const pts = road.points || [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      paintPoints(ground, orthoPoints(x0, y0, x1, y1), code);
    }
  }
}

/**
 * Door mat must sit on walkable ground, share an edge with the door brick,
 * and must not sit on asphalt ("r") — sidewalk or dirt is the front step.
 */
export function matDoorOk(building, mat) {
  if (!building?.door || !mat) return false;
  const door = building.door;
  const ortho = Math.abs(door.x - mat.tx) + Math.abs(door.y - mat.ty) === 1;
  if (!ortho) return false;
  // Door brick belongs on the building footprint edge.
  const onFootprint =
    door.x >= building.x
    && door.x < building.x + building.w
    && door.y >= building.y
    && door.y < building.y + building.h;
  return onFootprint;
}

/**
 * Sidewalk ("s") tiles that dead-end into grass: fewer than two pavement
 * neighbors, and not a door mat. Trail dirt dead-ends are allowed on
 * purpose (park / mountain tips); sidewalk stubs are not.
 */
export function sidewalkStubs(ground, matKeys = new Set()) {
  const pavement = new Set(["r", "x", "s", "d", "k", "i"]);
  const stubs = [];
  for (let ty = 0; ty < ground.length; ty += 1) {
    for (let tx = 0; tx < ground[ty].length; tx += 1) {
      if (ground[ty][tx] !== "s") continue;
      if (matKeys.has(`${tx},${ty}`)) continue;
      let neighbors = 0;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const code = ground[ty + dy]?.[tx + dx];
        if (pavement.has(code)) neighbors += 1;
      }
      if (neighbors < 2) stubs.push({ tx, ty });
    }
  }
  return stubs;
}

const PAVEMENT = new Set(["r", "x", "s", "d", "k", "i"]);

/**
 * Mats, doors, the activity board, and the city sign. A path that ends
 * on one of these was meant to stop. The same list is used for every
 * town so a spur cannot hide in a town that forgot to call the check.
 */
export function destinationKeys(world) {
  const keys = new Set();
  for (const place of world?.places || []) keys.add(`${place.tx},${place.ty}`);
  for (const building of world?.buildings || []) {
    if (building.door) keys.add(`${building.door.x},${building.door.y}`);
  }
  if (world?.activityBoard) {
    keys.add(`${world.activityBoard.mat.tx},${world.activityBoard.mat.ty}`);
    keys.add(`${world.activityBoard.kiosk.tx},${world.activityBoard.kiosk.ty}`);
  }
  for (const sign of world?.signs || []) keys.add(`${sign.tx},${sign.ty}`);
  return keys;
}

/**
 * True when two steps from (x, y) along (dx, dy) hit the tree border.
 * Streets stop one grass tile short of those trees, so two steps is
 * the whole margin. A road along the way means the street has not
 * ended, and this is not the way out of town.
 */
function mapEdgeAhead(at, cols, rows, x, y, dx, dy) {
  let cx = x;
  let cy = y;
  for (let step = 0; step < 2; step += 1) {
    cx += dx;
    cy += dy;
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return true;
    if (cx === 0 || cy === 0 || cx === cols - 1 || cy === rows - 1) return true;
    if (at(cx, cy) === "r") return false;
  }
  return false;
}

/**
 * A road tip with one asphalt neighbor. The street came from that
 * neighbor, so the way out is the opposite direction. If that way
 * hits the tree border, the tip is a town exit.
 */
function roadTipLeavesTown(at, cols, rows, x, y) {
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const from = dirs.filter(([dx, dy]) => at(x + dx, y + dy) === "r");
  const outward = from.length === 1 ? [[-from[0][0], -from[0][1]]] : dirs;
  return outward.some(([dx, dy]) => mapEdgeAhead(at, cols, rows, x, y, dx, dy));
}

/**
 * Road, sidewalk, and trail tiles that stop without reaching a destination.
 *
 * A one-neighbor tile is a tip. Mats and doors are destinations, so a
 * path that ends on a porch is allowed. A two-lane street does not look
 * like a tip: each end tile still touches its partner lane. Those ends
 * are caps. A cap is fine when the next tiles inward meet a cross street
 * (a road outside the two-lane bundle), a trail, the oval, or a
 * destination. A sidewalk running beside the street does not count.
 * Every street already has one, and that would hide a spur.
 *
 * A cap or road tip that reaches the tree border within those two steps
 * is a town exit (Brick City's east road, Ridgeview's east spur, and the
 * same margin on the other sides of a map). It is not a stub.
 *
 * `destinationKeys` is a set of "x,y" strings (places, doors, mats).
 * destinationKeys(world) builds that set.
 */
export function networkProblems(ground, destinationKeys = new Set()) {
  const problems = [];
  const rows = ground.length;
  const cols = ground[0].length;
  const at = (x, y) => (y >= 0 && y < rows && x >= 0 && x < cols ? ground[y][x] : "");
  const isDest = (x, y) => destinationKeys.has(`${x},${y}`);
  const nearDest = (x, y) => (
    isDest(x, y)
    || [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => isDest(x + dx, y + dy))
  );
  const road = (x, y) => at(x, y) === "r";

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const code = at(x, y);
      if (code !== "r" && code !== "s" && code !== "x") continue;
      let neighbors = 0;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const other = at(x + dx, y + dy);
        if (code === "r") {
          if (other === "r") neighbors += 1;
        } else if (PAVEMENT.has(other)) neighbors += 1;
      }
      if (neighbors >= 2 || nearDest(x, y)) continue;
      // Road tips aimed at the tree border are town exits. Sidewalk and
      // trail tips still count. Trails are allowed to dead-end on purpose.
      if (code === "r" && roadTipLeavesTown(at, cols, rows, x, y)) continue;
      problems.push({ kind: "tip", code, tx: x, ty: y });
    }
  }

  // partner is south or east so each pair is visited once, from its
  // north or west tile. inward points back into the street.
  const caps = [
    { pdx: 0, pdy: 1, idx: 1, idy: 0, axis: "h" },
    { pdx: 0, pdy: 1, idx: -1, idy: 0, axis: "h" },
    { pdx: 1, pdy: 0, idx: 0, idy: 1, axis: "v" },
    { pdx: 1, pdy: 0, idx: 0, idy: -1, axis: "v" },
  ];
  const seen = new Set();
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!road(x, y)) continue;
      for (const dir of caps) {
        const px = x + dir.pdx;
        const py = y + dir.pdy;
        if (!road(px, py)) continue;
        const fx = x - dir.idx;
        const fy = y - dir.idy;
        const fx2 = px - dir.idx;
        const fy2 = py - dir.idy;
        if (road(fx, fy) || road(fx2, fy2)) continue;
        const ix = x + dir.idx;
        const iy = y + dir.idy;
        const ix2 = px + dir.idx;
        const iy2 = py + dir.idy;
        if (!road(ix, iy) || !road(ix2, iy2)) continue;
        const key = `${x},${y},${dir.idx},${dir.idy}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const inward = [{ x: ix, y: iy }, { x: ix2, y: iy2 }];
        const ends = [{ x, y }, { x: px, y: py }];
        const bundleY = new Set([y, py]);
        const bundleX = new Set([x, px]);
        let cross = false;
        for (const tile of inward) {
          if (dir.axis === "h") {
            if (!bundleY.has(tile.y - 1) && road(tile.x, tile.y - 1)) cross = true;
            if (!bundleY.has(tile.y + 1) && road(tile.x, tile.y + 1)) cross = true;
          } else if (!bundleX.has(tile.x - 1) && road(tile.x - 1, tile.y)) cross = true;
          else if (!bundleX.has(tile.x + 1) && road(tile.x + 1, tile.y)) cross = true;
        }
        if (cross) continue;
        const forwardIsPath = ["x", "d", "k"].includes(at(fx, fy)) || ["x", "d", "k"].includes(at(fx2, fy2));
        if (forwardIsPath) continue;
        if (ends.concat(inward).some((tile) => nearDest(tile.x, tile.y))) continue;
        // Outward is the opposite of inward. Two steps that way is the
        // tree border for a street that has reached the edge of town.
        const outX = -dir.idx;
        const outY = -dir.idy;
        if (
          mapEdgeAhead(at, cols, rows, x, y, outX, outY)
          || mapEdgeAhead(at, cols, rows, px, py, outX, outY)
        ) continue;
        problems.push({ kind: "cap", code: "r", tx: x, ty: y, axis: dir.axis });
      }
    }
  }
  return problems;
}

/**
 * Asphalt tiles whose orthogonal road-run is broken by a sidewalk.
 * An "s" between two "r" tiles is the old cut-road seam. Dirt trails
 * may touch a sidewalk without that bug.
 */
export function roadInterruptions(ground) {
  // Only asphalt ("r") counts. Dirt trails ("x") may share a cell with a
  // sidewalk tip without the hard curb-seam bug CJ screenshotted.
  const bad = [];
  for (let ty = 1; ty < ground.length - 1; ty += 1) {
    for (let tx = 1; tx < ground[ty].length - 1; tx += 1) {
      if (ground[ty][tx] !== "s") continue;
      const up = ground[ty - 1][tx];
      const down = ground[ty + 1][tx];
      if (up === "r" && down === "r") bad.push({ tx, ty, axis: "v" });
      const left = ground[ty][tx - 1];
      const right = ground[ty][tx + 1];
      if (left === "r" && right === "r") bad.push({ tx, ty, axis: "h" });
    }
  }
  return bad;
}
