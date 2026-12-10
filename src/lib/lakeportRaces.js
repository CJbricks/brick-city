/**
 * lakeportRaces.js
 * Lakeport races. The track, the park, the yard, and the arboretum still
 * use the same menus as every other town (5K through marathon, trail runs,
 * backyard yards). These rows are the marathon city's own card, on top.
 *
 * Premiers, in order: a fast 10K, a half, the lakefront marathon, then a
 * qualifier where you run the anchor leg of a relay. Two smaller races
 * sit off that theme: a necklace 5K and a hill mile.
 *
 * Finish flags are progress fields. Missing on an old save means false.
 * brick-city-save-v1 stays version 1.
 */

import { levelFromXp } from "@/lib/xp";
import { entryNeedsMessage } from "@/lib/unlocks";

export const LANTERN_10K_LEVEL = 18;
export const BAY_HALF_LEVEL = 20;
export const LAKEFRONT_LEVEL = 24;
export const BANNER_LEVEL = 28;
export const NECKLACE_5K_LEVEL = 8;
export const HILL_MILE_LEVEL = 6;

export const LAKEPORT_RACES = {
  "necklace-5k": {
    id: "necklace-5k",
    name: "Necklace 5K",
    km: 5,
    miles: 3.1,
    slots: 3,
    energy: 3,
    daysCost: 0,
    style: "trail",
    city: "lakeport",
    premier: false,
    ideal: { endurance: 0.4, peak: 0.6 },
    idealLabel: "40% Endurance / 60% Peak",
    xp: { overall: 40, trail: 24, versatile: 6 },
    attributes: { speed: 4, endurance: 4, mental: 2 },
    coins: 24,
    peak: 4,
    endurance: 2,
    fatigue: 14,
    nutrition: -12,
    dnfXp: { overall: 8, trail: 4 },
    dnfFatigue: 12,
  },
  "hill-mile": {
    id: "hill-mile",
    name: "Dome Hill Mile",
    km: 1.6,
    miles: 1,
    slots: 2,
    energy: 2,
    daysCost: 0,
    style: "trail",
    city: "lakeport",
    premier: false,
    ideal: { endurance: 0.25, peak: 0.75 },
    idealLabel: "25% Endurance / 75% Peak",
    xp: { overall: 22, trail: 14, versatile: 4 },
    attributes: { speed: 4, mental: 2 },
    coins: 14,
    peak: 4,
    endurance: 1,
    fatigue: 10,
    nutrition: -8,
    dnfXp: { overall: 4, trail: 2 },
    dnfFatigue: 8,
  },
  "lantern-10k": {
    id: "lantern-10k",
    name: "Lantern 10K",
    km: 10,
    miles: 6.2,
    slots: 4,
    energy: 4,
    daysCost: 0,
    style: "road",
    city: "lakeport",
    premier: true,
    ideal: { endurance: 0.4, peak: 0.6 },
    idealLabel: "40% Endurance / 60% Peak",
    xp: { overall: 90, marathon: 60, versatile: 8 },
    attributes: { speed: 8, endurance: 8, mental: 4 },
    coins: 64,
    peak: 5,
    endurance: 4,
    fatigue: 24,
    nutrition: -18,
    dnfXp: { overall: 14, marathon: 8 },
    dnfFatigue: 16,
  },
  "bay-half": {
    id: "bay-half",
    name: "Bay Half",
    km: 21.1,
    miles: 13.1,
    slots: 5,
    energy: 5,
    daysCost: 0,
    style: "road",
    city: "lakeport",
    premier: true,
    ideal: { endurance: 0.55, peak: 0.45 },
    idealLabel: "55% Endurance / 45% Peak",
    xp: { overall: 140, marathon: 100, versatile: 10 },
    attributes: { speed: 6, endurance: 16, mental: 6 },
    coins: 96,
    peak: 4,
    endurance: 8,
    fatigue: 34,
    nutrition: -28,
    dnfXp: { overall: 20, marathon: 12 },
    dnfFatigue: 22,
  },
  "lakefront-marathon": {
    id: "lakefront-marathon",
    name: "Lakefront Marathon",
    km: 42.2,
    miles: 26.2,
    slots: 6,
    energy: 6,
    daysCost: 0,
    style: "road",
    city: "lakeport",
    premier: true,
    ideal: { endurance: 0.65, peak: 0.35 },
    idealLabel: "65% Endurance / 35% Peak",
    xp: { overall: 220, marathon: 160, ultra: 20, versatile: 12 },
    attributes: { speed: 4, endurance: 24, mental: 12 },
    coins: 180,
    peak: 3,
    endurance: 14,
    fatigue: 48,
    nutrition: -42,
    dnfXp: { overall: 32, marathon: 18 },
    dnfFatigue: 32,
  },
  "banner-qualifier": {
    id: "banner-qualifier",
    name: "Banner Qualifier",
    km: 42.2,
    miles: 26.2,
    slots: 7,
    energy: 7,
    daysCost: 0,
    style: "road",
    city: "lakeport",
    premier: true,
    // You run the anchor leg. The distance is still a marathon day.
    ideal: { endurance: 0.6, peak: 0.4 },
    idealLabel: "60% Endurance / 40% Peak",
    xp: { overall: 280, marathon: 200, ultra: 24, versatile: 14 },
    attributes: { speed: 6, endurance: 28, mental: 16 },
    coins: 220,
    peak: 2,
    endurance: 16,
    fatigue: 52,
    nutrition: -46,
    dnfXp: { overall: 36, marathon: 20 },
    dnfFatigue: 36,
  },
};

