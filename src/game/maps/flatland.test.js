/**
 * flatland.test.js
 * Flatland has to be walkable from the inn: every door, person, and
 * event mat. Roads and sidewalks that stop without a destination fail
 * on purpose. An old save standing in a wall wakes up at the inn.
 * The grid is bigger than 72×66 and still one canvas under 4096px.
 */

import { describe, expect, it } from "vitest";
import { createNewGame, menuFor, perform } from "@/lib/activities";
import { deserialize, serialize } from "@/lib/save";
import {
  buildWorld,
  canReach,
  cityMaps,
  isBlocked,
  mapFrameCount,
  tileOf,
  worldPixelSize,
  COLS,
  ROWS,
  TILE,
} from "@/game/town";
import { buildFlatlandWorld, flatlandHomeSpawn } from "@/game/maps/flatland";
import { networkProblems, sidewalkStubs } from "@/game/maps/layoutEngine";
import {
  FLATLAND_COLS,
  FLATLAND_LANDMARKS,
  FLATLAND_ROWS,
  GRANITE,
  SIXTH,
} from "@/game/maps/layouts/flatlandLayout";
import { auditFlatlandFaces } from "@/game/flatlandArt";
import { OAK_CIRCUIT_NAME, LIMESTONE_HALL_NAME } from "@/lib/flatland";

const EVENT_IDS = [
  "home",
  "grocery",
  "gym",
  "store",
  "clinic",
  "cafe",
  "park",
  "track",
  "mountain",
  "depot",
  "activity",
  "yard",
  "club",
  "taco",
  "trucks",
  "cart",
  "venue",
  "books",
  "kettle",
  "capitol",
  "tower",
  "overlook",
  "spring",
  "bats",
];

function destinationKeys(world) {
  const keys = new Set();
  for (const place of world.places) keys.add(`${place.tx},${place.ty}`);
  for (const building of world.buildings) keys.add(`${building.door.x},${building.door.y}`);
  if (world.activityBoard) {
    keys.add(`${world.activityBoard.mat.tx},${world.activityBoard.mat.ty}`);
    keys.add(`${world.activityBoard.kiosk.tx},${world.activityBoard.kiosk.ty}`);
  }
  for (const sign of world.signs || []) keys.add(`${sign.tx},${sign.ty}`);
  return keys;
}

