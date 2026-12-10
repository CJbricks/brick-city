/**
 * lakeport.js
 * Lakeport town map. The street grid lives in layouts/lakeportLayout.js.
 * This file only turns that data into a world the walker can build.
 *
 * See "Lakeport" in docs/NOTES.md.
 */

import { CITIES } from "@/lib/constants";
import { assembleWorld, spawnAt } from "@/game/maps/shared";
import { applyLayout } from "@/game/maps/layoutEngine";
import {
  LAKEPORT_ACTIVITY_BOARD,
  LAKEPORT_BUILDINGS,
  LAKEPORT_LANDMARKS,
  LAKEPORT_LAYOUT,
  LAKEPORT_NPCS,
  LAKEPORT_PLACES,
  LAKEPORT_SIGNS,
  LAKEPORT_TRACK_SIGNS,
} from "@/game/maps/layouts/lakeportLayout";

export const LAKEPORT_INFO = CITIES.lakeport;

export {
  LAKEPORT_BUILDINGS,
  LAKEPORT_LANDMARKS,
  LAKEPORT_PLACES,
  LAKEPORT_SIGNS,
};

export function buildLakeportWorld() {
  const ground = applyLayout(LAKEPORT_LAYOUT);
  return assembleWorld({
    id: "lakeport",
    info: LAKEPORT_INFO,
    ground,
    buildings: LAKEPORT_BUILDINGS,
    places: LAKEPORT_PLACES,
    npcs: LAKEPORT_NPCS,
    signs: LAKEPORT_SIGNS,
    landmarks: LAKEPORT_LANDMARKS,
    activityBoard: LAKEPORT_ACTIVITY_BOARD,
    trackSigns: LAKEPORT_TRACK_SIGNS,
    // The arboretum gate is a place with the same menu as other towns.
    // Nothing extra is walled off; the run itself still checks level.
    mountainOpen: true,
    mountainTrail: [],
  });
}

/** Inn mat. Spawn faces the door, the same way the other towns do. */
export function lakeportHomeSpawn() {
  return spawnAt(14, 21, "up");
}
