/**
 * artPolish.test.js
 * The new paint is mostly pixels, so these tests check the rules that
 * pixels have to follow: asphalt stays bare, a door threshold stays
 * flush, a pennant tip moves by one pixel, and an NPC style is stable.
 */

import { describe, expect, it } from "vitest";
import { compositionFor } from "@/game/buildingKit";
import { ambientStringLights, feltPennantAnchors, renderWorld } from "@/game/art";
import { cityMaps, TILE } from "@/game/town";
import { createNewGame } from "@/lib/activities";
import {
  AMBIENT_MS,
  DEPTH_COLORS,
  KIT_PENNANT_OFFSET,
  ambientFrame,
  applyNpcStyle,
  baseEdgeRects,
  depthPaintList,
  eaveShadowRect,
  feltPennantBody,
  feltPennantFly,
  groundEdgeBands,
  npcStyleFor,
  pennantClearsOpenings,
  pennantHitsAsphalt,
  swayOffset,
  waterGlints,
} from "@/game/artPolish";

const TOWNS = ["brick-city", "ridgeview", "flatland", "lakeport"];

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function sampleRows() {
  const line = (body) => body.padEnd(32, ".").slice(0, 32);
  return [
    line("ooCCCCCCPPPPCCCo"),
    line("oBBBBBBBBBBBBBBBo"),
    line("osssssssssssssssso"),
    line("oTTTTTRRRRRRTTTTTo"),
    line("oTTTTTTTTTTTTTTTTo"),
    line("oooooooooooooooooooooooooooooooo"),
  ];
}

describe("town paint", () => {
  it("draws each town without throwing", () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext() {
        return {
          imageSmoothingEnabled: false,
          fillStyle: "",
          fillRect() {},
        };
      },
    };
    globalThis.document = { createElement: () => canvas };
    const state = createNewGame({ name: "Ada", gender: "female" });
    for (const map of cityMaps().filter((item) => TOWNS.includes(item.id))) {
      state.mapId = map.id;
      expect(() => renderWorld(state, 0)).not.toThrow();
      expect(() => renderWorld(state, 1)).not.toThrow();
    }
  });
});

describe("building depth", () => {
  it("puts the eave shadow on the lip under the roof", () => {
    const roof = compositionFor("home").roof;
    const eave = eaveShadowRect(roof);
    expect(eave.y).toBe(roof.y + roof.h);
    expect(eave.h).toBeGreaterThan(1);
  });

  it("keeps the threshold flush with the door and inside the footprint", () => {
    const home = compositionFor("home");
    const painted = depthPaintList(home, "wood");
    const step = painted.find((rect) => rect.color === DEPTH_COLORS.wood);
    expect(step).toMatchObject({ x: home.door.x, w: home.door.w });
    expect(step.y + step.h).toBe(home.door.y + home.door.h);
    expect(painted.every((rect) => rect.x >= 0 && rect.y >= 0)).toBe(true);

    const store = compositionFor("store");
    const north = depthPaintList(store, "wood").find((rect) => rect.color === DEPTH_COLORS.wood);
    expect(north.y).toBe(store.door.y);
    expect(north.x).toBe(store.door.x);
    expect(north.w).toBe(store.door.w);
  });

  it("does not stripe the base shadow across the door", () => {
    const home = compositionFor("home");
    for (const band of baseEdgeRects(home)) {
      expect(overlaps(band, home.door)).toBe(false);
    }
  });
});

describe("ground edges", () => {
  it("never decorates asphalt, and shades sidewalk only off the road", () => {
    expect(groundEdgeBands("r", { n: "g", s: "s", e: "s", w: "g" })).toEqual([]);
    expect(groundEdgeBands("x", { n: "g" })).toEqual([]);
    expect(groundEdgeBands("s", { n: "r", s: "r", e: "r", w: "r" })).toEqual([]);
    const walk = groundEdgeBands("s", { n: "g" });
    expect(walk.some((band) => band.kind === "sidewalk")).toBe(true);
    expect(walk.every((band) => band.w >= 2 && band.h >= 2)).toBe(true);
  });

  it("feathers grass against a trail and foams a water edge", () => {
    const feather = groundEdgeBands("g", { e: "d" });
    expect(feather.some((band) => band.kind === "feather")).toBe(true);
    const shore = groundEdgeBands("w", { n: "g" });
    expect(shore.some((band) => band.kind === "foam")).toBe(true);
    expect(shore.some((band) => band.kind === "bank")).toBe(true);
    expect(shore.every((band) => band.h >= 2 || band.w >= 2)).toBe(true);
  });
});

