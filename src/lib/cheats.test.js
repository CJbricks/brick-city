/**
 * cheats.test.js
 * Nick Names codes: each known code, unknown input, and case/whitespace
 * handling. These call the same applyCheatCode the pause menu uses.
 * PASSPORT stamps citiesReached (the existing save list) and must not
 * invent a new field or mark the race gates finished.
 */

import { describe, expect, it } from "vitest";
import { createNewGame, menuFor } from "@/lib/activities";
import {
  citiesReached,
  CITY_UNLOCK_ORDER,
  isUnlocked,
  SHOES,
} from "@/lib/catalog";
import {
  applyCheatCode,
  GIMME05_LEVELS,
  normalizeCheatCode,
  UNKNOWN_CHEAT_MESSAGE,
} from "@/lib/cheats";
import { deserialize, serialize } from "@/lib/save";
import { SICKNESS_DURATION_DAYS, isSick } from "@/lib/sickness";
import { applyEnterRoad, applyFastTravel } from "@/lib/travelActions";
import {
  flatlandRoadOpen,
  lakeportRoadOpen,
  ridgeviewRoadOpen,
  ROAD_BRICK_RIDGEVIEW,
} from "@/lib/travel";
import { levelFromXp, xpToReachLevel } from "@/lib/xp";

function fresh() {
  return createNewGame({ name: "Ada", gender: "female" });
}

describe("normalizeCheatCode", () => {
  it("trims whitespace and uppercases", () => {
    expect(normalizeCheatCode("  gimme05 ")).toBe("GIMME05");
    expect(normalizeCheatCode("ShAmAn")).toBe("SHAMAN");
  });
});

