/**
 * lakeport.test.js
 * Lakeport has to be walkable from the inn: every door, person, and
 * event mat. The grid is bigger than 72×66, and a tile past column 71
 * is real ground here. Brick City stays the old size.
 */

import { describe, expect, it } from "vitest";
import { createNewGame, menuFor } from "@/lib/activities";
import { buildWorld, canReach, cityMaps, isBlocked, mapFrameCount, worldPixelSize, COLS, ROWS, TILE } from "@/game/town";
import { buildLakeportWorld } from "@/game/maps/lakeport";
import { LAKEPORT_COLS, LAKEPORT_ROWS } from "@/game/maps/layouts/lakeportLayout";
import { compositionFor, LAKEPORT_STORE_FACE, rectInsideFootprint } from "@/game/buildingKit";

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
  "bookshop",
  "bakery",
  "milliner",
  "lobby",
  "subway",
  "pub",
  "boathouse",
  "overlook",
  "library",
  "hall",
];

describe("Lakeport map", () => {
  const state = createNewGame({ name: "Ada", gender: "female" });
  const world = buildLakeportWorld(state);

  it("is larger than the other towns and still one canvas under 4096px", () => {
    expect(world.ground[0].length).toBe(LAKEPORT_COLS);
    expect(world.ground.length).toBe(LAKEPORT_ROWS);
    expect(LAKEPORT_COLS).toBeGreaterThan(COLS);
    expect(LAKEPORT_ROWS).toBeGreaterThan(ROWS);
    expect(worldPixelSize(world).width).toBe(LAKEPORT_COLS * TILE);
    expect(worldPixelSize(world).width).toBeLessThan(4096);
    expect(worldPixelSize(world).height).toBeLessThan(4096);
    expect(mapFrameCount(world)).toBe(1);
    expect(mapFrameCount(buildWorld(state))).toBe(2);
    expect(isBlocked(buildWorld(state), 78, 12)).toBe(true);
    expect(world.ground[12][78]).toBe("r");
    expect(isBlocked(world, 78, 12)).toBe(false);
  });

  it("can reach every door, NPC, and event mat from the inn", () => {
    const home = world.places.find((place) => place.id === "home");
    for (const id of EVENT_IDS) {
      const place = world.places.find((row) => row.id === id);
      expect(place, id).toBeTruthy();
      expect(canReach(world, home, place), id).toBe(true);
    }
    for (const npc of world.npcs) {
      const open = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => (
        !isBlocked(world, npc.tx + dx, npc.ty + dy)
      ));
      expect(open, npc.id).toBe(true);
      expect(canReach(world, home, { tx: npc.tx + 0, ty: npc.ty }), npc.id).toBe(false);
      const neighbor = [[0, 1], [0, -1], [1, 0], [-1, 0]]
        .map(([dx, dy]) => ({ tx: npc.tx + dx, ty: npc.ty + dy }))
        .find((tile) => !isBlocked(world, tile.tx, tile.ty));
      expect(canReach(world, home, neighbor), npc.id).toBe(true);
    }
  });

  it("keeps the river on the north and a long east-west shopping street", () => {
    expect(world.ground[5].slice(10, 40).every((cell) => cell === "w")).toBe(true);
    expect(world.ground[46].slice(4, 70).every((cell) => cell === "r")).toBe(true);
    expect(world.ground[56].slice(4, 70).every((cell) => cell === "r")).toBe(true);
  });

  it("ends avenues on a cross street instead of in the grass", () => {
    // Lantern still reaches the dome (column 78) and stops on the spur.
    expect(world.ground[12][78]).toBe("r");
    expect(world.ground[12][79]).toBe("r");
    expect(world.ground[12][80]).not.toBe("r");
    // Stoop, the park road, and Birch used to stop on these grass tiles.
    expect(world.ground[22][69]).toBe("r");
    expect(world.ground[22][74]).not.toBe("r");
    expect(world.ground[72][20]).toBe("r");
    expect(world.ground[72][81]).toBe("r");
    expect(world.ground[72][4]).not.toBe("r");
    expect(world.ground[72][82]).not.toBe("r");
    expect(world.ground[93][20]).toBe("r");
    expect(world.ground[94][20]).toBe("x");
    expect(world.ground[96][20]).not.toBe("r");
  });

  it("posts the full race card plus Lakeport's own events on the oval", () => {
    const here = { ...state, city: "lakeport", mapId: "lakeport" };
    const menu = menuFor("track", here);
    const labels = menu.items.map((row) => row.label).join(" ");
    expect(labels).toMatch(/Brick City 5K/);
    expect(labels).toMatch(/Community 10K/);
    expect(labels).toMatch(/Brick City Half/);
    expect(labels).toMatch(/Brick City Marathon/);
    expect(labels).toMatch(/Lantern 10K/);
    expect(labels).toMatch(/Bay Half/);
    expect(labels).toMatch(/Lakefront Marathon/);
    expect(labels).toMatch(/Banner Qualifier/);
    expect(labels).toMatch(/Necklace 5K/);
    expect(labels).toMatch(/Dome Hill Mile/);
    expect(menuFor("park", here).items.map((row) => row.label).join(" ")).toMatch(/Park/);
    expect(menuFor("yard", here).items.map((row) => row.label).join(" ")).toMatch(/Backyard/);
    expect(menuFor("store", here).title).toBe("The Brass Stoop");
  });

  it("keeps the Brass Stoop face inside the store footprint", () => {
    const store = compositionFor("store");
    for (const [name, rect] of Object.entries(LAKEPORT_STORE_FACE)) {
      expect(rectInsideFootprint(rect, store.tilesW, store.tilesH, 4), name).toBe(true);
    }
  });

  it("is in the built city list", () => {
    expect(cityMaps().some((map) => map.id === "lakeport")).toBe(true);
  });
});
