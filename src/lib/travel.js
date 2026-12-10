/**
 * travel.js
 * Walking roads between towns, and the depot bus once a city is found.
 *
 * Brick City stays home until you finish both the Half and the Marathon.
 * Then the road to Ridgeview opens. Finishing all four Ridgeview premier
 * mountain races opens the road to Flatland. Finishing Flatland's three
 * premier yards opens the road to Lakeport. A city already listed in
 * citiesReached opens its road too: that is a real arrival, or the
 * PASSPORT nick name. Those race flags stay untouched. Lakeport is a
 * special case of that list: it sits before Flatland in CITIES, so
 * arriving in Flatland expands the shelf through Lakeport without a
 * visit. The road uses lakeportDiscovered, not a raw includes check.
 * The first trip is
 * always a walkable road map with optional street-race challengers. After
 * you have arrived once (citiesReached), every town depot can fast-travel
 * you for a small energy cost.
 *
 * Why a separate file: unlock rules and costs are named constants so CJ
 * can retune travel without reading activities.js or the map grids.
 */

import { allFlatlandPremiersFinished } from "@/lib/backyard";
import { citiesReached } from "@/lib/catalog";
import { CITIES } from "@/lib/constants";

/** Energy spent on a depot bus ride between discovered cities. */
export const FAST_TRAVEL_ENERGY = 2;

/**
 * Fatigue from a fast-travel hop. Small on purpose: the walk is the long
 * adventure; the bus is the convenience after you have already scouted.
 */
export const FAST_TRAVEL_FATIGUE = 4;

/** Food burned on the bus (a short trip snack). */
export const FAST_TRAVEL_NUTRITION = -4;

/** Road map ids. These are overworlds, not CITIES entries. */
export const ROAD_BRICK_RIDGEVIEW = "road-brick-ridgeview";
export const ROAD_RIDGEVIEW_FLATLAND = "road-ridgeview-flatland";
export const ROAD_FLATLAND_LAKEPORT = "road-flatland-lakeport";

/** Towns that have a walkable map in this update. */
export const BUILT_TRAVEL_CITIES = ["brick-city", "ridgeview", "flatland", "lakeport"];

/**
 * Road unlock: Half + Marathon both finished. Missing either keeps the
 * Brick City road exit blocked with a sign / NPC line.
 * A city already in citiesReached is open too. Walking here writes that
 * list after the races. PASSPORT writes the same list so the road opens
 * without marking the Half or the Marathon finished.
 */
export function ridgeviewRoadOpen(state) {
  if (citiesReached(state).includes("ridgeview")) return true;
  return Boolean(state?.progress?.halfFinished) && Boolean(state?.progress?.marathonFinished);
}

/**
 * Flatland road: all four Ridgeview premier finishes.
 * Flags live on progress; missing on an old save means false.
 * Same reached-list shortcut as the Ridgeview road. The four premier
 * flags are not set when the list is the only reason the road is open.
 */
export function flatlandRoadOpen(state) {
  if (citiesReached(state).includes("flatland")) return true;
  const p = state?.progress || {};
  return Boolean(p.ridge50kFinished)
    && Boolean(p.ridge100kFinished)
    && Boolean(p.ridge100mFinished)
    && Boolean(p.ridge200mFinished);
}

/**
 * True once the runner has actually been to Lakeport, or a stamp names
 * it without having reached Flatland (PASSPORT includes Summit Hollow,
 * which is the full list). Arriving in Flatland also lists Lakeport,
 * because of CITIES order. That is the shelf, not a visit.
 */
export function lakeportDiscovered(state) {
  if (Boolean(state?.progress?.lakeportVisited)) return true;
  const reached = citiesReached(state);
  if (reached.includes("summit-hollow")) return true;
  if (reached.includes("lakeport") && !reached.includes("flatland")) return true;
  return false;
}

/**
 * Road from Flatland. Premier yards, or a real discovery (walk, bus,
 * or PASSPORT). Race flags stay false when only the list is set.
 */
export function lakeportRoadOpen(state) {
  if (lakeportDiscovered(state)) return true;
  return allFlatlandPremiersFinished(state);
}

/** Which overworld map the runner is standing on. */
export function currentMapId(state) {
  const id = state?.mapId;
  if (typeof id === "string" && id.length > 0) return id;
  const city = state?.city;
  if (city && CITIES[city]) return city;
  return "brick-city";
}

/**
 * Depot destinations you can bus to right now.
 * Only discovered cities (citiesReached), never the town you are in,
 * and never a town that is not built yet.
 */
export function depotDestinations(state) {
  const here = state?.city || "brick-city";
  const reached = citiesReached(state);
  return BUILT_TRAVEL_CITIES.filter((id) => {
    if (id === here) return false;
    // Shelf expansion is not a visit. See lakeportDiscovered.
    if (id === "lakeport") return lakeportDiscovered(state);
    return reached.includes(id);
  });
}

export function roadExitBlockedMessage(fromCity) {
  if (fromCity === "brick-city") {
    return "The road to Ridgeview stays shut until you finish the Brick City Half and the Brick City Marathon.";
  }
  if (fromCity === "ridgeview") {
    return "The road to Flatland opens after you finish all four Ridgeview premier trail races: 50K, 100K, 100 Mile, and 200 Mile.";
  }
  if (fromCity === "flatland") {
    return "The road to Lakeport opens after you finish Flatland's three premier yards: Big's Backyard, BPN Go One More, and Storm City Backyard.";
  }
  return "That road is not open yet.";
}

/**
 * First-arrival greeting for a city guide. Empty if you have been here.
 */
export function cityGuideGreeting(cityId, state) {
  const reached = citiesReached(state);
  // Lakeport is handled below. The shelf lists it before you walk there.
  if (cityId !== "lakeport" && reached.includes(cityId)) return null;
  if (cityId === "ridgeview") {
    return {
      speaker: "Dylan Broman",
      lines: [
        "Welcome to Ridgeview. I'm Dylan Broman, the city guide.",
        "Trails climb from here. The premier races are 50K, 100K, 100 Mile, then 200 Mile — finish one to open the next.",
        "Find a running watch in the tall grass if you want GPS segments. The depot will bus you back once you've arrived.",
      ],
    };
  }
  if (cityId === "flatland") {
    return {
      speaker: "Dark Mowdle",
      lines: [
        "Flatland. I'm Dark Mowdle. Last one standing is the only rule that matters here.",
        "The bell corral is in the hills to the west. 4.167 miles every hour. Keep going until you stop or miss a loop.",
        "Big's Backyard, BPN Go One More, and Storm City Backyard are the premier yards. Granite Avenue runs north to the dome. The lake is south.",
      ],
    };
  }
  if (cityId === "lakeport") {
    // Shelf order lists Lakeport once you reach Flatland. The visit
    // flag is the real "first time" check. See lakeportDiscovered.
    if (state?.progress?.lakeportVisited) return null;
    return {
      speaker: "Willa Keene",
      lines: [
        "Welcome to Lakeport. I'm Willa Keene.",
        "The river is north. Brass Street is the running shop. Banner Street is the finish.",
        "Riverbend Oval has the usual races, plus the Lantern 10K, the Bay Half, the Lakefront Marathon, and the Banner Qualifier.",
      ],
    };
  }
  return null;
}

export function isBuiltTravelCity(cityId) {
  return BUILT_TRAVEL_CITIES.includes(cityId);
}