describe("applyCheatCode", () => {
  it("returns Nothing happened for an unknown code and leaves state alone", () => {
    const state = fresh();
    const xpBefore = state.xp.overall;
    const result = applyCheatCode(state, "not-a-real-code");
    expect(result.known).toBe(false);
    expect(result.message).toBe(UNKNOWN_CHEAT_MESSAGE);
    expect(result.state).toBe(state);
    expect(state.xp.overall).toBe(xpBefore);
  });

  it("matches codes case-insensitively with trimmed whitespace", () => {
    const state = fresh();
    const result = applyCheatCode(state, "  gImMe05\t");
    expect(result.known).toBe(true);
    expect(levelFromXp(result.state.xp.overall)).toBe(1 + GIMME05_LEVELS);
    expect(result.message).toMatch(/You gained 5 levels!/i);
  });

  it("GIMME05 grants five overall levels via the XP curve", () => {
    const state = fresh();
    expect(levelFromXp(state.xp.overall)).toBe(1);
    const result = applyCheatCode(state, "GIMME05");
    const target = 1 + GIMME05_LEVELS;
    expect(result.known).toBe(true);
    expect(levelFromXp(result.state.xp.overall)).toBe(target);
    expect(result.state.xp.overall).toBe(xpToReachLevel(target));
    expect(result.state.calendar.weekXp.overall).toBe(xpToReachLevel(target));
    expect(result.message).toMatch(/You gained 5 levels!/);
    expect(result.message).toMatch(/You reached level 6/);
    // Original save is untouched (structuredClone).
    expect(state.xp.overall).toBe(0);
  });

  it("GIMME05 from mid-level still lands on current + 5", () => {
    const state = fresh();
    // Level 3 with a little progress into 4.
    state.xp.overall = xpToReachLevel(3) + 5;
    expect(levelFromXp(state.xp.overall)).toBe(3);
    const result = applyCheatCode(state, "GIMME05");
    expect(levelFromXp(result.state.xp.overall)).toBe(8);
    expect(result.state.xp.overall).toBe(xpToReachLevel(8));
    expect(result.message).toMatch(/You gained 5 levels!/);
    expect(result.message).toMatch(/You reached level 8/);
  });

  it("GIMME05 posts unlock notices when gated content opens", () => {
    const state = fresh();
    // Level 2 → 7. TenK also needs a finished 5K.
    state.xp.overall = xpToReachLevel(2);
    state.progress.fiveKFinished = true;
    expect(levelFromXp(state.xp.overall)).toBe(2);
    const result = applyCheatCode(state, "GIMME05");
    expect(levelFromXp(result.state.xp.overall)).toBe(7);
    expect(result.message).toMatch(/Community 10K is open/);
  });

  it("SICKONE sets the same sickness state a natural wake event would", () => {
    const state = fresh();
    state.calendar.day = 20;
    const peakBefore = state.condition.peak;
    const result = applyCheatCode(state, "SICKONE");
    expect(result.known).toBe(true);
    expect(isSick(result.state)).toBe(true);
    expect(result.state.condition.sickness).toEqual({
      daysLeft: SICKNESS_DURATION_DAYS,
      note: "Rest until it passes, or see the clinic.",
    });
    expect(result.state.calendar.lastIllnessDay).toBe(20);
    // Instant sick has no Peak penalty; that only hits on recovery.
    expect(result.state.condition.peak).toBe(peakBefore);
    expect(result.message).toMatch(/sick/i);
  });

  it("SHAMAN clears sickness and injury with no Peak loss and no coin cost", () => {
    const state = fresh();
    state.coins = 100;
    state.condition.peak = 40;
    state.condition.sickness = {
      daysLeft: 2,
      note: "Rest until it passes, or see the clinic.",
    };
    state.condition.injury = {
      id: "blister",
      name: "Blister",
      daysLeft: 2,
      note: "Ease off speed work.",
    };
    state.condition.sore = true;

    const result = applyCheatCode(state, "SHAMAN");
    expect(result.known).toBe(true);
    expect(result.state.condition.sickness).toBeNull();
    expect(result.state.condition.injury).toBeNull();
    expect(result.state.condition.sore).toBe(false);
    expect(result.state.condition.peak).toBe(40);
    expect(result.state.coins).toBe(100);
    expect(result.message).toMatch(/clears|gone|shaman/i);
  });

  it("matches PASSPORT with the same trim and case rules as the other codes", () => {
    const state = fresh();
    const result = applyCheatCode(state, "  passPort\n");
    expect(result.known).toBe(true);
    expect(citiesReached(result.state)).toEqual(CITY_UNLOCK_ORDER);
    expect(result.message).toMatch(/passport is stamped/i);
    expect(state.citiesReached).toEqual(["brick-city"]);
  });

  it("PASSPORT opens every city for travel and the shelf without finishing races", () => {
    const state = fresh();
    const result = applyCheatCode(state, "PASSPORT");
    expect(result.known).toBe(true);
    expect(result.state.version).toBe(1);
    expect(result.state.citiesReached).toEqual(CITY_UNLOCK_ORDER);
    expect(result.state.progress.halfFinished).toBe(false);
    expect(result.state.progress.marathonFinished).toBe(false);
    expect(result.state.progress.ridge50kFinished).toBe(false);
    expect(result.state.progress.ridge100kFinished).toBe(false);
    expect(result.state.progress.ridge100mFinished).toBe(false);
    expect(result.state.progress.ridge200mFinished).toBe(false);

    expect(ridgeviewRoadOpen(result.state)).toBe(true);
    expect(flatlandRoadOpen(result.state)).toBe(true);
    expect(lakeportRoadOpen(result.state)).toBe(true);
    expect(isUnlocked(SHOES["nike-acg-summit"], result.state)).toBe(true);

    const menu = menuFor("depot", result.state);
    const road = menu.items.find((row) => row.action?.type === "enter-road");
    expect(road.disabled).toBe(false);
    expect(road.label).toMatch(/Ridgeview/);
    const buses = menu.items
      .filter((row) => row.action?.type === "fast-travel")
      .map((row) => row.action.id);
    expect(buses).toEqual(["ridgeview", "flatland", "lakeport"]);

    const walked = applyEnterRoad(result.state, ROAD_BRICK_RIDGEVIEW);
    expect(walked.ok).toBe(true);
    expect(walked.state.mapId).toBe(ROAD_BRICK_RIDGEVIEW);

    const bus = applyFastTravel(result.state, "flatland");
    expect(bus.ok).toBe(true);
    expect(bus.state.city).toBe("flatland");
    expect(bus.state.mapId).toBe("flatland");
    expect(applyFastTravel(result.state, "summit-hollow").ok).toBe(false);
    const lakeBus = applyFastTravel(result.state, "lakeport");
    expect(lakeBus.ok).toBe(true);
    expect(lakeBus.state.city).toBe("lakeport");
    expect(lakeBus.state.mapId).toBe("lakeport");
    expect(lakeBus.state.progress.lakeportVisited).toBe(true);
    expect(result.state.progress.lantern10kFinished).toBe(false);

    expect(result.message).toMatch(/Ridgeview/);
    expect(result.message).toMatch(/Flatland/);
    expect(result.message).toMatch(/Lakeport/);
    expect(result.message).toMatch(/Mesa Verde Flats/);
    expect(result.message).toMatch(/Summit Hollow/);
    expect(result.message).toMatch(/not on the map yet/);
    expect(result.message).toMatch(/NEW/);
  });

  it("PASSPORT persists on the existing citiesReached field through a save round trip", () => {
    const result = applyCheatCode(fresh(), "PASSPORT");
    const loaded = deserialize(serialize(result.state));
    expect(loaded.version).toBe(1);
    expect(loaded.citiesReached).toEqual(CITY_UNLOCK_ORDER);
    expect(ridgeviewRoadOpen(loaded)).toBe(true);
    expect(flatlandRoadOpen(loaded)).toBe(true);
    expect(loaded.progress.halfFinished).toBe(false);
    expect(loaded.progress.ridge200mFinished).toBe(false);
    expect(isUnlocked(SHOES["nike-acg-summit"], loaded)).toBe(true);
  });

  it("leaves an old save locked when citiesReached is missing", () => {
    const legacy = fresh();
    delete legacy.citiesReached;
    const loaded = deserialize(serialize(legacy));
    expect(loaded.version).toBe(1);
    expect(loaded.citiesReached).toEqual(["brick-city"]);
    expect(ridgeviewRoadOpen(loaded)).toBe(false);
    expect(flatlandRoadOpen(loaded)).toBe(false);
    expect(isUnlocked(SHOES["nike-acg-summit"], loaded)).toBe(false);

    const stamped = applyCheatCode(legacy, "PASSPORT");
    expect(legacy.citiesReached).toBeUndefined();
    expect(citiesReached(stamped.state)).toEqual(CITY_UNLOCK_ORDER);
  });

  it("says every city is already open when the list already names the last town", () => {
    const state = fresh();
    state.citiesReached = ["summit-hollow"];
    const result = applyCheatCode(state, "PASSPORT");
    expect(result.known).toBe(true);
    expect(result.message).toMatch(/already open/i);
    expect(result.state.citiesReached).toEqual(CITY_UNLOCK_ORDER);
    expect(result.state.progress.marathonFinished).toBe(false);
  });
});