export const LAKEPORT_RACE_ORDER = [
  "necklace-5k",
  "hill-mile",
  "lantern-10k",
  "bay-half",
  "lakefront-marathon",
  "banner-qualifier",
];

export function lakeportRaceFinishedFlag(raceId) {
  const map = {
    "necklace-5k": "necklace5kFinished",
    "hill-mile": "hillMileFinished",
    "lantern-10k": "lantern10kFinished",
    "bay-half": "bayHalfFinished",
    "lakefront-marathon": "lakefrontMarathonFinished",
    "banner-qualifier": "bannerQualifierFinished",
  };
  return map[raceId] || null;
}

export function lakeportRaceStatus(state, raceId) {
  const level = levelFromXp(state?.xp?.overall || 0);
  const p = state?.progress || {};
  const needs = [];
  if (raceId === "necklace-5k") {
    needs.push({ label: `Reach level ${NECKLACE_5K_LEVEL}`, ok: level >= NECKLACE_5K_LEVEL, have: `Lv ${level}` });
  } else if (raceId === "hill-mile") {
    needs.push({ label: `Reach level ${HILL_MILE_LEVEL}`, ok: level >= HILL_MILE_LEVEL, have: `Lv ${level}` });
  } else if (raceId === "lantern-10k") {
    needs.push({ label: `Reach level ${LANTERN_10K_LEVEL}`, ok: level >= LANTERN_10K_LEVEL, have: `Lv ${level}` });
  } else if (raceId === "bay-half") {
    needs.push({ label: `Reach level ${BAY_HALF_LEVEL}`, ok: level >= BAY_HALF_LEVEL, have: `Lv ${level}` });
    needs.push({ label: "Finish the Lantern 10K", ok: Boolean(p.lantern10kFinished), have: p.lantern10kFinished ? "done" : "not yet" });
  } else if (raceId === "lakefront-marathon") {
    needs.push({ label: `Reach level ${LAKEFRONT_LEVEL}`, ok: level >= LAKEFRONT_LEVEL, have: `Lv ${level}` });
    needs.push({ label: "Finish the Bay Half", ok: Boolean(p.bayHalfFinished), have: p.bayHalfFinished ? "done" : "not yet" });
  } else if (raceId === "banner-qualifier") {
    needs.push({ label: `Reach level ${BANNER_LEVEL}`, ok: level >= BANNER_LEVEL, have: `Lv ${level}` });
    needs.push({
      label: "Finish the Lakefront Marathon",
      ok: Boolean(p.lakefrontMarathonFinished),
      have: p.lakefrontMarathonFinished ? "done" : "not yet",
    });
  } else {
    return { open: false, needs: [{ label: "Unknown race", ok: false, have: "—" }] };
  }
  return { open: needs.every((row) => row.ok), needs };
}

export function isLakeportRaceOpen(state, raceId) {
  return lakeportRaceStatus(state, raceId).open;
}

export function lakeportRaceNeedsMessage(state, raceId) {
  return entryNeedsMessage(lakeportRaceStatus(state, raceId).needs);
}
