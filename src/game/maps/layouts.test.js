/**
 * layouts.test.js
 * Each built town has a unique walkable layout: doors/NPCs/warps reachable
 * from the spawn, no asphalt cut by sidewalk, no sidewalk stubs into grass,
 * and a closed track oval (not a chopped rectangle). Also: roads stay
 * plain gray asphalt — no crosswalk / zebra / hash paint on "r", including
 * a second coat drawn after the slab (the old Flatland bars). Roads also
 * must not dead-end in the grass. A street that reaches the tree border
 * is a town exit and is allowed.
 * Ridgeview's trailhead must stay obvious: TRAILS sign, park rails with a
 * dirt-spine gate, and an NPC beside the park activation mat. The track
 * booth needs the same kind of marker without rails: a TRACK board and
 * an NPC beside the start mat, with the sidewalk approach left open.
 * The stray rock piles, loose fence, and kiln stay off the landmark list.
 */

import { describe, expect, it } from "vitest";
import { chatLines, createNewGame } from "@/lib/activities";
import {
  activationTiles,
  canReach,
  cityMaps,
  DIR,
  isBlocked,
  TILE,
  unreachableTiles,
} from "@/game/town";
import {
  destinationKeys,
  matDoorOk,
  networkProblems,
  roadInterruptions,
  sidewalkStubs,
} from "@/game/maps/layoutEngine";
import { TRACK_ROWS } from "@/game/maps/shared";
import { paintAsphaltTile, paintTownDressing, ROAD_MARKING_COLORS, sceneryLayoutForWorld, tilesTouchedBy } from "@/game/art";
import { themeFor } from "@/game/townThemes";
import {
  RIDGEVIEW_LANDMARKS,
  RIDGEVIEW_PARK_ENTRANCE,
  RIDGEVIEW_PLACES,
  RIDGEVIEW_TRACK_ENTRANCE,
} from "@/game/maps/layouts/ridgeviewLayout";

function homeOrigin(world) {
  const home = world.places.find((place) => place.id === "home");
  return { tx: home.tx, ty: home.ty };
}

