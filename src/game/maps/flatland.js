/**
 * flatland.js
 * Flatland town map. The street grid lives in layouts/flatlandLayout.js.
 * This file only turns that data into a world the walker can build.
 *
 * The inn mat is the spawn. An old save whose tile is now a wall is
 * moved here on load. See safePlayerPosition in town.js.
 *
 * See "Flatland" in docs/NOTES.md.
 */

import { CITIES } from "@/lib/constants";
import { assembleWorld, spawnAt } from "@/game/maps/shared";
import { applyLayout } from "@/game/maps/layoutEngine";
import {
  FLATLAND_ACTIVITY_BOARD,
  FLATLAND_BUILDINGS,
  FLATLAND_LANDMARKS,
  FLATLAND_LAYOUT,
  FLATLAND_NPCS,
  FLATLAND_PLACES,
  FLATLAND_SIGNS,
  FLATLAND_TRACK_SIGNS,
} from "@/game/maps/layouts/flatlandLayout";

export const FLATLAND_INFO = CITIES.flatland;

export {
  FLATLAND_BUILDINGS,
  FLATLAND_LANDMARKS,
  FLATLAND_PLACES,
  FLATLAND_SIGNS,
};

export function buildFlatlandWorld() {
  const ground = applyLayout(FLATLAND_LAYOUT);
  return assembleWorld({
    id: "flatland",
    info: FLATLAND_INFO,
    ground,
    buildings: FLATLAND_BUILDINGS,
    places: FLATLAND_PLACES,
    npcs: FLATLAND_NPCS,
    signs: FLATLAND_SIGNS,
    landmarks: FLATLAND_LANDMARKS,
    activityBoard: FLATLAND_ACTIVITY_BOARD,
    trackSigns: FLATLAND_TRACK_SIGNS,
    mountainOpen: true,
    mountainTrail: [],
  });
}

/** Inn mat on Tenth, facing the door. */
export function flatlandHomeSpawn() {
  return spawnAt(37, 25, "up");
}