describe("Flatland map", () => {
  const state = createNewGame({ name: "Ada", gender: "female" });
  const world = buildFlatlandWorld(state);

  it("is larger than the old town and still one canvas under 4096px", () => {
    expect(world.ground[0].length).toBe(FLATLAND_COLS);
    expect(world.ground.length).toBe(FLATLAND_ROWS);
    expect(FLATLAND_COLS).toBeGreaterThan(COLS);
    expect(FLATLAND_ROWS).toBeGreaterThan(ROWS);
    expect(worldPixelSize(world).width).toBe(FLATLAND_COLS * TILE);
    expect(worldPixelSize(world).width).toBeLessThan(4096);
    expect(worldPixelSize(world).height).toBeLessThan(4096);
    expect(mapFrameCount(world)).toBe(1);
    expect(mapFrameCount(buildWorld(state))).toBe(2);
    expect(isBlocked(buildWorld(state), 80, 20)).toBe(true);
    expect(world.ground[20][GRANITE]).toBe("r");
    expect(isBlocked(world, GRANITE, 20)).toBe(false);
  });

  it("keeps a numbered street, Granite Avenue, and the lake", () => {
    expect(world.ground[SIXTH].slice(32, 86).every((cell) => cell === "r")).toBe(true);
    expect(world.ground.map((row) => row[GRANITE]).filter((cell) => cell === "r").length).toBeGreaterThan(40);
    const lake = world.ground[80].slice(40, 70);
    expect(lake.every((cell) => cell === "w" || cell === "r" || cell === "s")).toBe(true);
    expect(lake.some((cell) => cell === "w")).toBe(true);
    expect(lake.some((cell) => cell === "r")).toBe(true);
  });

  it("can reach every door, NPC, and event mat from the inn", () => {
    const home = world.places.find((place) => place.id === "home");
    for (const id of EVENT_IDS) {
      const place = world.places.find((row) => row.id === id);
      expect(place, id).toBeTruthy();
      expect(isBlocked(world, place.tx, place.ty), id).toBe(false);
      expect(canReach(world, home, place), id).toBe(true);
    }
    for (const npc of world.npcs) {
      const open = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => (
        !isBlocked(world, npc.tx + dx, npc.ty + dy)
      ));
      expect(open, npc.id).toBe(true);
      const neighbor = [[0, 1], [0, -1], [1, 0], [-1, 0]]
        .map(([dx, dy]) => ({ tx: npc.tx + dx, ty: npc.ty + dy }))
        .find((tile) => !isBlocked(world, tile.tx, tile.ty));
      expect(canReach(world, home, neighbor), npc.id).toBe(true);
    }
  });

  it("flags road and sidewalk dead ends that do not reach a destination", () => {
    const problems = networkProblems(world.ground, destinationKeys(world));
    expect(problems, JSON.stringify(problems.slice(0, 12))).toEqual([]);
    const matKeys = new Set([
      ...world.places.map((place) => `${place.tx},${place.ty}`),
      ...(world.signs || []).map((sign) => `${sign.tx},${sign.ty}`),
      `${world.activityBoard.mat.tx},${world.activityBoard.mat.ty}`,
    ]);
    expect(sidewalkStubs(world.ground, matKeys)).toEqual([]);
  });

  it("does not run a road or path into a building or landmark", () => {
    const solids = [
      ...world.buildings.map((building) => ({ ...building, tx: building.x, ty: building.y })),
      ...FLATLAND_LANDMARKS,
    ];
    for (const solid of solids) {
      for (let y = solid.ty; y < solid.ty + solid.h; y += 1) {
        for (let x = solid.tx; x < solid.tx + solid.w; x += 1) {
          const code = world.ground[y][x];
          expect(["r", "s", "x", "k"].includes(code), `${solid.id || solid.tx} ${code} at ${x},${y}`).toBe(false);
        }
      }
    }
  });

  it("puts every entrance on a sidewalk or a path, flush with its door", () => {
    for (const building of world.buildings) {
      const mat = world.places.find((place) => place.id === building.id);
      const code = world.ground[mat.ty][mat.tx];
      expect(code === "s" || code === "x", building.id).toBe(true);
      expect(Math.abs(building.door.x - mat.tx) + Math.abs(building.door.y - mat.ty)).toBe(1);
    }
    expect(auditFlatlandFaces(world.buildings, FLATLAND_LANDMARKS)).toEqual([]);
  });

  it("posts the standard track races and the backyard yards", () => {
    const here = { ...state, city: "flatland", mapId: "flatland" };
    const labels = menuFor("track", here).items.map((row) => row.label).join(" ");
    expect(labels).toMatch(/Brick City 5K/);
    expect(labels).toMatch(/Community 10K/);
    expect(labels).toMatch(/Brick City Half/);
    expect(labels).toMatch(/Brick City Marathon/);
    const yard = menuFor("yard", here).items.map((row) => row.label).join(" ");
    expect(yard).toMatch(/Big's Backyard/);
    expect(yard).toMatch(/BPN Go One More/);
    expect(yard).toMatch(/Storm City Backyard/);
    expect(yard).toMatch(/Practice/);
    expect(menuFor("store", here).title).toBe(OAK_CIRCUIT_NAME);
    expect(menuFor("store", here).items.map((row) => row.label).join(" ")).toMatch(/Shop shoes/);
    const grocery = menuFor("grocery", here);
    expect(grocery.title).toBe(LIMESTONE_HALL_NAME);
    expect(grocery.intro).toMatch(/tortillas/);
    expect(grocery.intro).toMatch(/brisket/);
    expect(grocery.intro).toMatch(/Hatch chile/);
    expect(grocery.items.map((row) => row.action.id)).toEqual(["meal", "snack", "gel", "bpn-gel"]);
    expect(menuFor("club", here).testId).toBe("run-club-menu");
    expect(menuFor("taco", here).title).toBe("Clay Oven");
  });

  it("keeps the shelf line when Flatland is the town that stocked it", () => {
    const stocked = createNewGame({ name: "Ada", gender: "female" });
    stocked.city = "flatland";
    stocked.mapId = "flatland";
    stocked.citiesReached = ["brick-city", "ridgeview", "lakeport", "mesa-verde-flats", "flatland"];
    expect(menuFor("store", stocked).intro).toMatch(/Flatland/);
    expect(menuFor("store", stocked).intro).toMatch(/NEW/);
  });

  it("sells a taco without replacing the grocery", () => {
    const here = { ...state, city: "flatland", mapId: "flatland", coins: 20 };
    const bought = perform(here, { type: "flatland-taco" });
    expect(bought.ok).toBe(true);
    expect(bought.state.coins).toBe(12);
    expect(bought.state.condition.nutrition).toBeGreaterThan(here.condition.nutrition);
  });

  it("moves an old Flatland save off a wall and onto the inn", () => {
    expect(isBlocked(world, 5, 9)).toBe(true);
    const old = createNewGame({ name: "Ada", gender: "female" });
    old.city = "flatland";
    old.mapId = "flatland";
    old.position = { x: (5 + 0.5) * TILE, y: (9 + 0.5) * TILE, facing: "up" };
    old.progress.bigsBackyardFinished = true;
    old.progress.bpnGoOneMoreFinished = false;
    old.progress.stormCityBackyardFinished = true;
    const loaded = deserialize(serialize(old));
    expect(loaded.version).toBe(1);
    expect(loaded.progress.bigsBackyardFinished).toBe(true);
    expect(loaded.progress.bpnGoOneMoreFinished).toBe(false);
    expect(loaded.progress.stormCityBackyardFinished).toBe(true);
    const inn = flatlandHomeSpawn();
    expect(loaded.position.x).toBe(inn.x);
    expect(loaded.position.y).toBe(inn.y);
    const stood = tileOf(loaded.position.x, loaded.position.y);
    expect(isBlocked(world, stood.tx, stood.ty)).toBe(false);

    const walking = createNewGame({ name: "Ada", gender: "female" });
    walking.city = "flatland";
    walking.mapId = "flatland";
    walking.position = { x: (GRANITE + 0.5) * TILE, y: (20 + 0.5) * TILE, facing: "down" };
    const kept = deserialize(serialize(walking));
    expect(kept.position.x).toBe(walking.position.x);
    expect(kept.position.y).toBe(walking.position.y);
    expect(kept.position.facing).toBe("down");
  });

  it("is in the built city list", () => {
    expect(cityMaps().some((map) => map.id === "flatland")).toBe(true);
  });
});