describe("per-town layouts", () => {
  for (const map of cityMaps()) {
    it(`keeps every ${map.info.name} door, NPC stand, and warp reachable from spawn`, () => {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      const origin = homeOrigin(world);
      expect(isBlocked(world, origin.tx, origin.ty)).toBe(false);

      for (const place of world.places) {
        expect(isBlocked(world, place.tx, place.ty), place.id).toBe(false);
        expect(canReach(world, origin, place), place.id).toBe(true);
      }

      // NPC stand mats (talk-from-here tiles) stay walkable and reachable.
      // Skip stands that sit on a closed mountain trail (Mara) — those
      // open with the gate, not with the town street plan.
      const lockedTrail = new Set(
        (!world.mountainOpen && world.mountainTrail
          ? world.mountainTrail
          : []
        ).map((cell) => `${cell.tx},${cell.ty}`),
      );
      for (const npc of world.npcs || []) {
        expect(isBlocked(world, npc.tx, npc.ty), npc.id).toBe(true);
        if (npc.stand) {
          const standKey = `${npc.stand.tx},${npc.stand.ty}`;
          if (lockedTrail.has(standKey)) continue;
          expect(isBlocked(world, npc.stand.tx, npc.stand.ty), `${npc.id} stand`).toBe(false);
          expect(canReach(world, origin, npc.stand), `${npc.id} stand`).toBe(true);
        } else {
          // Face the NPC from an open neighbor (or from a locked trail cell).
          const open = Object.values(DIR).some(([dx, dy]) => {
            const tx = npc.tx + dx;
            const ty = npc.ty + dy;
            return !isBlocked(world, tx, ty) || lockedTrail.has(`${tx},${ty}`);
          });
          expect(open, npc.id).toBe(true);
        }
      }

      // Activation mats are tagged underfoot and reachable. Facing a
      // neighbor can prefer another interact (Lina's stand faces the
      // club mat); feet still answer A via the tile under you.
      for (const pad of activationTiles(world)) {
        expect(canReach(world, origin, pad), `${pad.id}@${pad.tx},${pad.ty}`).toBe(true);
        expect(world.interact[pad.ty][pad.tx], `${pad.id} underfoot`).toBe(pad.id);
      }
    });

    it(`keeps ${map.info.name} walkable tiles in one connected component from home`, () => {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      // Trail tips (one-neighbor dirt) are still reachable; this catches
      // islands of sidewalk or plaza that never meet the street.
      expect(unreachableTiles(world, homeOrigin(world))).toEqual([]);
    });

    it(`does not cut ${map.info.name} asphalt with a sidewalk seam`, () => {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      expect(roadInterruptions(world.ground), world.id).toEqual([]);
    });

    it(`keeps ${map.info.name} roads from dead-ending in the grass`, () => {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      // Trail dirt ("x") may end on purpose. This is the asphalt check.
      // Map-edge exits are already dropped inside networkProblems.
      const problems = networkProblems(world.ground, destinationKeys(world))
        .filter((problem) => problem.code === "r");
      expect(problems, JSON.stringify(problems.slice(0, 12))).toEqual([]);
    });

    it(`keeps ${map.info.name} sidewalks attached to mats or streets (no grass stubs)`, () => {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      const matKeys = new Set([
        ...world.places.map((p) => `${p.tx},${p.ty}`),
        ...(world.npcs || []).filter((n) => n.stand).map((n) => `${n.stand.tx},${n.stand.ty}`),
        ...(world.activityBoard ? [`${world.activityBoard.mat.tx},${world.activityBoard.mat.ty}`] : []),
        // City-sign pads are solid posts on a one-tile sidewalk spur.
        ...(world.signs || []).map((s) => `${s.tx},${s.ty}`),
      ]);
      // A tip next to a building wall is OK if it also touches pavement;
      // sidewalkStubs only flags cells with fewer than two pavement neighbors.
      expect(sidewalkStubs(world.ground, matKeys), world.id).toEqual([]);
    });

    it(`aligns ${map.info.name} building door mats with the kit`, () => {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      for (const building of world.buildings) {
        const mat = world.places.find((place) => place.id === building.id);
        expect(matDoorOk(building, mat), building.id).toBe(true);
      }
    });
  }

  it("stamps a closed track oval (TRACK_ROWS) on every built town", () => {
    for (const map of cityMaps()) {
      const world = map.build(createNewGame({ name: "Ada", gender: "female" }));
      const lanes = [];
      for (let ty = 0; ty < world.ground.length; ty += 1) {
        for (let tx = 0; tx < world.ground[ty].length; tx += 1) {
          if (world.ground[ty][tx] === "k") lanes.push({ tx, ty });
        }
      }
      expect(lanes.length, world.id).toBeGreaterThan(10);
      // One connected ring: every lane tile has an orthogonal lane neighbor
      // path back to the first (no chopped mid-lane end into grass).
      const seen = new Set([`${lanes[0].tx},${lanes[0].ty}`]);
      const queue = [lanes[0]];
      while (queue.length) {
        const cur = queue.shift();
        for (const [dx, dy] of Object.values(DIR)) {
          const tx = cur.tx + dx;
          const ty = cur.ty + dy;
          const key = `${tx},${ty}`;
          if (seen.has(key) || world.ground[ty]?.[tx] !== "k") continue;
          seen.add(key);
          queue.push({ tx, ty });
        }
      }
      expect(seen.size, world.id).toBe(lanes.length);
      // Oval shape matches TRACK_ROWS lane count (corners share edges).
      const expectedK = TRACK_ROWS.join("").split("").filter((ch) => ch === "k").length;
      expect(lanes.length, world.id).toBe(expectedK);
    }
  });

  it("gives Ridgeview and Flatland street plans that are not Brick City copies", () => {
    const state = createNewGame({ name: "Ada", gender: "female" });
    const maps = Object.fromEntries(cityMaps().map((m) => [m.id, m.build(state)]));
    const brickHome = maps["brick-city"].places.find((p) => p.id === "home");
    const ridgeHome = maps.ridgeview.places.find((p) => p.id === "home");
    const flatHome = maps.flatland.places.find((p) => p.id === "home");
    // At least one core place sits on a different tile than Brick City.
    const brickKeys = new Set(maps["brick-city"].places.map((p) => `${p.id}:${p.tx},${p.ty}`));
    const ridgeDiff = maps.ridgeview.places.filter((p) => !brickKeys.has(`${p.id}:${p.tx},${p.ty}`));
    const flatDiff = maps.flatland.places.filter((p) => !brickKeys.has(`${p.id}:${p.tx},${p.ty}`));
    expect(ridgeDiff.length).toBeGreaterThan(3);
    expect(flatDiff.length).toBeGreaterThan(3);
    expect(`${ridgeHome.tx},${ridgeHome.ty}`).not.toBe(`${brickHome.tx},${brickHome.ty}`);
    expect(`${flatHome.tx},${flatHome.ty}`).not.toBe(`${brickHome.tx},${brickHome.ty}`);
    // Flatland is the Austin grid: a long numbered street, Granite Avenue
    // running north-south, and the lake on the south edge of downtown.
    expect(maps.flatland.ground[0].length).toBeGreaterThan(72);
    expect(maps.flatland.ground[50].filter((cell) => cell === "r").length).toBeGreaterThan(40);
    expect(maps.flatland.ground.some((row) => row.includes("w"))).toBe(true);
    expect(maps.flatland.ground.some((row) => row[58] === "r")).toBe(true);
  });

  it("stamps no crosswalk or hash markings on asphalt in any town", () => {
    // Layouts only use the letter "r" for asphalt — there is no separate
    // crosswalk ground code. The slab itself may only use these grays
    // (fill, speck, curb). A new white, limestone bar, or cream stripe
    // inside paintAsphaltTile fails here, not just the two old whites.
    expect(ROAD_MARKING_COLORS).toEqual([]);
    const asphaltGray = new Set(["#7d858e", "#9aa3ac", "#5c646c", "#4a515a", "#c5ccd4", "#9aa3ab"]);
    const state = createNewGame({ name: "Ada", gender: "female" });
    for (const map of cityMaps()) {
      const world = map.build(state);
      for (let ty = 0; ty < world.ground.length; ty += 1) {
        for (let tx = 0; tx < world.ground[ty].length; tx += 1) {
          const code = world.ground[ty][tx];
          // Asphalt is always "r". Never invent a hash / zebra letter.
          expect(code === "c" || code === "z", `${world.id} hash tile at ${tx},${ty}`).toBe(false);
          if (code !== "r") continue;
          const colors = [];
          const ctx = {
            fillStyle: "",
            fillRect() {
              colors.push(String(this.fillStyle).toLowerCase());
            },
          };
          paintAsphaltTile(ctx, 0, 0, tx, ty, world.ground);
          for (const color of colors) {
            expect(asphaltGray.has(color), `${world.id} marking ${color} at ${tx},${ty}`).toBe(true);
          }
        }
      }
      // Second coat: lamps, banners, and bats drawn after the slab.
      // The old Flatland crosswalk (24×3 limestone bars) and the Lakeport
      // finish stripe (32×8 and 32×4) lived here, on tiles whose letter
      // was still "r", so the slab check missed them. A marking is a
      // stripe at least half a tile long and only a few pixels thick.
      // A bat on the bridge is a small shape, not a stripe.
      const rects = [];
      const dress = {
        fillStyle: "",
        fillRect(x, y, w, h) {
          rects.push({ x, y, w, h, color: String(this.fillStyle).toLowerCase() });
        },
      };
      paintTownDressing(dress, world.id, themeFor(world.id));
      const marks = [];
      for (const rect of rects) {
        if (!rect.color || asphaltGray.has(rect.color)) continue;
        const across = rect.w >= 16 && rect.h > 0 && rect.h <= 8;
        const down = rect.h >= 16 && rect.w > 0 && rect.w <= 8;
        if (!across && !down) continue;
        const x0 = Math.floor(rect.x / TILE);
        const y0 = Math.floor(rect.y / TILE);
        const x1 = Math.floor((rect.x + Math.max(rect.w, 1) - 1) / TILE);
        const y1 = Math.floor((rect.y + Math.max(rect.h, 1) - 1) / TILE);
        for (let ty = y0; ty <= y1; ty += 1) {
          for (let tx = x0; tx <= x1; tx += 1) {
            if (world.ground[ty]?.[tx] !== "r") continue;
            marks.push({ tx, ty, color: rect.color, w: rect.w, h: rect.h });
          }
        }
      }
      expect(marks, `${world.id} paint on asphalt`).toEqual([]);
    }
  });

  it("gives Ridgeview park a trailhead sign, fence gate, and NPC by the mat", () => {
    // Same idea as Brick City's PARK board + rails: the entrance has to
    // read as a park, without moving the trail polys or the park place.
    const parkPlace = RIDGEVIEW_PLACES.find((place) => place.id === "park");
    expect(parkPlace.tx).toBe(RIDGEVIEW_PARK_ENTRANCE.mat.tx);
    expect(parkPlace.ty).toBe(RIDGEVIEW_PARK_ENTRANCE.mat.ty);

    const state = createNewGame({ name: "Ada", gender: "female" });
    const world = cityMaps().find((map) => map.id === "ridgeview").build(state);
    const scene = sceneryLayoutForWorld(world);

    const sign = scene.signs.find((item) => item.id === "park");
    expect(sign, "trailhead TRAILS board").toBeTruthy();
    expect(sign.kind).toBe("trailhead");
    expect(sign.text).toBe("TRAILS");

    const parkFences = scene.fences.filter((fence) => fence.id.startsWith("park-"));
    expect(parkFences.length).toBeGreaterThanOrEqual(4);

    // Gate tiles (dirt spine + gym door gap) must stay free of rail paint.
    // Rails are scenery only — never landmarks. The gym gap includes a
    // grass tile above the doormat for a two-post opening; only the
    // doormat and dirt openings need to be walkable.
    const fenceTiles = new Set();
    for (const fence of parkFences) {
      for (const tile of tilesTouchedBy(fence)) {
        fenceTiles.add(`${tile.tx},${tile.ty}`);
      }
    }
    for (const gate of RIDGEVIEW_PARK_ENTRANCE.gate) {
      expect(fenceTiles.has(`${gate.tx},${gate.ty}`), `fence on gate ${gate.tx},${gate.ty}`).toBe(false);
    }
    for (const fence of parkFences) {
      expect(
        (world.landmarks || []).some((mark) => mark.id === fence.id),
        `${fence.id} must stay paint-only`,
      ).toBe(false);
    }

    // West rail keeps a clean gate at the gym door / orange doormat.
    const gym = world.buildings.find((building) => building.id === "gym");
    const gymMat = world.places.find((place) => place.id === "gym");
    expect(gymMat.tx).toBe(gym.door.x + 1);
    expect(gymMat.ty).toBe(gym.door.y);
    expect(fenceTiles.has(`${gymMat.tx},${gymMat.ty}`), "fence on gym doormat").toBe(false);
    expect(fenceTiles.has(`${gym.door.x},${gym.door.y}`), "fence on gym door brick").toBe(false);
    expect(isBlocked(world, gymMat.tx, gymMat.ty), "gym mat walkable").toBe(false);
    expect(canReach(world, homeOrigin(world), gymMat), "reach gym mat").toBe(true);
    // Split west segments (not one solid rail through the door).
    expect(parkFences.some((fence) => fence.id === "park-west-north")).toBe(true);
    expect(parkFences.some((fence) => fence.id === "park-west-south")).toBe(true);

    // East rail hugs the dirt — meadow grass east of the trail stays outside.
    const east = RIDGEVIEW_PARK_ENTRANCE.fences.find((fence) => fence.id === "park-east");
    expect(east.tx).toBeLessThanOrEqual(parkPlace.tx + 2);
    expect(fenceTiles.has(`${parkPlace.tx + 3},${parkPlace.ty}`), "far grass inside fence").toBe(false);

    const mat = world.places.find((place) => place.id === "park");
    expect(isBlocked(world, mat.tx, mat.ty)).toBe(false);
    expect(canReach(world, homeOrigin(world), mat)).toBe(true);

    // Wren stands on an orthogonal neighbor of the mat, never on it.
    const ranger = (world.npcs || []).find((npc) => npc.location === "chat-wren");
    expect(ranger, "trailhead NPC").toBeTruthy();
    expect(`${ranger.tx},${ranger.ty}`).not.toBe(`${mat.tx},${mat.ty}`);
    expect(Math.abs(ranger.tx - mat.tx) + Math.abs(ranger.ty - mat.ty)).toBe(1);
    expect(isBlocked(world, ranger.tx, ranger.ty)).toBe(true);
    // Path onto the mat stays open from the dirt spine east of Wren.
    expect(isBlocked(world, mat.tx + 1, mat.ty)).toBe(false);
    expect(canReach(world, homeOrigin(world), { tx: mat.tx + 1, ty: mat.ty })).toBe(true);
  });

  it("gives Ridgeview track a TRACK sign and an NPC beside the start mat", () => {
    // Same teaching job as the trailhead, without a fence: the oval is
    // already the outline. The park entrance data must stay put.
    const trackPlace = RIDGEVIEW_PLACES.find((place) => place.id === "track");
    expect(trackPlace.tx).toBe(RIDGEVIEW_TRACK_ENTRANCE.mat.tx);
    expect(trackPlace.ty).toBe(RIDGEVIEW_TRACK_ENTRANCE.mat.ty);
    expect(RIDGEVIEW_PARK_ENTRANCE.sign.text).toBe("TRAILS");
    expect(RIDGEVIEW_PARK_ENTRANCE.sign).toEqual({ id: "park", text: "TRAILS", tx: 14, ty: 33 });

    const state = createNewGame({ name: "Ada", gender: "female" });
    const world = cityMaps().find((map) => map.id === "ridgeview").build(state);
    const scene = sceneryLayoutForWorld(world);

    const sign = scene.signs.find((item) => item.kind === "trailhead" && item.id === "track");
    expect(sign, "track TRACK board").toBeTruthy();
    expect(sign.text).toBe("TRACK");
    expect(sign.accent).toBe(RIDGEVIEW_TRACK_ENTRANCE.sign.accent);
    // Board paint stays off the sidewalk column (the mat's tx) so it
    // cannot cover the gold start tile or the walk down to it.
    const signTiles = tilesTouchedBy(sign);
    expect(signTiles.some((tile) => tile.tx === trackPlace.tx)).toBe(false);
    expect(scene.fences.some((fence) => fence.id.startsWith("track"))).toBe(false);

    const mat = world.places.find((place) => place.id === "track");
    expect(world.ground[mat.ty][mat.tx]).toBe("s");
    expect(isBlocked(world, mat.tx, mat.ty)).toBe(false);
    expect(canReach(world, homeOrigin(world), mat)).toBe(true);
    // Approach from town is the sidewalk north of the mat. The step
    // east is the west lane. Neither may be a person.
    expect(isBlocked(world, mat.tx, mat.ty - 1)).toBe(false);
    expect(world.ground[mat.ty][mat.tx + 1]).toBe("k");
    expect(isBlocked(world, mat.tx + 1, mat.ty)).toBe(false);

    const starter = (world.npcs || []).find((npc) => npc.location === "chat-lane");
    expect(starter, "track NPC").toBeTruthy();
    expect(starter.name).toBe("Lane Holt");
    expect(`${starter.tx},${starter.ty}`).not.toBe(`${mat.tx},${mat.ty}`);
    expect(Math.abs(starter.tx - mat.tx) + Math.abs(starter.ty - mat.ty)).toBe(1);
    expect(isBlocked(world, starter.tx, starter.ty)).toBe(true);
    expect(signTiles.some((tile) => tile.tx === starter.tx && tile.ty === starter.ty)).toBe(false);
    // Distinct from Wren, and not standing on her tile.
    const ranger = (world.npcs || []).find((npc) => npc.location === "chat-wren");
    expect(starter.tx).not.toBe(ranger.tx);
    expect(starter.palette).not.toBe(ranger.palette);

    const chat = chatLines("chat-lane");
    expect(chat.speaker).toBe("Lane Holt");
    expect(chat.lines[0]).toBe("Track runs start on that gold mat beside me.");
  });

  it("drops Ridgeview's stray props without cutting the path beside them", () => {
    // The slab, the loose fence, and the kiln sat on lawn ("g"). Lawn is
    // not a path, so the tile stays blocked after the picture is gone.
    // What must stay open is the sidewalk and the road next to them —
    // that is where a save would actually be standing.
    const state = createNewGame({ name: "Ada", gender: "female" });
    const world = cityMaps().find((map) => map.id === "ridgeview").build(state);
    const ids = (world.landmarks || []).map((mark) => mark.id);
    expect(ids.some((id) => id.startsWith("rock-pile"))).toBe(false);
    expect(ids).not.toContain("wood-fence-a");
    expect(ids).not.toContain("kiln-stack");
    expect(ids).toEqual(RIDGEVIEW_LANDMARKS.map((mark) => mark.id));

    const covered = (tx, ty) => (world.landmarks || []).some((mark) => (
      tx >= mark.tx && tx < mark.tx + mark.w && ty >= mark.ty && ty < mark.ty + mark.h
    ));
    const lawn = [
      [46, 24], [47, 25], // rock-pile-a, east sidewalk slab
      [8, 28], [9, 28], // rock-pile-b
      [3, 32], [5, 32], // wood-fence-a
      [58, 26], [60, 27], // kiln-stack
    ];
    for (const [tx, ty] of lawn) {
      expect(covered(tx, ty), `${tx},${ty} still a landmark`).toBe(false);
      expect(world.ground[ty][tx], `${tx},${ty} ground`).toBe("g");
      expect(isBlocked(world, tx, ty), `${tx},${ty} lawn`).toBe(true);
    }

    const origin = homeOrigin(world);
    // Sidewalk just east of the photographed slab, and the east road
    // just south of where the kiln block was.
    for (const [tx, ty] of [[49, 24], [49, 25], [46, 28], [58, 28]]) {
      expect(isBlocked(world, tx, ty), `${tx},${ty} path`).toBe(false);
      expect(canReach(world, origin, { tx, ty }), `${tx},${ty} reach`).toBe(true);
    }
  });
});
