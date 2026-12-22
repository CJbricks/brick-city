/**
 * art.sprites.test.js
 * The runner pictures are letter rows, not PNGs. These tests read those
 * rows so a broken outline, a missing eye, or a pack that slid off the
 * jacket shows up without opening a browser.
 */

import { describe, expect, it } from "vitest";
import {
  PALETTES,
  RUNNER_H,
  RUNNER_W,
  npcLook,
  runnerFrameRows,
  runnerPalette,
} from "@/game/art";
import { BRAND_OUTFITS } from "@/game/brandColors";
import { contactShadowRects, npcStyleFor } from "@/game/artPolish";
import { SAVE_KEY } from "@/lib/constants";

const POSES = ["down", "up", "side"];

function filled(ch) {
  return ch && ch !== ".";
}

function neighbors(rows, x, y) {
  let n = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const line = rows[y + dy];
      if (line && filled(line[x + dx])) n += 1;
    }
  }
  return n;
}

describe("runner frames", () => {
  it("keeps every walk frame 32 by 40 with a dark outline", () => {
    for (const gender of ["male", "female"]) {
      for (const pose of POSES) {
        for (let frame = 0; frame < 4; frame += 1) {
          const rows = runnerFrameRows(pose, frame, gender, PALETTES[gender]);
          expect(rows).toHaveLength(RUNNER_H);
          expect(rows.every((line) => line.length === RUNNER_W)).toBe(true);
          expect(rows.join("")).toContain("o");
          expect(rows.join("")).toMatch(/[kK]/);
        }
      }
    }
  });

  it("holds the idle pose on frames 0 and 2, and steps on 1 and 3", () => {
    for (const pose of POSES) {
      const idle = runnerFrameRows(pose, 0, "male", PALETTES.male);
      expect(runnerFrameRows(pose, 2, "male", PALETTES.male)).toEqual(idle);
      expect(runnerFrameRows(pose, 1, "male", PALETTES.male)).not.toEqual(idle);
      expect(runnerFrameRows(pose, 3, "male", PALETTES.male)).not.toEqual(idle);
      expect(runnerFrameRows(pose, 1, "male", PALETTES.male)).not.toEqual(
        runnerFrameRows(pose, 3, "male", PALETTES.male),
      );
    }
  });

  it("keeps eyes on the front and the side, and a pack on the back", () => {
    const down = runnerFrameRows("down", 0, "male", PALETTES.male).join("");
    const side = runnerFrameRows("side", 0, "female", PALETTES.female).join("");
    const up = runnerFrameRows("up", 0, "male", PALETTES.male).join("");
    expect(down).toContain("w");
    expect(down).toContain("e");
    expect(side).toContain("e");
    expect(up).toContain("A");
    expect(up).toContain("H");
  });

  it("does not leave a filled pixel with no neighbor", () => {
    for (const pose of POSES) {
      const rows = runnerFrameRows(pose, 0, "female", PALETTES.female);
      rows.forEach((line, y) => {
        [...line].forEach((ch, x) => {
          if (!filled(ch)) return;
          expect(neighbors(rows, x, y), `${pose} ${x},${y} ${ch}`).toBeGreaterThan(0);
        });
      });
    }
  });

  it("plants the idle shoes on the same row", () => {
    const rows = runnerFrameRows("down", 0, "male", PALETTES.male);
    const shoeRows = rows
      .map((line, y) => (line.includes("k") ? y : -1))
      .filter((y) => y >= 0);
    expect(Math.max(...shoeRows)).toBeGreaterThan(30);
    expect(rows[RUNNER_H - 1].includes("k")).toBe(false);
  });
});

describe("sponsor outfits and gear", () => {
  it("still paints a shoe sponsor onto the same letters", () => {
    const nike = runnerPalette("male", "nike");
    expect(nike.cap).toBe(BRAND_OUTFITS.nike.cap);
    const rows = runnerFrameRows("down", 0, "male", nike).join("");
    expect(rows).toContain("C");
    expect(rows).toContain("T");
    expect(rows).toContain("A");
  });

  it("still tints a vest without dropping the outline", () => {
    const pal = runnerPalette("female", "nike", { carry: "#0057b8", carryKind: "vest" });
    const rows = runnerFrameRows("down", 0, "female", pal).join("");
    expect(rows).toContain("v");
    expect(rows).toContain("o");
  });
});

describe("npc looks", () => {
  it("keeps one id on one hat and gear, and restamps hats inside an outline", () => {
    expect(npcLook({ id: "willa", gender: "female", palette: "ivory" }).npcStyle).toEqual(npcStyleFor("willa"));
    const beanie = runnerFrameRows("down", 0, "male", {
      ...PALETTES.rival,
      npcStyle: { hat: "beanie", gear: "none" },
    }).join("");
    expect(beanie).toContain("H");
    expect(beanie).toContain("N");
    expect(beanie).not.toContain("B");

    const visor = runnerFrameRows("down", 0, "male", {
      ...PALETTES.rival,
      npcStyle: { hat: "visor", gear: "bib" },
    }).join("");
    expect(visor).toContain("B");
    expect(visor).toContain("P");

    const pack = runnerFrameRows("up", 0, "male", {
      ...PALETTES.rival,
      npcStyle: { hat: "headband", gear: "pack" },
    }).join("");
    expect(pack).toContain("A");
    expect(pack).toContain("R");
  });
});

describe("contact shadow", () => {
  it("returns whole-pixel bands under the feet", () => {
    const bands = contactShadowRects(40.4, 80.6);
    expect(bands).toHaveLength(2);
    for (const band of bands) {
      expect(Number.isInteger(band.x)).toBe(true);
      expect(Number.isInteger(band.y)).toBe(true);
      expect(Number.isInteger(band.w)).toBe(true);
      expect(Number.isInteger(band.h)).toBe(true);
      expect(band.w).toBeGreaterThan(band.h);
    }
    expect(bands[1].w).toBeLessThan(bands[0].w);
  });
});

describe("save key", () => {
  it("does not rename the save slot", () => {
    expect(SAVE_KEY).toBe("brick-city-save-v1");
  });
});