describe("felt pennants", () => {
  const palette = { field: "#0A2240", trim: "#F3EDE1", accent: "#922C48", stitch: "#CFC393", tassel: "#9A825C", ink: "#F3EDE1" };

  it("keeps the hoist still and moves the fly by one pixel", () => {
    const options = { w: 24, h: 14, palette, text: "BAY" };
    const body = feltPennantBody(8, 20, options);
    const fly0 = feltPennantFly(8, 20, { ...options, frame: 0 });
    const fly1 = feltPennantFly(8, 20, { ...options, frame: 1 });
    const flyStill = feltPennantFly(8, 20, { ...options, frame: 1, reduced: true });
    const tip = (rects) => Math.max(...rects.map((rect) => rect.x + rect.w));
    expect(tip(fly1) - tip(fly0)).toBe(1);
    expect(flyStill.map((rect) => rect.x)).toEqual(fly0.map((rect) => rect.x));
    const spine = body.find((rect) => rect.w === 3 && rect.h === 14);
    expect(spine.x).toBe(9);
    for (const rect of [...body, ...fly1]) {
      expect(Number.isInteger(rect.x)).toBe(true);
      expect(Number.isInteger(rect.y)).toBe(true);
      expect(Number.isInteger(rect.w)).toBe(true);
      expect(Number.isInteger(rect.h)).toBe(true);
    }
    expect(body.some((rect) => rect.color === palette.accent)).toBe(true);
    expect(body.some((rect) => rect.color === palette.stitch)).toBe(true);
  });

  it("hangs kit pennants off the doors and windows", () => {
    for (const [id, spot] of Object.entries(KIT_PENNANT_OFFSET)) {
      const comp = compositionFor(id);
      expect(pennantClearsOpenings({ ...spot, w: 24, h: 14 }, comp.door, comp.windows), id).toBe(true);
    }
  });

  it("places pennants in every town without touching asphalt", () => {
    const state = createNewGame({ name: "Ada", gender: "female" });
    const maps = cityMaps().filter((map) => TOWNS.includes(map.id));
    expect(maps.map((map) => map.id).sort()).toEqual([...TOWNS].sort());
    for (const map of maps) {
      const world = map.build(state);
      const anchors = feltPennantAnchors(world, state);
      expect(anchors.length, map.id).toBeGreaterThanOrEqual(4);
      for (const anchor of anchors) {
        expect(pennantHitsAsphalt(world.ground, anchor), `${map.id} ${anchor.text}`).toBe(false);
      }
      for (const bulb of ambientStringLights(world)) {
        const tx = Math.floor(bulb.x / TILE);
        const ty = Math.floor(bulb.y / TILE);
        expect(world.ground[ty]?.[tx], `${map.id} bulb`).not.toBe("r");
        expect(Number.isInteger(bulb.x)).toBe(true);
        expect(Number.isInteger(bulb.y)).toBe(true);
      }
    }
  });
});

describe("ambient motion", () => {
  it("stays on frame 0 when motion is reduced, and snaps glints inside the tile", () => {
    expect(ambientFrame(AMBIENT_MS * 3, true)).toBe(0);
    expect(ambientFrame(AMBIENT_MS, false)).toBe(1);
    expect(swayOffset(1, true)).toBe(0);
    expect(swayOffset(1, false)).toBe(1);
    for (const frame of [0, 1]) {
      for (const glint of waterGlints(frame)) {
        expect(Number.isInteger(glint.x)).toBe(true);
        expect(Number.isInteger(glint.y)).toBe(true);
        expect(glint.x).toBeGreaterThanOrEqual(0);
        expect(glint.y).toBeGreaterThanOrEqual(0);
        expect(glint.x + glint.w).toBeLessThanOrEqual(32);
        expect(glint.y + glint.h).toBeLessThanOrEqual(32);
        expect(glint.w).toBeGreaterThan(1);
      }
    }
  });
});

describe("npc silhouettes", () => {
  it("keeps a plain cap unchanged and varies hats, bibs, and packs", () => {
    const rows = sampleRows();
    expect(applyNpcStyle(rows, { hat: "cap", gear: "none" }, "down")).toEqual(rows);

    const beanie = applyNpcStyle(rows, { hat: "beanie", gear: "none" }, "down");
    expect(beanie.join("")).toContain("H");
    expect(beanie.join("")).toContain("N");
    expect(beanie.join("")).toContain("o");
    expect(beanie.every((line) => line.length === 32)).toBe(true);

    const band = applyNpcStyle(rows, { hat: "headband", gear: "none" }, "down");
    expect(band.join("")).toContain("R");

    const bib = applyNpcStyle(rows, { hat: "cap", gear: "bib" }, "down");
    expect(bib.join("")).toContain("P");
    expect(bib.join("")).toContain("o");

    const pack = applyNpcStyle(rows, { hat: "cap", gear: "pack" }, "up");
    expect(pack.join("")).toContain("d");
    expect(pack.join("")).toContain("o");

    const jacket = applyNpcStyle(rows, { hat: "cap", gear: "jacket" }, "down");
    expect(jacket.join("")).toContain("N");

    expect(npcStyleFor("willa")).toEqual(npcStyleFor("willa"));
    const hats = new Set(
      ["willa", "huett", "cleo", "ada", "dylan", "pax", "nina", "teo"].map((id) => npcStyleFor(id).hat),
    );
    expect(hats.size).toBeGreaterThan(1);
  });
});
