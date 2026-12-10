/**
 * activities.js
 * What you can do in town, and the pure functions that apply a choice to
 * a save. React calls these and then stores the returned state. Nothing
 * in here reads the clock. When a race needs luck, the screen passes a
 * roll in, so tests can force a win, a loss, or a bonk. Sponsor offers
 * use a second function, rng, for the same reason.
 *
 * A returned object always has { ok, state, lines, ticker }. `ok: false`
 * means the day was too short or the coins weren't there, and `state` is
 * the same object you passed in.
 *
 * Shoes, belts, vests, and sponsor deals are applied here too. The numbers
 * live in catalog.js and sponsors.js. This file only decides what a button
 * does to the save: buy, equip, sign, skip, sleep, run, race. A gear
 * sponsor is the third slot. Signing one puts that brand's belt (or
 * their vest, if they do not sell a belt) in the closet and on you.
 *
 * Workouts are the RUNS table. `slots` is the energy cost. A normal run
 * is 3. A heavy run is 4. The strength session and the long walk are 2
 * (they used to be 1; every paid activity went up by 1 so a day fits
 * fewer runs). `peak` and `endurance` on a workout are the HUD meters
 * (the orange bolt and the blue heart), not the Speed or Endurance
 * attribute levels. `hard: true` is one strike toward soreness.
 * Night runs add `nightRisk` strikes on top (see NIGHT_RISK_*).
 *
 * Home food and rest live here too. Three free meals and two free snacks
 * each day, then coins buy another plate. Two naps put energy back and
 * move the clock one step. Sleep still ends the day, refills the bar to
 * 10, and is the only place those daily counts go back to zero.
 *
 * Run Store work is one board row, "Work a shift", and it costs
 * SHIFT_ENERGY. The questions are a deck in shifts.js. This file asks
 * which card is up, checks that the answer belongs to that card, then
 * pays it.
 *
 * Socks, hats, protein shakes, BPN gels, and the PT clinic are buttons
 * in this file too. The numbers live in catalog.js and constants.js.
 * Tall-grass finds live in forage.js. Sleep is what zeroes the find
 * counter and the one-treatment-a-day flag.
 *
 * The coffee shop is three buttons: a cup, a pastry, and Wi-Fi. The cup
 * count, the Wi-Fi flag, and any leftover pace note reset on sleep.
 * Race IQ does not. It is the point of studying, and it stays. Each
 * Wi-Fi hour also adds to wifiTurns (lifetime) for the run-club invite.
 *
 * Street races (Tess, Kit, Otto, Mara) and Cornerstone Pace Club live
 * here too. Numbers are in streetRaces.js and runclub.js.
 *
 * Ridgeview's entrance guides are chat only. Wren Vale (chat-wren)
 * points at the trail mat. Lane Holt (chat-lane) points at the track
 * mat. The words are not a save field. An old brick-city-save-v1 blob
 * still loads, and the town rebuilds both people from the map.
 *
 * The town-square activity board is five rows in RUNS. The easy loop
 * and the 5K time trial cost 3 energy. The speed loop costs 4, the
 * same heavy session as a threshold or an interval run. The long walk
 * costs 2 and is not a run. The night city run appears only after dark
 * (Evening or Night). The time trial borrows the 5K clock (fitness,
 * fatigue, gear, coffee, Race IQ) and stores a personal best. An old
 * save has no best.
 *
 * Blister care is a clinic button. The coin price lives on each city's
 * clinic record. It is not a save field.
 *
 * Rare morning sickness is a life event rolled in applySleep
 * (sickness.js). While sick, runs, workouts, and races refuse. A walk,
 * a meal, a nap, a shop, and a sick visit at the clinic still work.
 * Natural recovery halves Peak. A sick visit cures now and cuts Peak
 * harder (90%). The coin price is on each city's clinic record.
 *
 * Overtraining is a sleep rule in overtrain.js. When Fatigue is still
 * at or above OVERTRAIN_FATIGUE after overnight relief, Peak slips a
 * few percent that morning. Endurance is not touched. A good night
 * that drops Fatigue under the line stops the decline. Sickness and
 * overtraining may both cut Peak the same morning.
 *
 * The Run Store shelf grows when you reach a city. catalog.js decides
 * which models are unlocked. This file only builds the buttons and
 * takes the coins. A locked model is not on the button list. A sponsor
 * gift does not look at that list, so a deal can still hand you one.
 */

import { formatWhen, isSunday, sleepPlan, slotFromEnergy, slotLabel, summarizeWeek } from "@/lib/calendar";
import {
  FREE_HOME_MEALS,
  FREE_HOME_SNACKS,
  CLINIC_TREATMENT_ENERGY,
  CLINIC_TREATMENT_NIGHTS,
  COFFEE_CUPS_BEFORE_JITTER,
  COFFEE_ENERGY,
  FLASK_RACE_BONUS,
  GEL_ENERGY,
  GEL_NUTRITION,
  PASTRY_NUTRITION,
  PROTEIN_FATIGUE_RELIEF,
  TISSUE_FATIGUE_RELIEF,
  HARD_WEEK_AVG_FATIGUE,
  HOME_SNACK_NUTRITION,
  MAX_ENERGY,
  MEAL_COIN_COST,
  NAP_ENERGY,
  NAP_FATIGUE_RELIEF,
  NAP_PEAK_LOSS_IF_DETRAINING,
  NAPS_PER_DAY,
  NIGHT_MENTAL_CITY,
  NIGHT_MENTAL_PARK,
  NIGHT_MENTAL_TRAIL,
  NIGHT_RISK_CITY,
  NIGHT_RISK_PARK,
  NIGHT_RISK_TRAIL,
  NIGHT_RUN_MIN_SLOT,
  OBLIGATION_ENERGY,
  OVERNIGHT_NUTRITION_DRAIN,
  RECOVERY_WEEK_AVG_FATIGUE,
  RECOVERY_WEEK_BONUS_XP,
  RECOVERY_WEEK_MIN_MILES,
  SHIFT_ENERGY,
  SNACK_COIN_COST,
  START_COINS,
  START_ENDURANCE,
  START_FATIGUE,
  START_MEAL,
  START_MEAL_QUALITY,
  START_NUTRITION,
  START_PEAK,
  START_SLEEP_HOURS,
  START_SLEEP_QUALITY,
  CITIES,
} from "@/lib/constants";
import { clampMeter, formatTicker, meterDelta, readMeters, slotDrain } from "@/lib/condition";
import { detrainingDelta, detrainingNote } from "@/lib/detrain";
import { applyOvertraining } from "@/lib/overtrain";
import {
  HATS,
  SOCKS,
  carryById,
  carryNutrition,
  carryTradeText,
  CARRY,
  catalogArrivalMessage,
  citiesReached,
  CITY_UNLOCK_ORDER,
  FUEL,
  hatById,
  hatTradeText,
  isKnownHat,
  isKnownShoe,
  isKnownSock,
  isNewUnlock,
  isUnlocked,
  maxNutritionFromGear,
  newTag,
  normalizeCitiesReached,
  shelfBlock,
  shoeTradeText,
  shoesOfStyle,
  sockById,
  sockTradeText,
  styleLabel,
  unlockCityOf,
  wearPercent,
} from "@/lib/catalog";
import {
  RACES,
  RIVAL,
  finishQuality,
  finishScore,
  flavorTime,
  gearModForStyle,
  judgeBonk,
  rivalScores,
  shoeById,
  shoeWear,
} from "@/lib/race";
import {
  COOLDOWN_LEAVE,
  COOLDOWN_PASS,
  GEAR_SPONSOR_IDS,
  NUTRITION_SPONSOR_IDS,
  SHOE_SPONSOR_IDS,
  STANDING_ACCEPT,
  STANDING_DROP,
  STANDING_SKIP,
  STANDING_START,
  STANDING_WARN,
  clampStanding,
  emptySponsors,
  gateStatus,
  gearDealNumbers,
  gearPerkText,
  nutritionPerkText,
  nutritionTuning,
  planObligation,
  pricedCarry,
  pricedGel,
  pricedShoe,
  shoeDealNumbers,
  shoePerkText,
  sponsorById,
  sponsorPace,
  sponsorSlotLines,
  sponsorSummaryLines,
  standingOf,
} from "@/lib/sponsors";
import { deliverMail, expireOffers, liveOffer, rollOffers, setCooldown } from "@/lib/offers";
import {
  describeNeeds,
  entryNeedsMessage,
  halfStatus,
  isHalfOpen,
  isMarathonOpen,
  isMountainOpen,
  isTenKOpen,
  marathonStatus,
  milestoneTags,
  mountainStatus,
  runnerLevel,
  tenKStatus,
} from "@/lib/unlocks";
import { levelFromXp } from "@/lib/xp";
import { JOBS, currentShift, noteShiftWorked, resolveShift, rollShiftOnSleep } from "@/lib/shifts";
import { TILE, homeSpawn } from "@/game/town";
import { injuryScreenLines, ratesFor } from "@/lib/clinic";
import {
  SICKNESS_BLOCK_MESSAGE,
  SICKNESS_CLINIC_PEAK_LOSS,
  cutPeakFraction,
  isSick,
  rollSicknessOnWake,
  tickSickness,
} from "@/lib/sickness";
import {
  bonkThreshold,
  cafeFor,
  cafeIntro,
  clearCoffee,
  coffeeCount,
  coffeeEffectLine,
  coffeeFatigueDelta,
  nextCupJitters,
  pastryDetail,
  readRaceIq,
  wifiGain,
} from "@/lib/cafe";
import {
  RUN_CLUB_GARDEN_COIN_REWARD,
  RUN_CLUB_GARDEN_PARK_RUNS,
  RUN_CLUB_GROUP_ATTRIBUTES,
  RUN_CLUB_GROUP_ENERGY,
  RUN_CLUB_GROUP_FATIGUE,
  RUN_CLUB_GROUP_MILES,
  RUN_CLUB_GROUP_NUTRITION,
  RUN_CLUB_GROUP_PACE_DAYS,
  RUN_CLUB_GROUP_XP,
  RUN_CLUB_NAME,
  RUN_CLUB_NIGHT_CITY_COIN_REWARD,
  RUN_CLUB_SEGMENT_HOOK,
  RUN_CLUB_WIFI_TURNS,
  groupRunAvailable,
  isRunClubMember,
  readWifiTurns,
  runClubInviteReady,
} from "@/lib/runclub";
import {
  FAST_TRAVEL_ENERGY,
  ROAD_BRICK_RIDGEVIEW,
  ROAD_FLATLAND_LAKEPORT,
  ROAD_RIDGEVIEW_FLATLAND,
  depotDestinations,
  flatlandRoadOpen,
  lakeportRoadOpen,
  ridgeviewRoadOpen,
  roadExitBlockedMessage,
} from "@/lib/travel";
import {
  applyArriveFromRoad,
  applyEnterRoad,
  applyFastTravel,
  applyReturnFromRoad,
} from "@/lib/travelActions";
import {
  INJURY_BLOCK_MESSAGE,
  INJURY_CLINIC_NIGHTS,
  adjustedNightRisk,
  clinicCostForInjury,
  injuryBlocksRunning,
  maybeApplyRunInjury,
} from "@/lib/injuries";
import { advanceWeather, forecastLines, normalizeWeather, weatherLabel } from "@/lib/weather";
import { hasWatch, runClubSegmentTip } from "@/lib/watches";
import { SEGMENT_LEGEND_XP, logSegmentsForRun } from "@/lib/segments";
import {
  TRAIL_RACE_ORDER,
  isTrailRaceOpen,
  trailRaceFinishedFlag,
  trailRaceNeedsMessage,
  trailRaceStatus,
} from "@/lib/trailRaces";
import {
  LAKEPORT_RACE_ORDER,
  isLakeportRaceOpen,
  lakeportRaceFinishedFlag,
  lakeportRaceNeedsMessage,
} from "@/lib/lakeportRaces";
import {
  BRASS_STOOP_NAME,
  applyBakeryBun,
  applyBibStart,
  applyBibTurnin,
  applyLakeportLook,
  applyLibraryBoard,
  lakeportChat,
  lakeportMenu,
} from "@/lib/lakeport";
import {
  LIMESTONE_HALL_NAME,
  OAK_CIRCUIT_NAME,
  applyFlatlandLook,
  applyFlatlandTaco,
  flatlandChat,
  flatlandMenu,
} from "@/lib/flatland";
import {
  BACKYARD_EVENTS,
  backyardById,
  backyardReward,
  backyardUnlockStatus,
  resolveBackyardLoop,
  startBackyardSession,
  backyardFinishedFlag,
} from "@/lib/backyard";
import {
  STREET_RACE,
  STREET_RACE_ENERGY,
  hasRacedBefore,
  noteStreetRace,
  rematchReady,
  streetOpponentById,
  streetOpponentByLocation,
  streetRaceScores,
} from "@/lib/streetRaces";

export { JOBS, SHIFT_POOL, currentShift } from "@/lib/shifts";
export {
  RUN_CLUB_NAME,
  RUN_CLUB_WIFI_TURNS,
  runClubInviteReady,
  isRunClubMember,
  groupRunAvailable,
  readWifiTurns,
} from "@/lib/runclub";
export {
  STREET_OPPONENTS,
  rematchReady,
  hasRacedBefore,
  streetOpponentByLocation,
} from "@/lib/streetRaces";

const XP_KEYS = ["overall", "trail", "marathon", "ultra", "versatile"];

function shopFromFuel(entry) {
  return {
    id: entry.id,
    label: entry.name,
    detail: `${entry.price} coins · 0 energy`,
    cost: entry.price,
    kind: entry.kind,
    energy: 0,
    unlock: entry.unlock,
    lines: entry.lines,
  };
}

export const SHOP = {
  meal: {
    id: "meal",
    label: "Healthy meal",
    detail: `${MEAL_COIN_COST} coins · 0 energy · pasta and greens`,
    cost: MEAL_COIN_COST,
    nutrition: 32,
    mealName: "Pasta and greens",
    mealQuality: "good",
    junk: false,
    lines: ["A real plate. The Nutrition bar climbs and it should hold."],
  },
  snack: {
    id: "snack",
    label: "Quick snack",
    detail: `${SNACK_COIN_COST} coins · 0 energy · counter pastry`,
    cost: SNACK_COIN_COST,
    nutrition: 14,
    mealName: "Counter pastry",
    mealQuality: "poor",
    junk: true,
    lines: ["Sweet, fast, and gone. The next run will burn it quicker."],
  },
  // The fuel case is the catalog, so a new gel does not need a second
  // copy of its price in this file. Meals stay here because they are food,
  // not the gear shelf.
  ...Object.fromEntries(Object.values(FUEL).map((entry) => [entry.id, shopFromFuel(entry)])),
};

const RUNS = {
  "easy-run": {
    id: "easy-run",
    name: "Easy Recovery Run",
    slots: 3,
    miles: 2,
    fatigue: -10,
    nutrition: -6,
    peak: 1,
    endurance: 2,
    xp: { overall: 12, versatile: 4 },
    attributes: { recovery: 8, endurance: 2 },
    hard: false,
    training: true,
    style: "road",
    lines: [
      "You jog the park paths easy enough to talk.",
      "Shoulders drop. Fatigue eases off.",
    ],
  },
  "long-run": {
    id: "long-run",
    name: "Long Run",
    slots: 4,
    miles: 8,
    fatigue: 18,
    nutrition: -16,
    peak: 1,
    endurance: 7,
    xp: { overall: 30, ultra: 18, versatile: 4 },
    attributes: { endurance: 10, mental: 3 },
    hard: true,
    training: true,
    style: "road",
    progress: "longRuns",
    lines: [
      "You settle into the long loop and stay there.",
      "This is the work that builds Overall Endurance.",
    ],
    // Marathon shoes add fatigue here. A 5K does not count as a long ultra.
    longUltra: true,
  },
  "park-trail": {
    id: "park-trail",
    name: "Park Trail Loop",
    slots: 3,
    miles: 4,
    fatigue: 12,
    nutrition: -10,
    peak: 1,
    endurance: 4,
    xp: { overall: 20, trail: 16, ultra: 4 },
    attributes: { strength: 6, endurance: 4 },
    hard: true,
    training: true,
    style: "trail",
    progress: "parkTrailRuns",
    lines: [
      "Dirt, roots, and a short rise behind the pond.",
      "The trail count ticks up. The mountain is listening.",
    ],
  },
  yards: {
    id: "yards",
    name: "Backyard Practice Yards",
    slots: 3,
    miles: 4.2,
    fatigue: 14,
    nutrition: -12,
    peak: 0,
    endurance: 4,
    xp: { overall: 18, ultra: 8, versatile: 14 },
    attributes: { mental: 8, endurance: 4 },
    hard: true,
    training: true,
    style: "versatile",
    progress: "yards",
    lines: [
      "One yard. 4.2 miles. You finish with the bell still in your ears.",
      "Versatile Running likes a runner who can do a bit of everything.",
    ],
  },
  intervals: {
    id: "intervals",
    name: "Track Intervals",
    slots: 3,
    miles: 3,
    fatigue: 15,
    nutrition: -9,
    peak: 8,
    endurance: 1,
    xp: { overall: 22, marathon: 16 },
    attributes: { speed: 10, mental: 2 },
    hard: true,
    training: true,
    style: "road",
    progress: "trackRuns",
    lines: [
      "Fast, jog, fast, jog. The oval rings.",
      "Peak Fitness jumps. That's the sharp stuff.",
    ],
  },
  // Tempo. Four blocks, like the long run. Peak is the point. Endurance
  // moves, but by less. Fatigue sits with the other hard sessions, well
  // above an easy jog (that one actually lowers fatigue).
  threshold: {
    id: "threshold",
    name: "Threshold Run",
    slots: 4,
    miles: 5,
    fatigue: 17,
    nutrition: -12,
    peak: 10,
    endurance: 4,
    xp: { overall: 28, marathon: 20 },
    attributes: { speed: 10, endurance: 4 },
    hard: true,
    training: true,
    style: "road",
    lines: [
      "Comfortably hard. A word, not a sentence.",
      "Peak climbs. Endurance comes along for the ride.",
    ],
  },
  // Repeats with jogs between. Sharper than the tempo, so Peak gains
  // more and the legs take a bigger fatigue hit. Still some Endurance.
  "interval-run": {
    id: "interval-run",
    name: "Interval Run",
    slots: 4,
    miles: 4,
    fatigue: 20,
    nutrition: -12,
    peak: 14,
    endurance: 3,
    xp: { overall: 32, marathon: 24 },
    attributes: { speed: 14, mental: 3, endurance: 2 },
    hard: true,
    training: true,
    style: "road",
    lines: [
      "Fast reps, then a jog until the legs come back.",
      "Peak jumps. Endurance picks up a little.",
    ],
  },
  // Easy aerobic. Three blocks, a small fatigue bump, and the two fitness
  // meters move by the same amount. Not a recovery jog: that one rests you.
  "zone-2": {
    id: "zone-2",
    name: "Zone 2 Run",
    slots: 3,
    miles: 5,
    fatigue: 4,
    nutrition: -8,
    peak: 3,
    endurance: 3,
    xp: { overall: 16, marathon: 8 },
    attributes: { endurance: 6, recovery: 2 },
    hard: false,
    training: true,
    style: "road",
    lines: [
      "Easy and steady. You could talk the whole way.",
      "Endurance and Peak both grow, about the same.",
    ],
  },
  treadmill: {
    id: "treadmill",
    name: "Treadmill Run",
    slots: 3,
    miles: 5,
    fatigue: 10,
    nutrition: -8,
    peak: 3,
    endurance: 4,
    xp: { overall: 20, marathon: 14 },
    attributes: { endurance: 6, speed: 3 },
    hard: false,
    training: true,
    style: "road",
    progress: "treadmillRuns",
    lines: [
      "The belt hums. Pace stays honest, weather stays outside.",
      "Marathon Running takes the miles either way.",
    ],
  },
  strength: {
    id: "strength",
    name: "Strength Session",
    slots: 2,
    miles: 0,
    fatigue: 8,
    nutrition: -6,
    peak: 0,
    endurance: 1,
    xp: { overall: 12, versatile: 2 },
    attributes: { strength: 10, recovery: 2 },
    hard: true,
    training: true,
    style: "trail",
    lines: [
      "Squats, carries, and a slow calf raise that humbles you.",
      "Injury resistance is a habit, not a speech.",
    ],
  },
  "ridge-repeats": {
    id: "ridge-repeats",
    name: "Ridge Repeats",
    slots: 4,
    miles: 6,
    fatigue: 18,
    nutrition: -14,
    peak: 2,
    endurance: 5,
    xp: { overall: 34, trail: 28, ultra: 8 },
    attributes: { strength: 12, endurance: 6, mental: 3 },
    hard: true,
    training: true,
    style: "trail",
    progress: "mountainRuns",
    lines: [
      "The gate creaks and the grade starts immediately.",
      "Climbing XP, and a view of Brick City the size of a postage stamp.",
    ],
    longUltra: true,
  },
  // Quieter than the park easy run. Fatigue goes down, and hard is
  // false, so nextSoreness can clear a sore flag when the other strikes
  // (tired, hungry, worn shoes, a hard week) are already quiet. There
  // is no separate heal. Peak does not move. Endurance moves a little.
  "neighborhood-easy": {
    id: "neighborhood-easy",
    name: "Neighborhood Easy Recovery",
    slots: 3,
    miles: 1.5,
    fatigue: -6,
    nutrition: -4,
    peak: 0,
    endurance: 1,
    xp: { overall: 8, versatile: 2 },
    attributes: { recovery: 6, endurance: 1 },
    hard: false,
    training: true,
    style: "road",
    lines: [
      "You jog the block easy enough to say hello.",
      "Legs loosen. It is a recovery day, not a workout you will brag about.",
    ],
  },
  // Same energy cost as Threshold and Interval Run. Shorter, so the
  // fatigue hit sits with those sessions but the miles do not. Peak is
  // the gain. Endurance comes along, less than the peak.
  "neighborhood-speed": {
    id: "neighborhood-speed",
    name: "Neighborhood Speed Run",
    slots: 4,
    miles: 3,
    fatigue: 16,
    nutrition: -10,
    peak: 10,
    endurance: 2,
    xp: { overall: 22, marathon: 14 },
    attributes: { speed: 8, endurance: 2 },
    hard: true,
    training: true,
    style: "road",
    lines: [
      "A short faster loop. The turn at the fountain comes up quick.",
      "Peak is the point. Endurance comes along, a little.",
    ],
  },
  // clock: "5k" means applyRun reads the race clock before it adds this
  // session's fatigue. The official Brick City 5K is still a race.
  // This one does not pay coins, does not set fiveKFinished, and does
  // not call a sponsor to the square.
  "neighborhood-5k": {
    id: "neighborhood-5k",
    name: "Neighborhood 5K Time Trial",
    slots: 3,
    miles: 3.1,
    fatigue: 12,
    nutrition: -10,
    peak: 2,
    endurance: 2,
    xp: { overall: 16, marathon: 8 },
    attributes: { speed: 4, endurance: 2, mental: 2 },
    hard: true,
    training: true,
    style: "road",
    clock: "5k",
    lines: [
      "You toe a quiet line by the board. No one else is racing.",
      "The fountain, Brick Street, and back. Just you and the clock.",
    ],
  },
  // Not a run, so it stays cheaper than the runs around it. Still costs
  // energy (2 after the +1 bump). gentle skips the soreness check: a
  // walk is what you do so a hot spot does not become a blister. Miles
  // stay 0 so the shoe log is not a walk.
  "neighborhood-walk": {
    id: "neighborhood-walk",
    name: "Neighborhood Long Walk",
    slots: 2,
    miles: 0,
    fatigue: -12,
    nutrition: -3,
    peak: 0,
    endurance: 1,
    xp: { overall: 6 },
    hard: false,
    gentle: true,
    training: true,
    style: "road",
    lines: [
      "You walk the blocks. No watch, no pace.",
      "The legs come back a little. It is not a run, and it does not have to be.",
    ],
  },
  // Night runs. Same energy as an easy day run (3). Only after dark
  // (see isAfterDark). nightRisk adds soreness strikes: city lowest,
  // park middle, trail highest. Mental Toughness pays a little more
  // than the day easy so the risk is worth considering.
  "night-park": {
    id: "night-park",
    name: "Night Park Loop",
    slots: 3,
    miles: 2.5,
    fatigue: 8,
    nutrition: -8,
    peak: 1,
    endurance: 2,
    xp: { overall: 16, versatile: 6 },
    attributes: { mental: NIGHT_MENTAL_PARK, recovery: 4, endurance: 2 },
    hard: false,
    training: true,
    style: "road",
    nightRisk: NIGHT_RISK_PARK,
    lines: [
      "The pond path is dark. Streetlamps stop at the gate.",
      "You finish sharper than a daylight jog. Mental Toughness likes the dark.",
    ],
  },
  "night-city": {
    id: "night-city",
    name: "Night City Streets",
    slots: 3,
    miles: 2,
    fatigue: 6,
    nutrition: -6,
    peak: 1,
    endurance: 2,
    xp: { overall: 14, versatile: 4 },
    attributes: { mental: NIGHT_MENTAL_CITY, recovery: 4, endurance: 2 },
    hard: false,
    training: true,
    style: "road",
    nightRisk: NIGHT_RISK_CITY,
    lines: [
      "Brick Street under the lamps. Fewer cars, longer shadows.",
      "Low visibility, but the pavement is still pavement.",
    ],
  },
  "night-trail": {
    id: "night-trail",
    name: "Night Mountain Trail",
    slots: 3,
    miles: 3.5,
    fatigue: 14,
    nutrition: -10,
    peak: 1,
    endurance: 3,
    xp: { overall: 24, trail: 20, ultra: 4 },
    attributes: { mental: NIGHT_MENTAL_TRAIL, strength: 6, endurance: 3 },
    hard: true,
    training: true,
    style: "trail",
    nightRisk: NIGHT_RISK_TRAIL,
    progress: "parkTrailRuns",
    lines: [
      "The ridge is black. Roots you knew by day hide under the dark.",
      "Trail XP and Mental Toughness. Watch every step.",
    ],
  },
};

function clone(state) {
  return structuredClone(state);
}

function emptyXp() {
  return { overall: 0, trail: 0, marathon: 0, ultra: 0, versatile: 0 };
}

export function createNewGame({ name, gender }) {
  const clean = String(name || "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 10);
  const condition = {
    endurance: START_ENDURANCE,
    peak: START_PEAK,
    fatigue: START_FATIGUE,
    nutrition: START_NUTRITION,
    mealName: START_MEAL,
    mealQuality: START_MEAL_QUALITY,
    junk: false,
    sleepHours: START_SLEEP_HOURS,
    sleepQuality: START_SLEEP_QUALITY,
    sore: false,
    injury: null,
    // Rare morning illness. null means healthy. An old save is missing
    // this and Resume fills null. Sleep ticks the days and may roll a new one.
    sickness: null,
    // "boost", "jitter", or null. Sleep clears it. A run or a race clears it.
    coffeeNext: null,
  };
  const state = {
    version: 1,
    runner: { name: clean || "RUNNER", gender: gender === "female" ? "female" : "male" },
    xp: emptyXp(),
    attributes: { speed: 0, endurance: 0, strength: 0, recovery: 0, mental: 0 },
    condition,
    yesterday: readMeters(condition),
    calendar: {
      day: 1,
      weekday: 0,
      slot: 0,
      weekIndex: 1,
      weekMiles: 0,
      weekXp: emptyXp(),
      fatigueSamples: [START_FATIGUE],
      nutritionSamples: [START_NUTRITION],
      sleepSamples: [],
      homeMealUsed: false,
      homeSnackUsed: false,
      // How many free plates are already gone today. Sleep sets both to 0.
      homeMeals: 0,
      homeSnacks: 0,
      trainedToday: false,
      daysSinceRun: 0,
      hardWeeks: 0,
      weekPeakLost: 0,
      weekEnduranceLost: 0,
      // Bookmark in the Run Store deck. 0 is the shoe question. An old
      // save has no cursor, and the deck then uses the day number.
      shiftCursor: 0,
      // Finished shifts since wake-up. Looking at a card does not count.
      // Sleep is what sets this back to 0.
      shiftsToday: 0,
      // Tall-grass finds since wake-up. Sleep sets this back to 0.
      findsToday: 0,
      // The PT table books one treatment a day. Sleep clears it.
      clinicTreated: false,
      // Calendar day the last rare illness started. null means never.
      // The gap before the next roll uses this. An old save is missing it.
      lastIllnessDay: null,
      // Cups since wake-up. Two help. The next one jitters. Sleep zeroes it.
      coffeesToday: 0,
      // One Wi-Fi hour a day. Sleep is what opens another. Race IQ stays.
      wifiToday: false,
    },
    coins: START_COINS,
    // The town you are standing in. The cafe and the clinic read this
    // for prices. mapId is the overworld (town or road) you walk.
    city: "brick-city",
    mapId: "brick-city",
    // Cities whose models are on the shelf. Brick City only until you
    // arrive elsewhere. An old save is missing this and Resume fills
    // the same default. state.city is not this list.
    citiesReached: ["brick-city"],
    // Daily weather. Missing on an old save → clear / clear.
    weather: { today: "clear", tomorrow: "clear" },
    // Segment PRs. Missing → {}.
    segments: {},
    gear: {
      equipped: "starter",
      owned: ["starter"],
      miles: { starter: 0 },
      // One fuel slot. null means pockets only, max nutrition 100.
      carry: null,
      ownedCarry: [],
      // Empty until you buy a pair or find one in the grass.
      socks: null,
      ownedSocks: [],
      hat: null,
      ownedHats: [],
      // Running watches (Ridgeview+). Missing → none.
      watch: null,
      ownedWatches: [],
    },
    // No deal on day one. The Sponsors menu explains what is still locked.
    sponsors: emptySponsors(),
    gels: 0,
    shakes: 0,
    flasks: 0,
    // Nutrition armed for the next race by drinking a soft flask. 0 means none.
    flaskReady: 0,
    // Study points from the shop Wi-Fi. 0 on a new game and on an old save.
    raceIq: 0,
    // Lifetime Wi-Fi hours at Tangentline (and later town shops). The
    // run-club invite counts these. An old save loads as 0.
    wifiTurns: 0,
    // Neighborhood 5K personal best, "m:ss", or null if you have not
    // run the time trial. An old save is missing this and loads as null.
    records: { fiveK: null },
    energy: MAX_ENERGY,
    nappedToday: false,
    // 0, 1, or 2. The boolean above is the old save flag. Both reset on sleep.
    napsToday: 0,
    progress: {
      parkTrailRuns: 0,
      // Still counted for training history. They do not gate the half or
      // marathon; those unlocks are level + finished races in unlocks.js.
      trackRuns: 0,
      treadmillRuns: 0,
      longRuns: 0,
      yards: 0,
      mountainRuns: 0,
      fiveKFinished: false,
      tenKFinished: false,
      // Half and marathon finish flags. Missing on an old save means false.
      halfFinished: false,
      marathonFinished: false,
      // Ridgeview premier trail finishes. Missing → false.
      ridge50kFinished: false,
      ridge100kFinished: false,
      ridge100mFinished: false,
      ridge200mFinished: false,
      // Flatland backyard. Best practice loops is a number; premiers are bool.
      backyardPracticeBest: 0,
      bigsBackyardFinished: false,
      bpnGoOneMoreFinished: false,
      stormCityBackyardFinished: false,
      // Lakeport visit and races. Missing on an old save means false / null.
      lakeportVisited: false,
      lakeportBib: null,
      necklace5kFinished: false,
      hillMileFinished: false,
      lantern10kFinished: false,
      bayHalfFinished: false,
      lakefrontMarathonFinished: false,
      bannerQualifierFinished: false,
      rivalWins: 0,
      rivalLosses: 0,
      totalMiles: 0,
    },
    // Active backyard session while the loop menu is open. null when idle.
    backyardSession: null,
    // Street-race rematch timers. Empty until you race Tess, Kit, Otto, or Mara.
    rematches: {},
    // Cornerstone Pace Club. Not a member until the invite is accepted.
    runClub: {
      member: false,
      invited: false,
      lastGroupWeek: null,
      groupPaceUntilDay: null,
      gardenQuest: null,
      gardenStartParks: null,
      nightQuest: null,
      nightCityDone: false,
    },
    milestones: [],
    weeklyHistory: [],
    pendingSummary: null,
    // Pixel size of one tile when this save was written. loadSave uses it
    // to tell a v2 position (already 32px) from a v1 position (16px).
    tileSize: TILE,
    position: homeSpawn(),
    lastTicker: "",
  };
  state.milestones = milestoneTags(state);
  return state;
}

function refuse(state, lines) {
  return { ok: false, state, lines, ticker: "", summary: null };
}

function finish(before, state, lines) {
  state.milestones = milestoneTags(state);
  const ticker = formatTicker(meterDelta(readMeters(before.condition), readMeters(state.condition)));
  state.lastTicker = ticker;
  const levelBefore = levelFromXp(before.xp.overall);
  const levelAfter = runnerLevel(state);
  if (levelAfter > levelBefore) {
    lines.push(`You reached level ${levelAfter}.`);
  }
  if (!isTenKOpen(before) && isTenKOpen(state)) {
    lines.push("A notice goes up at the track: the Community 10K is open.");
  }
  if (!isHalfOpen(before) && isHalfOpen(state)) {
    lines.push("The track booth posts a new sheet: the Brick City Half is open.");
  }
  if (!isMarathonOpen(before) && isMarathonOpen(state)) {
    lines.push("A marathon banner goes up by the track. Brick City's full distance is open.");
  }
  if (!isMountainOpen(before) && isMountainOpen(state)) {
    lines.push("Ranger Quill radios the gate. The mountain trail is open.");
  }
  return { ok: true, state, lines, ticker, summary: state.pendingSummary };
}

function sample(state) {
  state.calendar.fatigueSamples.push(state.condition.fatigue);
  state.calendar.nutritionSamples.push(state.condition.nutrition);
}

export function readEnergy(state) {
  return typeof state.energy === "number" ? state.energy : MAX_ENERGY;
}

const LOW_ENERGY = "Not enough energy. Sleep at Home, or eat a gel.";

/**
 * Spending a block is what moves the clock. Two blocks is one step of the
 * day (Morning toward Night). Nutrition still drains once per block on a
 * real effort, because the old "each slot makes you hungrier" rule now
 * follows energy instead of a separate slot counter. A gel purchase passes
 * cost 0 and leaves both the bar and the clock alone.
 */
/**
 * Nutrition uses the belt/vest cap. Every other meter stays at 100.
 * A nutrition sponsor lowers the per-block drain. It does not raise the cap.
 */
function clampFood(state, value) {
  return clampMeter(value, maxNutritionFromGear(state.gear));
}

function hungerDrain(state) {
  const cut = nutritionTuning(state).drainCut;
  return Math.max(0, slotDrain(state.condition) - cut);
}

function spendEnergy(state, cost, drain) {
  const have = readEnergy(state);
  if (cost > 0 && have < cost) return false;
  state.energy = have - cost;
  if (drain && cost > 0) {
    for (let i = 0; i < cost; i += 1) {
      state.condition.nutrition = clampFood(state, state.condition.nutrition - hungerDrain(state));
    }
    if (state.condition.junk) state.condition.junk = false;
  }
  // Two spent blocks move the clock one step. Add that step onto whatever
  // the clock already says, instead of replacing it from the bar. A nap
  // puts blocks back and still moves the day forward, so replacing the
  // clock from the bar alone would rewind the nap.
  shiftSlot(state, have);
  return true;
}

/**
 * Move the clock by how many steps this energy change would have moved
 * it on its own. If the clock and the bar already agree, the result is
 * the same as slotFromEnergy. If a nap pushed the clock ahead, we keep
 * that lead and only add the new steps.
 */
function shiftSlot(state, energyBefore) {
  const before = slotFromEnergy(energyBefore);
  const after = slotFromEnergy(state.energy);
  const current = typeof state.calendar.slot === "number" ? state.calendar.slot : before;
  state.calendar.slot = Math.max(0, Math.min(5, current + (after - before)));
}

const STYLE_TRACKS = {
  road: ["marathon"],
  trail: ["trail"],
  versatile: ["versatile"],
};

/**
 * Shoe and sponsor percents land on the specialty track for this effort.
 * Overall XP is left alone so a pair of shoes cannot skip the level gates.
 * A negative shoe mod is pace only. It is not also subtracted from XP,
 * because worn-out pace and the readiness card already show that cost.
 */
function grantXp(state, xp, style) {
  const tuned = { ...(xp || {}) };
  if (style) {
    const shoe = shoeById(state.gear?.equipped);
    const shoeBoost = Math.max(0, shoe.mods?.[style] || 0);
    const factor = 1 + shoeBoost + sponsorPace(state, style).mod;
    if (factor !== 1) {
      for (const key of STYLE_TRACKS[style] || []) {
        if (tuned[key]) tuned[key] = Math.max(1, Math.round(tuned[key] * factor));
      }
    }
  }
  addXp(state, tuned);
}

function applyShoeSideEffects(state, activity) {
  const shoe = shoeById(state.gear?.equipped);
  const mods = shoe.mods || {};
  if (activity.longUltra && mods.ultraFatigue) {
    state.condition.fatigue = clampMeter(state.condition.fatigue + mods.ultraFatigue);
  }
  const extra = {};
  if (activity.style === "trail" && mods.climbing && activity.attributes?.strength) {
    extra.strength = Math.max(1, Math.round(activity.attributes.strength * mods.climbing));
  }
  if (activity.style === "road" && mods.speed && activity.attributes?.speed) {
    extra.speed = Math.max(1, Math.round(activity.attributes.speed * mods.speed));
  }
  if (Object.keys(extra).length) addAttributes(state, extra);
}

/**
 * Hats and socks. A hat trims fatigue on any session that adds fatigue.
 * That is the sun/heat bonus: there is no weather meter, so the hat
 * cannot check the sky. Socks only help a long ultra, and only after
 * the shoe's own ultra tax has been added, so the pair can offset it.
 * A recovery jog (negative fatigue) is left alone.
 */
function applyWornExtras(state, activity) {
  const hat = hatById(state.gear?.hat);
  if (hat?.heatCut && activity.fatigue > 0) {
    state.condition.fatigue = clampMeter(state.condition.fatigue - hat.heatCut);
  }
  const sock = sockById(state.gear?.socks);
  if (sock?.ultraFatigueCut && activity.longUltra && activity.fatigue > 0) {
    state.condition.fatigue = clampMeter(state.condition.fatigue - sock.ultraFatigueCut);
  }
}

function addXp(state, xp) {
  for (const key of XP_KEYS) {
    const amount = xp[key] || 0;
    if (!amount) continue;
    state.xp[key] += amount;
    state.calendar.weekXp[key] += amount;
  }
}

function addAttributes(state, attributes) {
  for (const [key, amount] of Object.entries(attributes || {})) {
    state.attributes[key] += amount;
  }
}

function addMiles(state, miles) {
  if (miles <= 0) return;
  state.progress.totalMiles = round1(state.progress.totalMiles + miles);
  state.calendar.weekMiles = round1(state.calendar.weekMiles + miles);
  const equipped = state.gear.equipped;
  // Miles land on the pair you actually wore. Worn-out shoes are what
  // nextSoreness looks at, so this is also the injury system.
  state.gear.miles[equipped] = round1((state.gear.miles[equipped] || 0) + miles);
}

function markTraining(state, activity) {
  if (activity.training) state.calendar.trainedToday = true;
  if (activity.progress) state.progress[activity.progress] += 1;
}

/**
 * Soreness is a warning, not a coin-flip. Two strikes (tired, hungry,
 * worn-out shoes, already sore, or a hard session) light the warning.
 * Training again while sore, with another strike still true, becomes a blister.
 *
 * Night runs add nightRisk strikes (NIGHT_RISK_CITY / PARK / TRAIL).
 * A Peakbeam headlamp in the hat slot cuts nightRisk by 1 (injuries.js).
 */
export function nextSoreness(state, activity) {
  // Good socks ignore the worn-out-shoe strike. The other strikes
  // (tired, hungry, a hard session, a hard week, night risk) still count.
  const shielded = Boolean(sockById(state.gear?.socks)?.blisterShield);
  const worn = shoeWear(state.gear).label === "worn out" && !shielded;
  // Headlamp lowers night risk without deleting it.
  const nightExtra = adjustedNightRisk(activity?.nightRisk, state);
  const strikes = [
    state.condition.fatigue >= 70,
    state.condition.nutrition < 30,
    worn,
    Boolean(activity.hard),
    state.calendar.hardWeeks >= 2,
  ].filter(Boolean).length + nightExtra;
  if (state.condition.sore && strikes >= 2) {
    return {
      sore: true,
      injury: {
        id: "blister",
        name: "Blister",
        daysLeft: 2,
        note: "Small speed penalty until it calms down.",
      },
    };
  }
  if (strikes >= 2) {
    return { sore: true, injury: state.condition.injury };
  }
  return { sore: state.condition.sore && strikes >= 1, injury: state.condition.injury };
}

/** Evening (3) or Night (4–5). Night runs refuse and gray out before that. */
export function isAfterDark(state) {
  return (state?.calendar?.slot ?? 0) >= NIGHT_RUN_MIN_SLOT;
}

/** How many extra soreness strikes a night run adds. 0 for day sessions. */
export function nightRiskOf(activity) {
  return Math.max(0, Number(activity?.nightRisk) || 0);
}

function applyBody(state, activity) {
  state.condition.fatigue = clampMeter(state.condition.fatigue + activity.fatigue);
  state.condition.peak = clampMeter(state.condition.peak + (activity.peak || 0));
  state.condition.endurance = clampMeter(state.condition.endurance + (activity.endurance || 0));
  state.condition.nutrition = clampFood(state, state.condition.nutrition + (activity.nutrition || 0));
  // High fatigue blunts the peak you just earned. The design is explicit:
  // peak drops when fatigue stays high.
  if (state.condition.fatigue >= 75 && (activity.peak || 0) > 0) {
    state.condition.peak = clampMeter(state.condition.peak - 2);
  }
}

const LETTER_STYLES = {
  "park-trail": "trail",
  "ridge-repeats": "trail",
  "night-trail": "trail",
  yards: "versatile",
};

export function applyRun(state, runId, rng = Math.random) {
  const activity = RUNS[runId];
  if (!activity) return refuse(state, ["That session isn't on the board."]);
  if ((runId === "ridge-repeats" || runId === "night-trail") && !isMountainOpen(state)) {
    return refuse(state, ["The ranger hasn't opened the gate."]);
  }
  // Night runs wait for Evening or Night. The menu grays them out
  // earlier; this refuses a direct perform call the same way.
  if (activity.nightRisk && !isAfterDark(state)) {
    return refuse(state, ["Night runs wait until Evening or Night. Low visibility until then."]);
  }
  // A walk (gentle) is still okay while sick. Real runs and gym work wait.
  if (isSick(state) && !activity.gentle) {
    return refuse(state, [SICKNESS_BLOCK_MESSAGE]);
  }
  if (injuryBlocksRunning(state) && !activity.gentle) {
    return refuse(state, [INJURY_BLOCK_MESSAGE]);
  }
  // The price is `slots` on the workout. Menu and charge both read it.
  const energyCost = runEnergyCost(runId);
  if (readEnergy(state) < energyCost) {
    return refuse(state, [LOW_ENERGY]);
  }
  if (state.condition.injury && (runId === "intervals" || runId === "ridge-repeats" || runId === "night-trail")) {
    return refuse(state, [`Your ${state.condition.injury.name.toLowerCase()} says no to that session.`]);
  }
  const before = state;
  const next = clone(state);
  const lines = [...activity.lines];
  // The clock reads the runner you started as, same as a race. Adding
  // this session's fatigue first would make the time you just ran
  // include the tiredness you finish with.
  if (activity.clock) lines.unshift(recordTimeTrial(next, activity.clock));
  if (next.condition.nutrition <= 0) {
    next.condition.fatigue = clampMeter(next.condition.fatigue + 6);
    lines.push("You start on empty. The workout turns into a shuffle.");
  }
  applyBody(next, activity);
  addMiles(next, activity.miles);
  grantXp(next, activity.xp, activity.style);
  addAttributes(next, activity.attributes);
  applyShoeSideEffects(next, activity);
  applyWornExtras(next, activity);
  markTraining(next, activity);
  // A long walk is recovery. Running the soreness check here would let
  // a tired, hungry day turn the walk into the session that causes the blister.
  if (!activity.gentle) {
    const sore = nextSoreness(next, activity);
    next.condition.sore = sore.sore;
    next.condition.injury = sore.injury;
    if (sore.injury && !before.condition.injury) {
      lines.push("A hot spot becomes a blister. Ease off speed work for a couple of days.");
    } else if (sore.sore && !before.condition.sore) {
      lines.push("Something feels sore. A rest day now beats a week off later.");
    }
    // Typed injuries (weather / fatigue / trail). Does not overwrite a
    // longer existing chart injury.
    const hit = maybeApplyRunInjury(next, activity, rng);
    if (hit.hit && hit.line) lines.push(hit.line);
  }
  // Watch segment logging (Ridgeview+ feature; needs a watch).
  const segLines = logSegmentsForRun(next, runId, rng);
  lines.push(...segLines);
  if (next._segmentLegendXp) {
    addXp(next, { overall: next._segmentLegendXp });
    delete next._segmentLegendXp;
  }
  const gear = gearModForStyle(next.gear, activity.style || "road");
  if (gear.wear === "worn out" && activity.miles > 0) {
    lines.push(`${gear.name} are worn out. Replace them at the Run Store.`);
  }
  // The cup is spent by this run even if the line is empty. A normal
  // workout has no finish clock, so the cup moves fatigue instead.
  // A time trial already put that same cup into the clock (finishScore).
  // Swinging fatigue too would count the coffee twice.
  if (!activity.clock) {
    const coffeeDelta = coffeeFatigueDelta(next);
    if (coffeeDelta) next.condition.fatigue = clampMeter(next.condition.fatigue + coffeeDelta);
  }
  const coffeeLine = coffeeEffectLine(next);
  if (coffeeLine) lines.push(coffeeLine);
  clearCoffee(next);
  spendEnergy(next, energyCost, true);
  sample(next);
  if (activity.miles > 0) {
    lines.push(`${round1(activity.miles)} miles in the book.`);
  }
  // Trail loops and yards do not have a finish banner. If a brand cares,
  // the note waits until tomorrow morning instead of interrupting the run.
  const letterStyle = LETTER_STYLES[activity.id];
  if (letterStyle) {
    rollOffers(next, { style: letterStyle, quality: "finish", channel: "letter" }, rng);
  }
  // Club night-city side quest watches this flag.
  if (runId === "night-city") {
    ensureRunClub(next);
    next.runClub.nightCityDone = true;
  }
  lines.push(...maybeDeliverRunClubInvite(next));
  return finish(before, next, lines);
}

export function applySleep(state, rng = Math.random) {
  const before = state;
  const next = clone(state);
  const plan = sleepPlan(next.calendar.slot);
  const wasSunday = isSunday(next.calendar.weekday);
  next.condition.fatigue = clampMeter(next.condition.fatigue - plan.relief);
  let overnight = OVERNIGHT_NUTRITION_DRAIN;
  if (next.condition.junk) overnight += 4;
  next.condition.junk = false;
  next.condition.nutrition = clampFood(next, next.condition.nutrition - overnight);
  // The floor is a minimum after sleep, not a free refill up to the vest
  // cap. A belt still decides the cap. The sponsor only stops the morning
  // from opening under its promised line.
  const floor = nutritionTuning(next).floor;
  if (floor > 0 && next.condition.nutrition < floor) {
    next.condition.nutrition = clampFood(next, floor);
  }
  next.condition.sleepHours = plan.hours;
  next.condition.sleepQuality = plan.quality;
  if (next.condition.injury) {
    next.condition.injury = { ...next.condition.injury, daysLeft: next.condition.injury.daysLeft - 1 };
    if (next.condition.injury.daysLeft <= 0) {
      next.condition.injury = null;
      next.condition.sore = false;
    }
  } else if (next.condition.sore && plan.quality !== "poor") {
    next.condition.sore = false;
  }
  // Tick the rare illness before the morning roll. A recovery morning
  // also cuts Peak, and justRecovered blocks rolling sick again today.
  const sickTick = tickSickness(next);
  const justRecovered = sickTick.recovered;

  if (!next.calendar.trainedToday) next.calendar.daysSinceRun += 1;
  else next.calendar.daysSinceRun = 0;

  const loss = detrainingDelta(next.calendar.daysSinceRun);
  next.condition.peak = clampMeter(next.condition.peak + loss.peak);
  next.condition.endurance = clampMeter(next.condition.endurance + loss.endurance);
  next.calendar.weekPeakLost += loss.peak;
  next.calendar.weekEnduranceLost += loss.endurance;

  // Overtraining: Fatigue still high after sleep relief → Peak slips.
  // Checked after relief so a good night that drops you under the
  // threshold stops the decline. Endurance is not touched. This does
  // not go into weekPeakLost (that counter is for detraining copy).
  const overtrain = applyOvertraining(next);

  // Yesterday's arrows compare against the meters you went to bed with,
  // which are still on `before`. Then we store this morning as the new baseline
  // only after the HUD has had a chance... The snapshot is bedtime, so the
  // morning arrow shows the sleep. The next activities compare with bedtime
  // until the following night replaces it.
  next.yesterday = readMeters(before.condition);

  next.calendar.sleepSamples.push(plan.hours);
  sample(next);

  const lines = [
    `You sleep ${plan.hours}h. Quality: ${plan.quality}.`,
    loss.active ? detrainingNote(next.calendar.daysSinceRun) : "You wake up in Brick City.",
  ];
  lines.push(...sickTick.lines);
  lines.push(...overtrain.lines);

  let summary = null;
  if (wasSunday) {
    summary = summarizeWeek({
      weekIndex: next.calendar.weekIndex,
      miles: next.calendar.weekMiles,
      xp: next.calendar.weekXp,
      fatigueSamples: next.calendar.fatigueSamples,
      nutritionSamples: next.calendar.nutritionSamples,
      sleepSamples: next.calendar.sleepSamples,
      hardLine: HARD_WEEK_AVG_FATIGUE,
      recoveryLine: RECOVERY_WEEK_AVG_FATIGUE,
      recoveryMiles: RECOVERY_WEEK_MIN_MILES,
      peakLost: next.calendar.weekPeakLost,
      enduranceLost: next.calendar.weekEnduranceLost,
      detrainingNote:
        next.calendar.weekPeakLost < 0
          ? `Detraining this week: Peak ${next.calendar.weekPeakLost}, Endurance ${next.calendar.weekEnduranceLost}.`
          : "No detraining this week.",
    });
    if (summary.recoveryWeek) {
      next.calendar.hardWeeks = 0;
      addXp(next, { overall: RECOVERY_WEEK_BONUS_XP, versatile: 4 });
      summary.bonusXp = RECOVERY_WEEK_BONUS_XP;
      lines.push("A real recovery week. Bonus XP for not frying yourself.");
    } else if (summary.hardWeek) {
      next.calendar.hardWeeks += 1;
      summary.bonusXp = 0;
      lines.push("That was a hard week. String a few of these together and injury risk climbs.");
    } else {
      summary.bonusXp = 0;
    }
    summary.hardWeeks = next.calendar.hardWeeks;
    next.weeklyHistory = [...next.weeklyHistory, summary].slice(-8);
    next.pendingSummary = summary;
    next.calendar.weekIndex += 1;
    next.calendar.weekMiles = 0;
    next.calendar.weekXp = emptyXp();
    next.calendar.fatigueSamples = [];
    next.calendar.nutritionSamples = [];
    next.calendar.sleepSamples = [];
    next.calendar.weekPeakLost = 0;
    next.calendar.weekEnduranceLost = 0;
  } else {
    next.pendingSummary = null;
  }

  // A morning you never clocked in still turns one card, so two days
  // don't open on the same customer. This has to happen before day++.
  // An old save has no cursor and still reads the day you are leaving.
  // Bumping after the day changes would skip an extra card.
  rollShiftOnSleep(next.calendar);
  next.calendar.day += 1;
  next.calendar.weekday = (next.calendar.weekday + 1) % 7;
  // Sleep is the only full refill. The clock goes back to Morning with it.
  next.energy = MAX_ENERGY;
  // A new morning is the only reset these counters get. There is no
  // midnight timer. "Today" means "since you last woke up", so the free
  // meals, free snacks, and naps all go back to zero together here.
  // Buying extra food with coins does not change that. Sleep still fills
  // energy to 10/10, the same as it did before naps could give blocks back.
  next.napsToday = 0;
  next.nappedToday = false;
  next.calendar.homeMeals = 0;
  next.calendar.homeSnacks = 0;
  next.calendar.homeMealUsed = false;
  next.calendar.homeSnackUsed = false;
  // Tall grass and the PT table both start the morning fresh. Buying
  // a shake does not. Only sleep does, same as meals and naps.
  next.calendar.findsToday = 0;
  next.calendar.clinicTreated = false;
  // Cups and the Wi-Fi hour start over. Race IQ stays. The pace note
  // does not keep overnight: you slept it off, and the count is zero
  // so the morning is not already jittery.
  next.calendar.coffeesToday = 0;
  next.calendar.wifiToday = false;
  next.condition.coffeeNext = null;
  next.calendar.slot = slotFromEnergy(MAX_ENERGY);
  next.calendar.trainedToday = false;
  lines.push("Energy is back to 10/10.");
  // The new morning is when a 3-day offer can die, and when a letter
  // from yesterday's trail run is sitting on the table.
  lines.push(...expireOffers(next));
  lines.push(...deliverMail(next));
  // Rare life event: one small daily roll after the gap and first week.
  // justRecovered means this sleep already cleared a sickness, so we do
  // not stack a new one on the same morning ("never twice in a row").
  lines.push(...rollSicknessOnWake(next, rng, justRecovered));
  // Weather rolls with the new morning. Tomorrow becomes today.
  const sky = advanceWeather(next, rng);
  lines.push(`Today's weather: ${weatherLabel(sky.today)}.`);
  const note = planObligation(next);
  if (note) {
    const brand = sponsorById(note.kind, note.sponsorId);
    next.sponsors.obligation = note;
    next.sponsors.seenObligation = true;
    lines.push(`${brand ? brand.name : "A sponsor"} left a note: ${note.label}. Open Sponsors to accept or skip.`);
  }
  sample(next);

  const result = finish(before, next, lines);
  result.summary = summary;
  return result;
}

export function applyNap(state) {
  // Two naps, then the couch is done until morning. Sleep is what clears
  // the count (see applySleep). A third nap is refused so rest still has
  // to become a night. There is no coin price for another nap, unlike food.
  if (napCount(state) >= NAPS_PER_DAY) {
    return refuse(state, ["You've already napped twice today. Sleep will start a new day."]);
  }
  const before = state;
  const next = clone(state);
  const had = readEnergy(next);
  next.energy = Math.min(MAX_ENERGY, had + NAP_ENERGY);
  const gained = next.energy - had;
  const fromSlot = typeof next.calendar.slot === "number" ? next.calendar.slot : slotFromEnergy(had);
  // Gaining blocks would normally walk the sky backward, because the
  // clock is "how many blocks are left". A nap is time passing, about
  // two hours, which here is one step from Morning toward Night. Step
  // the clock by hand so the refill does not undo it.
  next.calendar.slot = Math.min(5, fromSlot + 1);
  next.napsToday = napCount(state) + 1;
  next.nappedToday = true;
  next.condition.fatigue = clampMeter(next.condition.fatigue - NAP_FATIGUE_RELIEF);
  const fromLabel = slotLabel(fromSlot);
  const toLabel = slotLabel(next.calendar.slot);
  // Slot 5 is still labeled Night, so a nap that late would otherwise
  // say the day moved from Night to Night. Say it moved only when the
  // name on the clock actually changes.
  const clock = fromLabel === toLabel
    ? "The day is already at night."
    : `The day moves from ${fromLabel} to ${toLabel}.`;
  const lines = [
    gained > 0
      ? `You nap on the couch. +${gained} energy. ${clock}`
      : `You nap on the couch. Energy stays ${MAX_ENERGY}/${MAX_ENERGY}. ${clock}`,
  ];
  if (next.calendar.daysSinceRun >= 3) {
    next.condition.peak = clampMeter(next.condition.peak - NAP_PEAK_LOSS_IF_DETRAINING);
    lines.push("Extra rest while you are already detraining nicks Peak Fitness.");
  }
  sample(next);
  return finish(before, next, lines);
}

function napCount(state) {
  if (typeof state.napsToday === "number" && Number.isFinite(state.napsToday)) {
    return Math.max(0, Math.floor(state.napsToday));
  }
  return state.nappedToday ? 1 : 0;
}

export function applyPurchase(state, itemId) {
  const item = SHOP[itemId];
  if (!item) return refuse(state, ["The shelf doesn't have that."]);
  // Meals have no city. Gels, shakes, and flasks do. A locked flavor
  // stays off the counter until that city is reached.
  const fuel = FUEL[itemId];
  if (fuel) {
    const blocked = shelfBlock(fuel, state);
    if (blocked) return refuse(state, [blocked]);
  }
  // Food, gels, and gear are fueling. They cost coins, never an energy block,
  // so eating cannot make you too tired to eat. A nutrition sponsor can
  // discount the gel. The meal prices stay put.
  // Stride Fuel and BPN gels share pricedGel, so a BPN deal (or any
  // nutrition deal with a gel discount) covers both. The shake does not.
  const gel = item.kind === "gel";
  const price = gel ? pricedGel(state, item.cost) : { cost: item.cost, name: null };
  if (state.coins < price.cost) {
    return refuse(state, [`You need ${price.cost} coins. A shift at the Run Store would cover it.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= price.cost;
  const lines = [...item.lines];
  if (gel) {
    next.gels += 1;
    if (price.name) lines.push(`${price.name} covers part of the gel. You pay ${price.cost} coins.`);
  } else if (item.kind === "shake") {
    next.shakes = (next.shakes || 0) + 1;
  } else if (item.kind === "flask") {
    next.flasks = (next.flasks || 0) + 1;
  } else {
    next.condition.nutrition = clampFood(next, next.condition.nutrition + item.nutrition);
    next.condition.mealName = item.mealName;
    next.condition.mealQuality = item.mealQuality;
    next.condition.junk = item.junk;
  }
  sample(next);
  return finish(before, next, lines);
}

/**
 * One free home meal is a third of the current FOOD cap.
 * 100 does not divide by 3, so the first plate is 34 and the next two
 * are 33. Three plates from an empty bar land on the cap exactly
 * (34 + 33 + 33 = 100). A belt cap of 105 is three 35s. A vest cap of
 * 110 is 37, 37, then 36. The caller still clamps, so a meal never
 * draws the bar past the cap. A bought plate after the free three takes
 * the smaller share (33 on a 100 cap).
 */
export function homeMealPortion(cap, mealsAlreadyEaten) {
  const safeCap = Math.max(0, Math.round(Number(cap) || 0));
  const base = Math.floor(safeCap / FREE_HOME_MEALS);
  const extra = safeCap - base * FREE_HOME_MEALS;
  const index = Math.max(0, Math.floor(Number(mealsAlreadyEaten) || 0));
  if (index < extra) return base + 1;
  return base;
}

const HOME_FOOD = {
  meal: {
    mealName: "Kitchen oatmeal",
    mealQuality: "good",
    junk: false,
    countKey: "homeMeals",
    flag: "homeMealUsed",
    freeLimit: FREE_HOME_MEALS,
    price: MEAL_COIN_COST,
    noun: "meals",
    freeLines: ["Kitchen oatmeal. Free, and it is a real meal."],
    paidLine: (price) => `You buy another plate of kitchen oatmeal for ${price} coins.`,
  },
  snack: {
    nutrition: HOME_SNACK_NUTRITION,
    mealName: "Pantry snack",
    mealQuality: "poor",
    junk: true,
    countKey: "homeSnacks",
    flag: "homeSnackUsed",
    freeLimit: FREE_HOME_SNACKS,
    price: SNACK_COIN_COST,
    noun: "snacks",
    freeLines: ["A pantry snack. It fills you, then it fades."],
    paidLine: (price) => `You buy a pantry snack for ${price} coins. It fills you, then it fades.`,
  },
};

function dailyCount(calendar, key, legacyFlag) {
  const value = calendar?.[key];
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  return calendar?.[legacyFlag] ? 1 : 0;
}

/**
 * The kitchen is free and costs no energy: three meals and two snacks
 * a day. Past that, the same plate is for sale at the grocery price.
 * The grocery itself stays unlimited. Sleep is what puts the free counts
 * back to zero.
 */
export function applyHomeFood(state, kind) {
  const food = HOME_FOOD[kind];
  if (!food) return refuse(state, ["The kitchen does not have that."]);
  const eaten = dailyCount(state.calendar, food.countKey, food.flag);
  const free = eaten < food.freeLimit;
  // The free limit is a count, not a closed kitchen. Coins buy another
  // plate of the same food, which is why this refuses only when the
  // purse is short. Naps do not get this offer.
  if (!free && state.coins < food.price) {
    return refuse(state, [`Free ${food.noun} used. Buy one for ${food.price} coins?`]);
  }
  const before = state;
  const next = clone(state);
  if (!free) next.coins -= food.price;
  const gain = kind === "meal"
    ? homeMealPortion(maxNutritionFromGear(next.gear), eaten)
    : food.nutrition;
  next.condition.nutrition = clampFood(next, next.condition.nutrition + gain);
  next.condition.mealName = food.mealName;
  next.condition.mealQuality = food.mealQuality;
  next.condition.junk = food.junk;
  if (free) {
    next.calendar[food.countKey] = eaten + 1;
    // The old flag meant "the one free plate is gone". It now means the
    // whole free allowance is gone, so a reader that still checks the
    // boolean locks the free button only when you are actually out.
    next.calendar[food.flag] = next.calendar[food.countKey] >= food.freeLimit;
  }
  sample(next);
  const lines = free ? [...food.freeLines] : [food.paidLine(food.price)];
  return finish(before, next, lines);
}

/**
 * Eating a gel outside a race. The rule is strict on purpose: you need a
 * gel, and you need an empty block. At 10/10 the gel stays in the pocket
 * for a bonk. Nutrition still rises by 12 when the gel goes down.
 */
export function canEatGel(state) {
  if ((state.gels || 0) <= 0) return { ok: false, reason: "No Stride Fuel gels in the pocket." };
  if (readEnergy(state) >= MAX_ENERGY) return { ok: false, reason: "Energy is already 10/10. Save the gel for a bonk." };
  return { ok: true, reason: "" };
}

export function applyEatGel(state) {
  const check = canEatGel(state);
  if (!check.ok) return refuse(state, [check.reason]);
  const before = state;
  const next = clone(state);
  next.gels -= 1;
  const had = readEnergy(next);
  next.energy = Math.min(MAX_ENERGY, had + GEL_ENERGY);
  const bonus = nutritionTuning(next).gelBonus;
  const gain = GEL_NUTRITION + bonus;
  next.condition.nutrition = clampFood(next, next.condition.nutrition + gain);
  shiftSlot(next, had);
  const extra = bonus ? ` ${nutritionTuning(next).name} adds ${bonus} more.` : "";
  return finish(before, next, [`You eat a Stride Fuel gel. +${GEL_ENERGY} energy, +${gain} nutrition.${extra}`]);
}

export function applyShoe(state, shoeId) {
  if (!isKnownShoe(shoeId)) return refuse(state, ["The shelf doesn't have that pair."]);
  const shoe = shoeById(shoeId);
  const owned = state.gear.owned.includes(shoeId);
  // Owning the pair already (a sponsor gift, or a city you have since
  // left) lets you replace it. The lock is only on the first purchase.
  if (!owned) {
    const blocked = shelfBlock(shoe, state);
    if (blocked) return refuse(state, [blocked]);
  }
  const wornOut = shoeWear(state.gear, shoeId).ratio >= 1;
  const price = pricedShoe(state, shoeId, owned, wornOut);
  if (!owned && shoe.price <= 0) {
    return refuse(state, ["You already own the trainers you arrived in."]);
  }
  if (state.coins < price.cost) {
    return refuse(state, [`${shoe.name} costs ${price.cost} coins.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= price.cost;
  if (!owned) next.gear.owned = [...next.gear.owned, shoeId];
  next.gear.miles[shoeId] = 0;
  next.gear.equipped = shoeId;
  const dealNote = price.free
    ? " Your sponsor replaces them for free."
    : price.deal
      ? ` Sponsor price: ${price.cost} coins.`
      : "";
  const lines = owned
    ? [`You replace your ${shoe.name}. Miles reset, boosts come back.${dealNote}`]
    : [`You buy the ${shoe.name} and put them on.${dealNote}`];
  return finish(before, next, lines);
}

export function applyBuyCarry(state, carryId) {
  const item = carryById(carryId);
  if (!item) return refuse(state, ["The rack doesn't have that."]);
  const blocked = shelfBlock(item, state);
  if (blocked) return refuse(state, [blocked]);
  const owned = (state.gear.ownedCarry || []).includes(carryId);
  const price = pricedCarry(state, carryId);
  if (owned) return refuse(state, ["You already own that. Equip it from the closet."]);
  if (state.coins < price.cost) {
    return refuse(state, [`${item.name} costs ${price.cost} coins.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= price.cost;
  next.gear.ownedCarry = [...(next.gear.ownedCarry || []), carryId];
  next.gear.carry = carryId;
  // Switching to a smaller carry (vest to belt) has to pull nutrition
  // back under the new cap or the bar would sit past its maximum.
  next.condition.nutrition = clampFood(next, next.condition.nutrition);
  const dealNote = price.deal ? ` Sponsor price: ${price.cost} coins.` : "";
  return finish(before, next, [
    `You buy the ${item.name} and put it on. ${carryTradeText(item)}.${dealNote}`,
  ]);
}

export function applyEquipCarry(state, carryId) {
  const item = carryById(carryId);
  if (!item || !(state.gear.ownedCarry || []).includes(carryId)) {
    return refuse(state, ["That isn't in the closet."]);
  }
  if (state.gear.carry === carryId) return refuse(state, ["You're already wearing that."]);
  const before = state;
  const next = clone(state);
  next.gear.carry = carryId;
  next.condition.nutrition = clampFood(next, next.condition.nutrition);
  return finish(before, next, [`You put on the ${item.name}. ${carryTradeText(item)}.`]);
}

export function applyUnequipCarry(state) {
  if (!state.gear?.carry) return refuse(state, ["You aren't wearing a belt or a vest."]);
  const item = carryById(state.gear.carry);
  const before = state;
  const next = clone(state);
  next.gear.carry = null;
  next.condition.nutrition = clampFood(next, next.condition.nutrition);
  return finish(before, next, [`You take off the ${item ? item.name : "fuel carry"}. Max nutrition is 100 again.`]);
}

export function applyEquip(state, shoeId) {
  if (!state.gear.owned.includes(shoeId)) {
    return refuse(state, ["Those aren't in the closet."]);
  }
  if (state.gear.equipped === shoeId) {
    return refuse(state, ["You're already wearing those."]);
  }
  const before = state;
  const next = clone(state);
  next.gear.equipped = shoeId;
  return finish(before, next, [`You lace up the ${shoeById(shoeId).name}.`]);
}

export function applyShift(state, jobId, choiceId) {
  // resolveShift picks the original scene for an old shoes/stock/gait
  // id, and today's card for everything else. The choice is looked up
  // only on that card, so a coin value from a different question can't
  // sneak through.
  const scenario = resolveShift(state, jobId);
  if (!scenario) return refuse(state, ["That shift isn't on the board."]);
  const choice = scenario.choices.find((item) => item.id === choiceId);
  if (!choice) return refuse(state, ["Pick one of the options."]);
  if (readEnergy(state) < SHIFT_ENERGY) {
    return refuse(state, [LOW_ENERGY]);
  }
  const before = state;
  const next = clone(state);
  next.coins += choice.coins;
  next.condition.fatigue = clampMeter(next.condition.fatigue + 4);
  spendEnergy(next, SHIFT_ENERGY, true);
  noteShiftWorked(next.calendar);
  sample(next);
  return finish(before, next, [choice.reply, `You earn ${choice.coins} coins.`]);
}

function scaleXp(xp, factor) {
  const scaled = {};
  for (const key of XP_KEYS) {
    if (xp[key]) scaled[key] = Math.max(1, Math.round(xp[key] * factor));
  }
  return scaled;
}

const BONK_PROMPT = "You're starting to bonk! Eat a Stride Fuel gel before the bonk completes?";

function gelChoicePending(state, threat, choice) {
  return Boolean(threat.bonk && (state.gels || 0) > 0 && choice !== "eat" && choice !== "decline");
}

/**
 * The gel goes down after the effort is paid, then gives one block back
 * (never past 10) and 12 nutrition. Calling it only on the "eat" choice
 * keeps the decline path a pure bonk.
 */
function applyRescueGel(state) {
  state.gels -= 1;
  const bonus = nutritionTuning(state).gelBonus;
  state.condition.nutrition = clampFood(state, state.condition.nutrition + GEL_NUTRITION + bonus);
  const had = readEnergy(state);
  state.energy = Math.min(MAX_ENERGY, had + GEL_ENERGY);
  shiftSlot(state, had);
}

function flaskBonus(state) {
  const value = state?.flaskReady;
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

function addRaceFuel(state) {
  // The flask is drunk at the gun, then cleared, even if the race goes
  // badly. It was already in the bottle. A sponsor's race fuel stacks.
  const bonus = (nutritionTuning(state).raceFuel || 0) + flaskBonus(state);
  if (flaskBonus(state)) state.flaskReady = 0;
  if (!bonus) return 0;
  state.condition.nutrition = clampFood(state, state.condition.nutrition + bonus);
  return bonus;
}

function raceStartNutrition(state) {
  const bonus = (nutritionTuning(state).raceFuel || 0) + flaskBonus(state);
  if (!bonus) return state.condition.nutrition;
  return Math.min(maxNutritionFromGear(state.gear), state.condition.nutrition + bonus);
}

export function applyRace(state, raceId, roll = 0.5, choice, rng = Math.random) {
  const race = RACES[raceId];
  if (!race) return refuse(state, ["That race isn't on the calendar."]);
  if (isSick(state)) {
    return refuse(state, [SICKNESS_BLOCK_MESSAGE]);
  }
  if (injuryBlocksRunning(state)) {
    return refuse(state, [INJURY_BLOCK_MESSAGE]);
  }
  if (raceId === "10k" && !isTenKOpen(state)) {
    return refuse(state, [`The Community 10K is still locked. ${entryNeedsMessage(tenKStatus(state).needs)}`]);
  }
  if (raceId === "half" && !isHalfOpen(state)) {
    return refuse(state, [`The Brick City Half is still locked. ${entryNeedsMessage(halfStatus(state).needs)}`]);
  }
  if (raceId === "marathon" && !isMarathonOpen(state)) {
    return refuse(state, [`The Brick City Marathon is still locked. ${entryNeedsMessage(marathonStatus(state).needs)}`]);
  }
  if (TRAIL_RACE_ORDER.includes(raceId) && !isTrailRaceOpen(state, raceId)) {
    return refuse(state, [`${race.name} is still locked. ${trailRaceNeedsMessage(state, raceId)}`]);
  }
  if (LAKEPORT_RACE_ORDER.includes(raceId) && !isLakeportRaceOpen(state, raceId)) {
    return refuse(state, [`${race.name} is still locked. ${lakeportRaceNeedsMessage(state, raceId)}`]);
  }
  const energyCost = race.energy || 1;
  if (readEnergy(state) < energyCost) {
    return refuse(state, [LOW_ENERGY]);
  }
  const threat = judgeBonk({
    nutrition: raceStartNutrition(state),
    sleepQuality: state.condition.sleepQuality,
    fatigue: state.condition.fatigue,
    roll,
    km: race.km,
    chance: bonkThreshold(readRaceIq(state)),
  });
  if (gelChoicePending(state, threat, choice)) {
    return { ok: true, needsChoice: true, state, lines: [BONK_PROMPT], ticker: "", summary: null };
  }
  const rescued = Boolean(threat.bonk && choice === "eat" && (state.gels || 0) > 0);
  const before = state;
  const next = clone(state);
  const lines = [];
  let celebrate = false;
  let speaker = null;
  let quality = null;
  const firstMarathon = raceId === "marathon" && !Boolean(before.progress.marathonFinished);
  const trailFlag = trailRaceFinishedFlag(raceId);
  const firstTrail = trailFlag && !Boolean(before.progress[trailFlag]);
  const lakeFlag = lakeportRaceFinishedFlag(raceId);
  const firstLake = lakeFlag && race.premier && !Boolean(before.progress?.[lakeFlag]);
  const fuel = addRaceFuel(next);
  if (fuel) lines.push(`${nutritionTuning(next).name} tops you up with ${fuel} nutrition at the gun.`);
  if (threat.bonk && !rescued && threat.dnf) {
    lines.push("Your stomach drops halfway down Brick Street.");
    lines.push("The world narrows to your shoes. You walk. DNF.");
    lines.push("Fitness was never the problem. Fuel and sleep were.");
    if ((state.gels || 0) === 0) lines.push("A Stride Fuel gel could have saved this.");
    addXp(next, race.dnfXp);
    next.condition.fatigue = clampMeter(next.condition.fatigue + race.dnfFatigue);
    next.condition.nutrition = clampFood(next, next.condition.nutrition - 12);
    addMiles(next, round1(race.miles / 2));
  } else if (threat.bonk && !rescued && threat.slowFinish) {
    lines.push("You bonk with the finish banner in sight and jog it in.");
    lines.push(`${flavorTime(race, 0, true)}. It counts, barely. Half credit, no prize purse.`);
    grantXp(next, scaleXp(race.xp, 0.5), race.style);
    addAttributes(next, scaleAttributes(race.attributes, 0.5));
    next.condition.fatigue = clampMeter(next.condition.fatigue + race.fatigue);
    next.condition.nutrition = clampFood(next, next.condition.nutrition + race.nutrition);
    next.condition.peak = clampMeter(next.condition.peak + Math.round(race.peak / 2));
    next.condition.endurance = clampMeter(next.condition.endurance + 1);
    addMiles(next, race.miles);
    markRaceFinished(next, raceId);
    if ((state.gels || 0) === 0) lines.push("A Stride Fuel gel could have saved this.");
    // Jogging it in is a finish, not a win. No confetti.
    quality = "finish";
  } else {
    const form = finishScore(next, race);
    quality = finishQuality(form);
    const time = flavorTime(race, form, false);
    lines.push(rescued
      ? `The gel hits before the bonk does. You finish the ${race.name} in ${time}.`
      : `You finish the ${race.name} in ${time}.`);
    lines.push("The result board gets your name, and your pockets get coins.");
    grantXp(next, race.xp, race.style);
    addAttributes(next, race.attributes);
    next.coins += race.coins;
    payRaceCoins(next, lines);
    next.condition.fatigue = clampMeter(next.condition.fatigue + race.fatigue);
    next.condition.nutrition = clampFood(next, next.condition.nutrition + race.nutrition);
    next.condition.peak = clampMeter(next.condition.peak + race.peak);
    next.condition.endurance = clampMeter(next.condition.endurance + race.endurance);
    addMiles(next, race.miles);
    markRaceFinished(next, raceId);
  }
  if (quality) {
    // A DNF never gets here. Jogging it in still counts: you wore the
    // kit to the finish, or you didn't. Settling first means a dropped
    // brand is already on the long cooldown before anyone else offers.
    settleWearObligation(next, lines);
    const notice = noticeBrands(next, lines, { style: race.style, quality, channel: "finish" }, rng);
    speaker = notice.speaker;
    celebrate = quality === "win";
    // First marathon finish is the milestone moment even on a slow day.
    // Confetti and a short booth line mark it once; later finishes skip it.
    if (firstMarathon && next.progress.marathonFinished) {
      lines.push("The booth hangs a brick-red ribbon. First Brick City Marathon, done.");
      lines.push("The Marathon Running track will remember this mile.");
      celebrate = true;
      if (!speaker) speaker = "Track booth";
    }
    if (firstTrail && trailFlag && next.progress[trailFlag]) {
      lines.push(`First ${race.name} finish. The ridge remembers.`);
      celebrate = true;
      if (!speaker) speaker = "Ridgeview booth";
    }
    if (firstLake && lakeFlag && next.progress[lakeFlag]) {
      lines.push(`First ${race.name}. Banner Street keeps the time.`);
      celebrate = true;
      if (!speaker) speaker = "Riverbend booth";
    }
  }
  next.calendar.trainedToday = true;
  const sore = nextSoreness(next, { hard: true, style: race.style, id: raceId, nightRisk: 0 });
  next.condition.sore = sore.sore;
  next.condition.injury = sore.injury;
  const hit = maybeApplyRunInjury(next, { hard: true, style: race.style, id: raceId }, rng);
  if (hit.hit && hit.line) lines.push(hit.line);
  const segLines = logSegmentsForRun(next, raceId, rng);
  lines.push(...segLines);
  if (next._segmentLegendXp) {
    addXp(next, { overall: next._segmentLegendXp });
    delete next._segmentLegendXp;
  }
  // The cup was for this start, bonk or not. Read the line before clearing.
  const coffeeLine = coffeeEffectLine(next);
  if (coffeeLine) lines.push(coffeeLine);
  clearCoffee(next);
  spendEnergy(next, energyCost, true);
  // Multi-day ultras: advance calendar days after the effort.
  const daysCost = Number(race.daysCost) || 0;
  if (daysCost > 0 && quality) {
    next.calendar.day += daysCost;
    next.calendar.weekday = (next.calendar.weekday + daysCost) % 7;
    lines.push(`The effort spans ${daysCost + 1} days on the calendar.`);
  }
  if (rescued) applyRescueGel(next);
  sample(next);
  lines.push(...maybeDeliverRunClubInvite(next));
  return withNotice(finish(before, next, lines), celebrate, speaker);
}

/** Stamp the finish flag for this race id. DNF never calls this. */
function markRaceFinished(state, raceId) {
  if (raceId === "5k") state.progress.fiveKFinished = true;
  if (raceId === "10k") state.progress.tenKFinished = true;
  if (raceId === "half") state.progress.halfFinished = true;
  if (raceId === "marathon") state.progress.marathonFinished = true;
  const trailFlag = trailRaceFinishedFlag(raceId);
  if (trailFlag) state.progress[trailFlag] = true;
  const lakeFlag = lakeportRaceFinishedFlag(raceId);
  if (lakeFlag) state.progress[lakeFlag] = true;
}

function noticeBrands(state, lines, event, rng) {
  const rolled = rollOffers(state, event, rng);
  lines.push(...rolled.lines);
  if (rolled.created.length === 1) {
    const sponsor = sponsorById(rolled.created[0].kind, rolled.created[0].id);
    return { speaker: sponsor ? `${sponsor.name} rep` : "Finish line" };
  }
  if (rolled.created.length > 1) return { speaker: "Finish line" };
  return { speaker: null };
}

function withNotice(result, celebrate, speaker) {
  if (celebrate) result.celebrate = true;
  if (speaker) result.speaker = speaker;
  return result;
}

function scaleAttributes(attributes, factor) {
  const scaled = {};
  for (const [key, amount] of Object.entries(attributes)) {
    scaled[key] = Math.max(1, Math.round(amount * factor));
  }
  return scaled;
}

export function applyRival(state, roll = 0.5, choice, rng = Math.random) {
  if (isSick(state)) {
    return refuse(state, [SICKNESS_BLOCK_MESSAGE]);
  }
  const energyCost = RIVAL.energy || 1;
  if (readEnergy(state) < energyCost) {
    return refuse(state, [LOW_ENERGY]);
  }
  const threat = judgeBonk({
    nutrition: raceStartNutrition(state),
    sleepQuality: state.condition.sleepQuality,
    fatigue: state.condition.fatigue,
    roll,
    km: 5,
    chance: bonkThreshold(readRaceIq(state)),
  });
  if (gelChoicePending(state, threat, choice)) {
    return { ok: true, needsChoice: true, state, lines: [BONK_PROMPT], ticker: "", summary: null };
  }
  const rescued = Boolean(threat.bonk && choice === "eat" && (state.gels || 0) > 0);
  const before = state;
  const next = clone(state);
  const lines = [`Remy Calder, ${RIVAL.title}, toes the line beside you.`];
  let speaker = null;
  const fuel = addRaceFuel(next);
  if (fuel) lines.push(`${nutritionTuning(next).name} tops you up with ${fuel} nutrition at the gun.`);
  let win = false;
  let finished = true;
  if (threat.bonk && !rescued && threat.dnf) {
    finished = false;
    lines.push("You bonk before the second bend. Remy jogs it in and waits, arms folded.");
    lines.push("DNF. Remy doesn't gloat. Much.");
    if ((state.gels || 0) === 0) lines.push("A Stride Fuel gel could have saved this.");
    addXp(next, RIVAL.loseXp);
    next.progress.rivalLosses += 1;
  } else if (threat.bonk && !rescued) {
    lines.push("You bonk on the last straight and Remy nips you at the line.");
    if ((state.gels || 0) === 0) lines.push("A Stride Fuel gel could have saved this.");
    addXp(next, RIVAL.loseXp);
    next.progress.rivalLosses += 1;
  } else {
    const scores = rivalScores(next, roll);
    win = scores.win;
    if (rescued) lines.push("The gel lands before your stomach does. The mile is a race again.");
    if (win) {
      lines.push("You hold the bend and kick past the kicker. Remy laughs, out of breath.");
      lines.push("A win. Coins, pride, and a little Marathon XP.");
      grantXp(next, RIVAL.winXp, "road");
      addAttributes(next, RIVAL.winAttributes);
      next.coins += RIVAL.coins;
      payRaceCoins(next, lines);
      next.progress.rivalWins += 1;
    } else {
      lines.push("Remy kicks with 100 meters left and you don't have an answer.");
      lines.push("A loss still teaches. A little XP, and a reason to come back.");
      addXp(next, RIVAL.loseXp);
      addAttributes(next, RIVAL.loseAttributes);
      next.progress.rivalLosses += 1;
    }
  }
  next.condition.fatigue = clampMeter(next.condition.fatigue + RIVAL.fatigue);
  next.condition.nutrition = clampFood(next, next.condition.nutrition + RIVAL.nutrition);
  next.condition.peak = clampMeter(next.condition.peak + (win ? RIVAL.peak : 1));
  addMiles(next, RIVAL.miles);
  next.calendar.trainedToday = true;
  const coffeeLine = coffeeEffectLine(next);
  if (coffeeLine) lines.push(coffeeLine);
  clearCoffee(next);
  spendEnergy(next, energyCost, true);
  if (rescued) applyRescueGel(next);
  sample(next);
  // A loss is still a race. The wear note looks at the belt or vest,
  // not at who won. A DNF did not finish the race the note asked for.
  if (finished) settleWearObligation(next, lines);
  // Beating Remy is a boss win. The offer is guaranteed when a road
  // brand is eligible. A loss does not draw anybody.
  if (win) {
    speaker = noticeBrands(next, lines, { style: "road", quality: "win", channel: "finish" }, rng).speaker;
  }
  return withNotice(finish(before, next, lines), win, speaker);
}

/**
 * Optional street / trail duel. Soft XP, rematch timer, never a story gate.
 */
export function applyStreetRace(state, opponentId, roll = 0.5, choice) {
  const opponent = streetOpponentById(opponentId);
  if (!opponent) return refuse(state, ["Nobody is lined up."]);
  if (isSick(state)) return refuse(state, [SICKNESS_BLOCK_MESSAGE]);
  if (readEnergy(state) < STREET_RACE_ENERGY) return refuse(state, [LOW_ENERGY]);
  const threat = judgeBonk({
    nutrition: raceStartNutrition(state),
    sleepQuality: state.condition.sleepQuality,
    fatigue: state.condition.fatigue,
    roll,
    km: 5,
    chance: bonkThreshold(readRaceIq(state)),
  });
  if (gelChoicePending(state, threat, choice)) {
    return { ok: true, needsChoice: true, state, lines: [BONK_PROMPT], ticker: "", summary: null };
  }
  const rescued = Boolean(threat.bonk && choice === "eat" && (state.gels || 0) > 0);
  const before = state;
  const next = clone(state);
  const rematch = hasRacedBefore(next, opponent.id);
  const lines = [
    rematch
      ? `${opponent.name} grins. "Rematch. Just for fun."`
      : `${opponent.name}, ${opponent.title}, toes a short line with you.`,
  ];
  let win = false;
  if (threat.bonk && !rescued && threat.dnf) {
    lines.push(`You bonk early. ${opponent.name} jogs it in and waits.`);
    addXp(next, STREET_RACE.loseXp);
  } else if (threat.bonk && !rescued) {
    lines.push(`You fade. ${opponent.name} takes it at the line.`);
    addXp(next, STREET_RACE.loseXp);
  } else {
    const scores = streetRaceScores(next, opponent, roll);
    win = scores.win;
    if (rescued) lines.push("The gel lands. The short race is a race again.");
    if (win) {
      lines.push(`You hold form and edge ${opponent.name}.`);
      grantXp(next, STREET_RACE.winXp, opponent.style === "trail" ? "trail" : "road");
      addAttributes(next, STREET_RACE.winAttributes);
      next.coins += STREET_RACE.coins;
      payRaceCoins(next, lines);
    } else {
      lines.push(`${opponent.name} kicks late. You learn something anyway.`);
      addXp(next, STREET_RACE.loseXp);
      addAttributes(next, STREET_RACE.loseAttributes);
    }
  }
  next.condition.fatigue = clampMeter(next.condition.fatigue + STREET_RACE.fatigue);
  next.condition.nutrition = clampFood(next, next.condition.nutrition + STREET_RACE.nutrition);
  next.condition.peak = clampMeter(next.condition.peak + (win ? STREET_RACE.peak : 1));
  addMiles(next, STREET_RACE.miles);
  next.calendar.trainedToday = true;
  const coffeeLine = coffeeEffectLine(next);
  if (coffeeLine) lines.push(coffeeLine);
  clearCoffee(next);
  spendEnergy(next, STREET_RACE_ENERGY, true);
  if (rescued) applyRescueGel(next);
  noteStreetRace(next, opponent.id);
  lines.push("They'll offer an optional rematch in about 1–2 in-game weeks. Never required.");
  sample(next);
  return withNotice(finish(before, next, lines), win, null);
}

function ensureRunClub(state) {
  if (!state.runClub || typeof state.runClub !== "object") {
    state.runClub = {
      member: false,
      invited: false,
      lastGroupWeek: null,
      groupPaceUntilDay: null,
      gardenQuest: null,
      gardenStartParks: null,
      nightQuest: null,
      nightCityDone: false,
    };
  }
  return state.runClub;
}

/**
 * When the three invite rules are newly met, stamp invited and return
 * dialogue lines. Idempotent: already invited means silence.
 */
export function maybeDeliverRunClubInvite(state) {
  ensureRunClub(state);
  if (state.runClub.invited || state.runClub.member) return [];
  if (!runClubInviteReady(state)) return [];
  state.runClub.invited = true;
  return [
    `A note finds you from ${RUN_CLUB_NAME}.`,
    "Lina Shore at the east gazebo: you've finished the Brick City 5K and 10K, and you've put in five Wi-Fi hours at Tangentline. The club is invite-only. Come by when you want in.",
  ];
}

export function applyRunClubJoin(state) {
  ensureRunClub(state);
  if (state.runClub.member) {
    return refuse(state, [`You're already in ${RUN_CLUB_NAME}.`]);
  }
  if (!runClubInviteReady(state) && !state.runClub.invited) {
    return refuse(state, [
      `${RUN_CLUB_NAME} is invite-only.`,
      `Finish the Brick City 5K and 10K, and spend ${RUN_CLUB_WIFI_TURNS} Wi-Fi hours at Tangentline Roasters (total, not consecutive).`,
    ]);
  }
  const before = state;
  const next = clone(state);
  ensureRunClub(next);
  next.runClub.member = true;
  next.runClub.invited = true;
  next.runClub.nightQuest = "started";
  return finish(before, next, [
    `Lina Shore stamps your name into ${RUN_CLUB_NAME}.`,
    "Weekly group runs meet here. Tips from Drew and Sable. Optional side work if you want it.",
    runClubSegmentTip(next),
  ]);
}

export function applyRunClubGroup(state) {
  if (!isRunClubMember(state)) {
    return refuse(state, [`Join ${RUN_CLUB_NAME} first.`]);
  }
  if (!groupRunAvailable(state)) {
    return refuse(state, ["The group already ran this week. Come back next week."]);
  }
  if (isSick(state)) return refuse(state, [SICKNESS_BLOCK_MESSAGE]);
  if (readEnergy(state) < RUN_CLUB_GROUP_ENERGY) return refuse(state, [LOW_ENERGY]);
  const before = state;
  const next = clone(state);
  ensureRunClub(next);
  next.runClub.lastGroupWeek = next.calendar.weekIndex;
  next.runClub.groupPaceUntilDay = next.calendar.day + RUN_CLUB_GROUP_PACE_DAYS;
  grantXp(next, RUN_CLUB_GROUP_XP, "road");
  addAttributes(next, RUN_CLUB_GROUP_ATTRIBUTES);
  addMiles(next, RUN_CLUB_GROUP_MILES);
  next.condition.fatigue = clampMeter(next.condition.fatigue + RUN_CLUB_GROUP_FATIGUE);
  next.condition.nutrition = clampFood(next, next.condition.nutrition + RUN_CLUB_GROUP_NUTRITION);
  next.condition.peak = clampMeter(next.condition.peak + 2);
  next.condition.endurance = clampMeter(next.condition.endurance + 1);
  next.calendar.trainedToday = true;
  spendEnergy(next, RUN_CLUB_GROUP_ENERGY, true);
  sample(next);
  return finish(before, next, [
    `${RUN_CLUB_NAME} group run. Easy miles, real talk.`,
    `+${RUN_CLUB_GROUP_XP.overall} XP. A small pace bump holds for ${RUN_CLUB_GROUP_PACE_DAYS} days.`,
  ]);
}

export function applyGardenQuestStart(state) {
  const before = state;
  const next = clone(state);
  ensureRunClub(next);
  if (next.runClub.gardenQuest === "done") {
    return refuse(state, ["Pia already thanked you for the garden loops."]);
  }
  if (next.runClub.gardenQuest === "started") {
    return refuse(state, [
      `Still need ${RUN_CLUB_GARDEN_PARK_RUNS} park trail loops after you took the ask. Check in when you're done.`,
    ]);
  }
  next.runClub.gardenQuest = "started";
  next.runClub.gardenStartParks = next.progress.parkTrailRuns || 0;
  return finish(before, next, [
    "Pia Moss: the community garden wants foot traffic on the park trail.",
    `Run the park trail ${RUN_CLUB_GARDEN_PARK_RUNS} more times, then come back.`,
  ]);
}

export function applyGardenQuestTurnIn(state) {
  ensureRunClub(state);
  if (state.runClub.gardenQuest !== "started") {
    return refuse(state, ["Pia doesn't have a chore open for you."]);
  }
  const start = typeof state.runClub.gardenStartParks === "number" ? state.runClub.gardenStartParks : 0;
  const done = (state.progress.parkTrailRuns || 0) - start;
  if (done < RUN_CLUB_GARDEN_PARK_RUNS) {
    return refuse(state, [
      `Park trail progress: ${Math.max(0, done)}/${RUN_CLUB_GARDEN_PARK_RUNS}. Keep looping.`,
    ]);
  }
  const before = state;
  const next = clone(state);
  ensureRunClub(next);
  next.runClub.gardenQuest = "done";
  next.coins += RUN_CLUB_GARDEN_COIN_REWARD;
  return finish(before, next, [
    `Pia counts your loops and presses ${RUN_CLUB_GARDEN_COIN_REWARD} coins into your hand.`,
    "The garden beds look less lonely.",
  ]);
}

export function applyNightQuestStart(state) {
  if (!isRunClubMember(state)) {
    return refuse(state, ["Lina only hands night homework to members."]);
  }
  const before = state;
  const next = clone(state);
  ensureRunClub(next);
  if (next.runClub.nightQuest === "done") {
    return refuse(state, ["You already filed the night-city report with Lina."]);
  }
  next.runClub.nightQuest = "started";
  next.runClub.nightCityDone = Boolean(next.runClub.nightCityDone);
  return finish(before, next, [
    "Lina: take one night city run when Evening hits, then tell me how the lamps felt.",
  ]);
}

export function applyNightQuestTurnIn(state) {
  ensureRunClub(state);
  if (!isRunClubMember(state)) return refuse(state, ["Members only."]);
  if (state.runClub.nightQuest === "done") {
    return refuse(state, ["Already turned in."]);
  }
  if (!state.runClub.nightCityDone) {
    return refuse(state, ["Finish a night city run first (Evening or later on the activity board / town)."]);
  }
  const before = state;
  const next = clone(state);
  ensureRunClub(next);
  next.runClub.nightQuest = "done";
  next.coins += RUN_CLUB_NIGHT_CITY_COIN_REWARD;
  return finish(before, next, [
    `Lina nods. "Lamp light counts." +${RUN_CLUB_NIGHT_CITY_COIN_REWARD} coins.`,
  ]);
}

function sponsorField(kind) {
  if (kind === "nutrition") return "nutrition";
  if (kind === "gear") return "gear";
  return "shoe";
}

function slotName(field) {
  if (field === "nutrition") return "nutrition";
  if (field === "gear") return "gear";
  return "shoe";
}

function clearStoredTerms(sponsors, field) {
  if (field === "shoe") sponsors.shoeTerms = null;
  if (field === "gear") sponsors.gearTerms = null;
}

function payRaceCoins(state, lines) {
  const shoe = shoeDealNumbers(state);
  if (shoe?.raceCoins) {
    state.coins += shoe.raceCoins;
    lines.push(`${shoe.name} adds ${shoe.raceCoins} coins for the finish.`);
  }
  const gear = gearDealNumbers(state);
  if (gear?.raceCoins) {
    state.coins += gear.raceCoins;
    lines.push(`${gear.name} adds ${gear.raceCoins} coins for the finish.`);
  }
}

/**
 * The gear note is not a photo shoot. It is checked when a race is
 * actually finished. Wearing their belt or vest pays the note and
 * raises standing. Racing in something else is a skip. A DNF does not
 * call this, so the note waits for a race you finish.
 */
function settleWearObligation(state, lines) {
  const job = state.sponsors?.obligation;
  if (!job || job.kind !== "gear" || job.task !== "wear") return;
  if (state.sponsors.gear !== job.sponsorId) {
    state.sponsors.obligation = null;
    return;
  }
  const sponsor = sponsorById("gear", job.sponsorId);
  if (!sponsor) return;
  const item = carryById(state.gear?.carry);
  const wearing = Boolean(item && sponsor.brands.includes(item.brand));
  if (wearing) {
    const standing = clampStanding(standingOf(state, job.sponsorId) + STANDING_ACCEPT);
    state.sponsors.standing[job.sponsorId] = standing;
    state.sponsors.obligation = null;
    state.coins += job.pay;
    lines.push(`${sponsor.name} sees the ${item.name}. Wear obligation done. You earn ${job.pay} coins. Standing is ${standing}.`);
    return;
  }
  const standing = clampStanding(standingOf(state, job.sponsorId) - STANDING_SKIP);
  state.sponsors.standing[job.sponsorId] = standing;
  state.sponsors.obligation = null;
  lines.push(`You finished without a ${sponsor.name} belt or vest. Standing falls to ${standing}.`);
  if (standing < STANDING_DROP) {
    state.sponsors.gear = null;
    state.sponsors.gearTerms = null;
    setCooldown(state, job.sponsorId, COOLDOWN_LEAVE);
    lines.push(`${sponsor.name} drops the deal. They will not offer again for ${COOLDOWN_LEAVE} days.`);
  } else if (standing < STANDING_WARN) {
    lines.push(`${sponsor.name} warns you. Skip another and they may walk.`);
  }
}

function giveStarterCarry(state, sponsor, lines) {
  const gift = carryById(sponsor.starter);
  if (!gift) return;
  // No shelfBlock here. A sponsor can hand you a belt the store still
  // has locked. The deal is the gift. The counter is the purchase.
  if (!Array.isArray(state.gear.ownedCarry)) state.gear.ownedCarry = [];
  const already = state.gear.ownedCarry.includes(gift.id);
  if (!already) state.gear.ownedCarry = [...state.gear.ownedCarry, gift.id];
  const wasOn = state.gear.carry === gift.id;
  state.gear.carry = gift.id;
  // A vest you were wearing can be taller than the new belt's cap.
  // Pull the bar back so it cannot sit past the new maximum.
  state.condition.nutrition = clampFood(state, state.condition.nutrition);
  if (wasOn) {
    lines.push(`You are already wearing the ${gift.name}.`);
  } else if (already) {
    lines.push(`You already own the ${gift.name}. You put it on.`);
  } else {
    lines.push(`${sponsor.name} includes a ${gift.name}. You put it on.`);
  }
}

export function applySignSponsor(state, kind, id) {
  const sponsor = sponsorById(kind, id);
  if (!sponsor) return refuse(state, ["That brand is not offering a deal."]);
  const before = state;
  const next = clone(state);
  if (!next.sponsors) next.sponsors = emptySponsors();
  // A note that already aged out cannot be accepted. Expiry also starts
  // the short cooldown, same as letting it sit.
  const expired = expireOffers(next);
  const offer = liveOffer(next, kind);
  if (!offer || offer.id !== id) {
    const why = expired[0] || "They have not made an offer. Brands ask you. You do not sign from the list.";
    // An expired note has to stay expired. refuse(state) would throw
    // the cooldown away because it hands back the object from before.
    return refuse(expired.length ? next : state, [why]);
  }
  const status = gateStatus(next, sponsor);
  if (!status.open) {
    return refuse(state, [`Not yet. ${status.needs.filter((need) => !need.ok).map((need) => `${need.label} (${need.have})`).join(" ")}`]);
  }
  const field = sponsorField(kind);
  if (next.sponsors[field] === id) {
    return refuse(state, [`You already have a ${sponsor.name} deal.`]);
  }
  const previous = sponsorById(kind, next.sponsors[field]);
  next.sponsors[field] = id;
  next.sponsors.offers[kind] = null;
  if (field === "shoe") {
    next.sponsors.shoeTerms = { discount: offer.discount, raceCoins: offer.raceCoins };
  }
  if (field === "gear") {
    next.sponsors.gearTerms = { discount: offer.discount, raceCoins: offer.raceCoins };
  }
  // Leaving a brand for another one is the long cooldown. The closet
  // stays. They just will not call for two weeks.
  if (previous && previous.id !== id) {
    setCooldown(next, previous.id, COOLDOWN_LEAVE);
  }
  // A dropped deal sits under STANDING_DROP. Signing again starts clean.
  // Switching back to a deal you only paused keeps the standing you had.
  const previousStanding = next.sponsors.standing?.[id];
  if (typeof previousStanding !== "number" || previousStanding < STANDING_DROP) {
    next.sponsors.standing[id] = STANDING_START;
  }
  if (next.sponsors.obligation && next.sponsors.obligation.kind === field && next.sponsors.obligation.sponsorId !== id) {
    next.sponsors.obligation = null;
  }
  const lines = [];
  if (previous) {
    lines.push(`The ${previous.name} deal ends. Gear you already own stays in the closet. ${previous.name} will not offer again for ${COOLDOWN_LEAVE} days.`);
  }
  lines.push(`You accept ${sponsor.name}. Standing is ${next.sponsors.standing[id]}. Only one ${slotName(field)} sponsor at a time.`);
  if (field === "nutrition") lines.push(nutritionPerkText(sponsor));
  else if (field === "gear") lines.push(gearPerkText(sponsor, next.sponsors.gearTerms));
  else lines.push(shoePerkText(sponsor, next.sponsors.shoeTerms));
  if (field === "gear") giveStarterCarry(next, sponsor, lines);
  return finish(before, next, lines);
}

export function applyDeclineOffer(state, kind) {
  const before = state;
  const next = clone(state);
  if (!next.sponsors) next.sponsors = emptySponsors();
  const expired = expireOffers(next);
  const offer = liveOffer(next, kind);
  if (!offer) {
    return refuse(expired.length ? next : state, [expired[0] || "No offer to decline."]);
  }
  const sponsor = sponsorById(kind, offer.id);
  next.sponsors.offers[kind] = null;
  setCooldown(next, offer.id, COOLDOWN_PASS);
  return finish(before, next, [`You decline ${sponsor?.name || "the offer"}. They will not ask again for ${COOLDOWN_PASS} days.`]);
}

export function applyEndSponsor(state, kind) {
  const field = sponsorField(kind);
  const current = sponsorById(kind, state.sponsors?.[field]);
  if (!current) return refuse(state, ["You don't have that kind of deal."]);
  const before = state;
  const next = clone(state);
  next.sponsors[field] = null;
  clearStoredTerms(next.sponsors, field);
  if (next.sponsors.obligation?.kind === field) next.sponsors.obligation = null;
  // Ending it yourself is the short wait, not the 14-day leave. They
  // can come back after a week if a result earns it.
  setCooldown(next, current.id, COOLDOWN_PASS);
  return finish(before, next, [`You end the ${current.name} deal. Your closet stays as it is. They can offer again in ${COOLDOWN_PASS} days.`]);
}

export function applyObligation(state, choice) {
  const job = state.sponsors?.obligation;
  if (!job) return refuse(state, ["No sponsor obligation today."]);
  const sponsor = sponsorById(job.kind, job.sponsorId);
  if (!sponsor) return refuse(state, ["That deal already ended."]);
  if (choice === "accept") {
    // The wear note is settled by the race, not by a button at home.
    // Skip is still here, so you can refuse it without waiting for a start.
    if (job.kind === "gear" && job.task === "wear") {
      return refuse(state, ["Wear their belt or vest in your next race. Skipping is the menu choice."]);
    }
    if (readEnergy(state) < OBLIGATION_ENERGY) return refuse(state, [LOW_ENERGY]);
    const before = state;
    const next = clone(state);
    const standing = clampStanding(standingOf(next, job.sponsorId) + STANDING_ACCEPT);
    next.sponsors.standing[job.sponsorId] = standing;
    next.sponsors.obligation = null;
    next.coins += job.pay;
    next.condition.fatigue = clampMeter(next.condition.fatigue + 3);
    spendEnergy(next, OBLIGATION_ENERGY, true);
    sample(next);
    return finish(before, next, [
      `${job.label} for ${sponsor.name} is done.`,
      `You earn ${job.pay} coins. Deal standing is ${standing}.`,
    ]);
  }
  if (choice === "skip") {
    const before = state;
    const next = clone(state);
    const standing = clampStanding(standingOf(next, job.sponsorId) - STANDING_SKIP);
    next.sponsors.standing[job.sponsorId] = standing;
    next.sponsors.obligation = null;
    const lines = [`You skip the ${job.label.toLowerCase()}. ${sponsor.name} standing falls to ${standing}.`];
    if (standing < STANDING_DROP) {
      const field = sponsorField(job.kind);
      next.sponsors[field] = null;
      clearStoredTerms(next.sponsors, field);
      // Being dropped is the long cooldown, same as leaving them for a rival.
      setCooldown(next, job.sponsorId, COOLDOWN_LEAVE);
      lines.push(`${sponsor.name} drops the deal. They will not offer again for ${COOLDOWN_LEAVE} days.`);
    } else if (standing < STANDING_WARN) {
      lines.push(`${sponsor.name} warns you. Skip another and they may walk.`);
    }
    return finish(before, next, lines);
  }
  return refuse(state, ["Accept the obligation, or skip it."]);
}

export function acknowledgeWeek(state) {
  if (!state.pendingSummary) return state;
  const next = clone(state);
  next.pendingSummary = null;
  return next;
}

export function applyProtein(state) {
  // 0 energy. The sore flag is the ache. A blister (condition.injury)
  // is a real injury and stays until sleep or the PT clinic. The shake
  // does not pretend to be a treatment.
  if ((state.shakes || 0) <= 0) return refuse(state, ["No protein shake in the pocket."]);
  const before = state;
  const next = clone(state);
  next.shakes -= 1;
  next.condition.fatigue = clampMeter(next.condition.fatigue - PROTEIN_FATIGUE_RELIEF);
  const lines = [`You drink a protein shake. Fatigue eases by ${PROTEIN_FATIGUE_RELIEF}. It costs no energy.`];
  if (next.condition.sore) {
    next.condition.sore = false;
    lines.push("The soreness fades. A blister, if you have one, is still there.");
  }
  sample(next);
  return finish(before, next, lines);
}

export function applyFlask(state) {
  if ((state.flasks || 0) <= 0) return refuse(state, ["No soft flask in the pocket."]);
  const before = state;
  const next = clone(state);
  next.flasks -= 1;
  next.flaskReady = flaskBonus(next) + FLASK_RACE_BONUS;
  return finish(before, next, [
    `You fill the soft flask for the next race. +${FLASK_RACE_BONUS} nutrition at the gun. It costs no energy.`,
  ]);
}

function buyWearable(state, table, id, slot, ownedKey) {
  const item = table[id];
  if (!item) return refuse(state, ["The shelf doesn't have that."]);
  const blocked = shelfBlock(item, state);
  if (blocked) return refuse(state, [blocked]);
  const owned = (state.gear[ownedKey] || []).includes(id);
  if (owned) return refuse(state, ["You already own that. Equip it from the closet."]);
  if (state.coins < item.price) return refuse(state, [`${item.name} costs ${item.price} coins.`]);
  const before = state;
  const next = clone(state);
  next.coins -= item.price;
  next.gear[ownedKey] = [...(next.gear[ownedKey] || []), id];
  next.gear[slot] = id;
  const line = slot === "socks" ? sockTradeText(item) : hatTradeText(item);
  return finish(before, next, [`You buy the ${item.name} and put it on. ${line}.`]);
}

export function applyBuySock(state, sockId) {
  return buyWearable(state, SOCKS, sockId, "socks", "ownedSocks");
}

export function applyBuyHat(state, hatId) {
  return buyWearable(state, HATS, hatId, "hat", "ownedHats");
}

function equipWearable(state, id, known, lookup, slot, ownedKey, noun) {
  if (!known(id) || !(state.gear[ownedKey] || []).includes(id)) {
    return refuse(state, [`That ${noun} isn't in the closet.`]);
  }
  if (state.gear[slot] === id) return refuse(state, ["You're already wearing that."]);
  const before = state;
  const next = clone(state);
  next.gear[slot] = id;
  const item = lookup(id);
  const line = slot === "socks" ? sockTradeText(item) : hatTradeText(item);
  return finish(before, next, [`You put on the ${item.name}. ${line}.`]);
}

export function applyEquipSock(state, sockId) {
  return equipWearable(state, sockId, isKnownSock, sockById, "socks", "ownedSocks", "pair");
}

export function applyEquipHat(state, hatId) {
  return equipWearable(state, hatId, isKnownHat, hatById, "hat", "ownedHats", "hat");
}

export function applyUnequipSock(state) {
  if (!state.gear?.socks) return refuse(state, ["You aren't wearing socks."]);
  const item = sockById(state.gear.socks);
  const before = state;
  const next = clone(state);
  next.gear.socks = null;
  return finish(before, next, [`You take off the ${item ? item.name : "socks"}.`]);
}

export function applyUnequipHat(state) {
  if (!state.gear?.hat) return refuse(state, ["You aren't wearing a hat."]);
  const item = hatById(state.gear.hat);
  const before = state;
  const next = clone(state);
  next.gear.hat = null;
  return finish(before, next, [`You take off the ${item ? item.name : "hat"}.`]);
}

function clinicTreated(state) {
  return Boolean(state?.calendar?.clinicTreated);
}

export function applyClinicTreat(state) {
  const rates = ratesFor(state);
  if (!state.condition?.injury) {
    return refuse(state, ["Nothing to treat. The chart is clear, so you keep your coins."]);
  }
  if (clinicTreated(state)) {
    return refuse(state, ["You've already had a treatment today. Sleep starts a new day."]);
  }
  // Typed injuries use a multiplier on the city's treatment price.
  // Blisters keep the base treatment price (and blister care is cheaper).
  const injuryId = state.condition.injury.id;
  const cost = injuryId && injuryId !== "blister"
    ? clinicCostForInjury(state, injuryId)
    : rates.treatment;
  const nights = injuryId && injuryId !== "blister" ? INJURY_CLINIC_NIGHTS : CLINIC_TREATMENT_NIGHTS;
  if (state.coins < cost) {
    return refuse(state, [`Treatment costs ${cost} coins.`]);
  }
  if (readEnergy(state) < CLINIC_TREATMENT_ENERGY) return refuse(state, [LOW_ENERGY]);
  const before = state;
  const next = clone(state);
  next.coins -= cost;
  if (!spendEnergy(next, CLINIC_TREATMENT_ENERGY, true)) return refuse(state, [LOW_ENERGY]);
  const left = Math.max(0, (next.condition.injury.daysLeft || 0) - nights);
  const lines = [`Treatment session. ${cost} coins, ${CLINIC_TREATMENT_ENERGY} energy. The chart drops ${nights} nights.`];
  if (left <= 0) {
    next.condition.injury = null;
    next.condition.sore = false;
    lines.push("The injury is cleared.");
  } else {
    next.condition.injury = { ...next.condition.injury, daysLeft: left };
    lines.push(`${left} night(s) left.`);
  }
  next.calendar.clinicTreated = true;
  sample(next);
  return finish(before, next, lines);
}

function hasBlister(state) {
  return state?.condition?.injury?.id === "blister";
}

/**
 * A dressing, not a treatment hour. 0 energy, and it does not use the
 * once-a-day treatment flag, so a blister can be dressed on a day you
 * already sat for the longer session. No blister means no charge.
 * The sore flag clears with the blister. Treatment does the same when
 * the nights hit zero, and leaving "sore" up would keep warning you
 * about a blister that is already gone.
 */
export function applyClinicBlister(state) {
  const rates = ratesFor(state);
  if (!hasBlister(state)) {
    return refuse(state, ["No blister to dress. You keep your coins."]);
  }
  if (state.coins < rates.blister) {
    return refuse(state, [`Blister care costs ${rates.blister} coins.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= rates.blister;
  next.condition.injury = null;
  next.condition.sore = false;
  sample(next);
  return finish(before, next, [
    `Blister care. ${rates.blister} coins, no energy. The blister is gone.`,
  ]);
}

export function applyClinicTissue(state) {
  const rates = ratesFor(state);
  if (state.coins < rates.tissue) {
    return refuse(state, [`Soft tissue work costs ${rates.tissue} coins.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= rates.tissue;
  next.condition.fatigue = clampMeter(next.condition.fatigue - TISSUE_FATIGUE_RELIEF);
  const wasSore = Boolean(next.condition.sore);
  next.condition.sore = false;
  const lines = [
    `Soft tissue work. ${rates.tissue} coins, no energy. Fatigue eases by ${TISSUE_FATIGUE_RELIEF}.`,
  ];
  if (wasSore) lines.push("The soreness is gone.");
  sample(next);
  return finish(before, next, lines);
}

export function applyClinicScreen(state) {
  return finish(state, clone(state), injuryScreenLines(state));
}

/**
 * Sick visit. Only while sick. Clears the illness immediately so you
 * can run again, and removes SICKNESS_CLINIC_PEAK_LOSS of current Peak
 * (harder than natural recovery). No charge when healthy or broke.
 * The UI confirms before calling this so the player sees the Peak hit.
 */
export function applyClinicSick(state) {
  const rates = ratesFor(state);
  if (!isSick(state)) {
    return refuse(state, ["You're not sick. You keep your coins."]);
  }
  if (state.coins < rates.sick) {
    return refuse(state, [`A sick visit costs ${rates.sick} coins.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= rates.sick;
  const peakBefore = next.condition.peak;
  cutPeakFraction(next, SICKNESS_CLINIC_PEAK_LOSS);
  next.condition.sickness = null;
  sample(next);
  return finish(before, next, [
    `Sick visit. ${rates.sick} coins. The sickness clears.`,
    `Peak Fitness drops from ${peakBefore} to ${next.condition.peak}. You can run again.`,
  ]);
}

export function applyCafeCoffee(state) {
  const shop = cafeFor(state);
  if (state.coins < shop.coffee) return refuse(state, [`A cup is ${shop.coffee} coins.`]);
  const before = state;
  const next = clone(state);
  const jitter = nextCupJitters(next);
  next.coins -= shop.coffee;
  next.calendar.coffeesToday = coffeeCount(next) + 1;
  // The third cup replaces a bump that was already waiting. One note
  // at a time. A fourth cup does not stack a worse penalty.
  next.condition.coffeeNext = jitter ? "jitter" : "boost";
  const had = readEnergy(next);
  next.energy = Math.min(MAX_ENERGY, had + COFFEE_ENERGY);
  const gained = next.energy - had;
  // A cup is not a time slot. Do not call shiftSlot. Gaining a block
  // would otherwise walk the sky backward, the way a gel can.
  const energyLine = gained > 0 ? `+${gained} energy.` : `Energy stays ${MAX_ENERGY}/${MAX_ENERGY}.`;
  const cupsLeft = COFFEE_CUPS_BEFORE_JITTER - next.calendar.coffeesToday;
  const paceLine = jitter
    ? "That cup sits wrong. You're jittery. The next run pays a small pace penalty instead of a bump."
    : cupsLeft <= 0
      ? "The next run gets a small pace bump. Another cup today would jitter."
      : "The next run gets a small pace bump.";
  sample(next);
  return finish(before, next, [`${shop.name}. ${energyLine} ${paceLine}`]);
}

export function applyCafePastry(state) {
  const shop = cafeFor(state);
  if (state.coins < shop.pastryCost) {
    return refuse(state, [`${shop.pastry} is ${shop.pastryCost} coins.`]);
  }
  const before = state;
  const next = clone(state);
  next.coins -= shop.pastryCost;
  next.condition.nutrition = clampFood(next, next.condition.nutrition + PASTRY_NUTRITION);
  next.condition.mealName = shop.pastry;
  next.condition.mealQuality = "ok";
  // Bakery food, not the pantry snack. A meal clears junk the same way.
  next.condition.junk = false;
  sample(next);
  return finish(before, next, [`${shop.pastry}. +${PASTRY_NUTRITION} FOOD. 0 energy.`]);
}

export function applyCafeWifi(state) {
  if (state?.calendar?.wifiToday) {
    return refuse(state, ["You've already used the Wi-Fi today. Sleep opens another hour."]);
  }
  const before = state;
  const next = clone(state);
  const gain = wifiGain(readRaceIq(next));
  next.raceIq = readRaceIq(next) + gain;
  next.calendar.wifiToday = true;
  // Lifetime counter for Cornerstone Pace Club. Does not reset on sleep.
  next.wifiTurns = readWifiTurns(next) + 1;
  const had = readEnergy(next);
  const fromSlot = typeof next.calendar.slot === "number" ? next.calendar.slot : slotFromEnergy(had);
  // One step of the day, like a nap, but energy does not move. The
  // passive hunger still runs once, because the clock moved a slot.
  next.calendar.slot = Math.min(5, fromSlot + 1);
  next.condition.nutrition = clampFood(next, next.condition.nutrition - hungerDrain(next));
  const fromLabel = slotLabel(fromSlot);
  const toLabel = slotLabel(next.calendar.slot);
  const clock = fromLabel === toLabel
    ? "The day is already at night."
    : `The day moves from ${fromLabel} to ${toLabel}.`;
  const familiar = gain < wifiGain(0) ? "The notes are getting familiar. " : "";
  const inviteLines = maybeDeliverRunClubInvite(next);
  sample(next);
  return finish(before, next, [
    `${familiar}You study the reports for an hour. Race IQ +${gain}. ${clock} 0 energy.`,
    ...inviteLines,
  ]);
}

export function perform(state, action, roll = 0.5, rng = Math.random) {
  switch (action.type) {
    case "run":
      return applyRun(state, action.id, rng);
    case "sleep":
      return applySleep(state, rng);
    case "nap":
      return applyNap(state);
    case "buy":
      return applyPurchase(state, action.id);
    case "home-food":
      return applyHomeFood(state, action.id);
    case "shoe":
      return applyShoe(state, action.id);
    case "equip":
      return applyEquip(state, action.id);
    case "buy-carry":
      return applyBuyCarry(state, action.id);
    case "equip-carry":
      return applyEquipCarry(state, action.id);
    case "unequip-carry":
      return applyUnequipCarry(state);
    case "sign-sponsor":
      return applySignSponsor(state, action.kind, action.id);
    case "decline-offer":
      return applyDeclineOffer(state, action.kind);
    case "end-sponsor":
      return applyEndSponsor(state, action.kind);
    case "obligation":
      return applyObligation(state, action.choice);
    case "shift":
      return applyShift(state, action.job, action.choice);
    case "race":
      return applyRace(state, action.id, roll, action.choice, rng);
    case "rival":
      return applyRival(state, roll, action.choice, rng);
    case "street-race":
      return applyStreetRace(state, action.id, roll, action.choice);
    case "run-club-join":
      return applyRunClubJoin(state);
    case "run-club-group":
      return applyRunClubGroup(state);
    case "run-club-garden-start":
      return applyGardenQuestStart(state);
    case "run-club-garden-turnin":
      return applyGardenQuestTurnIn(state);
    case "run-club-night-start":
      return applyNightQuestStart(state);
    case "run-club-night-turnin":
      return applyNightQuestTurnIn(state);
    case "eat-gel":
      return applyEatGel(state);
    case "use-shake":
      return applyProtein(state);
    case "drink-flask":
      return applyFlask(state);
    case "buy-sock":
      return applyBuySock(state, action.id);
    case "equip-sock":
      return applyEquipSock(state, action.id);
    case "unequip-sock":
      return applyUnequipSock(state);
    case "buy-hat":
      return applyBuyHat(state, action.id);
    case "equip-hat":
      return applyEquipHat(state, action.id);
    case "unequip-hat":
      return applyUnequipHat(state);
    case "clinic-treat":
      return applyClinicTreat(state);
    case "clinic-tissue":
      return applyClinicTissue(state);
    case "clinic-blister":
      return applyClinicBlister(state);
    case "clinic-screen":
      return applyClinicScreen(state);
    case "clinic-sick":
      return applyClinicSick(state);
    case "cafe-coffee":
      return applyCafeCoffee(state);
    case "cafe-pastry":
      return applyCafePastry(state);
    case "cafe-wifi":
      return applyCafeWifi(state);
    case "fast-travel":
      return applyFastTravel(state, action.id);
    case "enter-road":
      return applyEnterRoad(state, action.id, action.side || "west");
    case "arrive-road":
      return applyArriveFromRoad(state, action.id);
    case "return-road":
      return applyReturnFromRoad(state, action.id);
    case "backyard-start":
      return applyBackyardStart(state, action.id);
    case "backyard-loop":
      return applyBackyardLoop(state, action.choice, rng);
    case "lakeport-bun": {
      const baked = applyBakeryBun(state);
      if (!baked.ok) return refuse(state, baked.lines);
      sample(baked.state);
      return finish(state, baked.state, baked.lines);
    }
    case "lakeport-look":
      return applyLakeportLook(state, action.id);
    case "lakeport-bib-start": {
      const started = applyBibStart(state);
      if (!started.ok) return refuse(state, started.lines);
      return finish(state, started.state, started.lines);
    }
    case "lakeport-bib-turnin": {
      const turned = applyBibTurnin(state);
      if (!turned.ok) return refuse(state, turned.lines);
      return finish(state, turned.state, turned.lines);
    }
    case "lakeport-library": {
      const read = applyLibraryBoard(state);
      if (!read.ok) return refuse(state, read.lines);
      return finish(state, read.state, read.lines);
    }
    case "flatland-taco": {
      const eaten = applyFlatlandTaco(state);
      if (!eaten.ok) return refuse(state, eaten.lines);
      sample(eaten.state);
      return finish(state, eaten.state, eaten.lines);
    }
    case "flatland-look":
      return applyFlatlandLook(state, action.id);
    case "open-forecast":
      return finish(state, clone(state), forecastLines(state));
    default:
      return refuse(state, ["Nothing happens."]);
  }
}

/**
 * Start a backyard ultra session. Energy is spent up front.
 */
export function applyBackyardStart(state, eventId) {
  const event = backyardById(eventId);
  if (!event) return refuse(state, ["That yard is not on the calendar."]);
  if (isSick(state)) return refuse(state, [SICKNESS_BLOCK_MESSAGE]);
  if (injuryBlocksRunning(state)) return refuse(state, [INJURY_BLOCK_MESSAGE]);
  const status = backyardUnlockStatus(state, eventId);
  if (!status.open) {
    return refuse(state, [entryNeedsMessage(status.needs)]);
  }
  if (readEnergy(state) < event.energy) return refuse(state, [LOW_ENERGY]);
  const before = state;
  const next = clone(state);
  if (!spendEnergy(next, event.energy, true)) return refuse(state, [LOW_ENERGY]);
  next.backyardSession = startBackyardSession(next, eventId);
  next.calendar.trainedToday = true;
  sample(next);
  return {
    ok: true,
    state: next,
    lines: [
      `${event.name}. ${event.blurb}`,
      "4.167 miles every hour. Continue each loop, or stop when you choose.",
    ],
    ticker: "",
    needsBackyard: true,
  };
}

/**
 * One backyard loop choice: continue or stop.
 */
export function applyBackyardLoop(state, choice, rng = Math.random) {
  if (!state.backyardSession?.alive && !state.backyardSession) {
    return refuse(state, ["No backyard session is open."]);
  }
  const before = state;
  const next = clone(state);
  if (!next.backyardSession) return refuse(state, ["No backyard session is open."]);
  const event = backyardById(next.backyardSession.eventId);
  const result = resolveBackyardLoop(next, next.backyardSession, choice || "continue", rng);
  const lines = [...result.lines];
  if (result.done) {
    const reward = backyardReward(event, result.loops, result.won);
    next.coins += reward.coins;
    addXp(next, { overall: reward.xp, ultra: Math.round(reward.xp / 2), versatile: Math.round(reward.xp / 3) });
    addMiles(next, reward.miles);
    const flag = backyardFinishedFlag(event.id);
    if (flag) {
      if (flag === "backyardPracticeBest") {
        const best = next.progress.backyardPracticeBest || 0;
        if (result.loops > best) next.progress.backyardPracticeBest = result.loops;
      } else if (result.won || result.loops > 0) {
        next.progress[flag] = true;
      }
    }
    lines.push(`Loops ${result.loops}. +${reward.coins} coins, +${reward.xp} XP, ${reward.miles} mi.`);
    if (result.won && event.premier) {
      lines.push("Last one standing. The yard is yours.");
    }
    next.backyardSession = null;
    sample(next);
    return withNotice(finish(before, next, lines), Boolean(result.won && event.premier), "Yard bell");
  }
  sample(next);
  return {
    ok: true,
    state: next,
    lines,
    ticker: "",
    needsBackyard: true,
  };
}

function item(label, detail, action, disabled, disabledReason) {
  return { label, detail, action, disabled: Boolean(disabled), disabledReason: disabledReason || "" };
}

/**
 * "21:10" style. flavorTime prints a 5K that way. Anything else (a 10K
 * clock, a blank, a sentence) is not a personal best we can compare.
 */
export function normalizeFiveKTime(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d+):(\d{2})$/.exec(value);
  if (!match) return null;
  if (Number(match[2]) >= 60) return null;
  return value;
}

function clockSeconds(time) {
  const match = /^(\d+):(\d{2})$/.exec(time || "");
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function readFiveKPb(state) {
  return normalizeFiveKTime(state?.records?.fiveK);
}

export function fiveKPbLine(state) {
  const time = readFiveKPb(state);
  return time ? `Neighborhood 5K PB ${time}` : "Neighborhood 5K: no PB yet";
}

/**
 * Writes the personal best when this clock is faster, and returns the
 * line the result screen shows first. A missing best, which is every
 * old save and every new game, counts as a PB. A tie does not.
 * finishScore is the race clock: shoes, vest, sponsor, coffee, Race IQ.
 */
function recordTimeTrial(state, raceId) {
  const race = RACES[raceId];
  const time = flavorTime(race, finishScore(state, race), false);
  const previous = readFiveKPb(state);
  const seconds = clockSeconds(time);
  const previousSeconds = previous ? clockSeconds(previous) : null;
  const beaten = previousSeconds == null || (seconds != null && seconds < previousSeconds);
  if (beaten) {
    state.records = { ...(state.records || {}), fiveK: time };
  }
  if (beaten) return `Neighborhood 5K: ${time}. New PB!`;
  return `Neighborhood 5K: ${time}. Your best is still ${previous}.`;
}

function runEnergyCost(runId) {
  // slots on the RUNS row is the energy cost. Normal runs are 3,
  // heavy runs are 4, walk and strength are 2. The menu label and
  // applyRun both call this, so the button and the charge cannot disagree.
  const slots = RUNS[runId]?.slots;
  return typeof slots === "number" && slots > 0 ? slots : 1;
}

const NIGHT_RUN_WARNING = "Night run: low visibility, higher injury risk";
const NIGHT_RUN_WAIT = "Only after dark — Evening or Night.";

function runItem(state, runId) {
  const run = RUNS[runId];
  const cost = runEnergyCost(runId);
  const tired = readEnergy(state) < cost;
  // Walks stay available while sick. Everything else on a run board waits.
  const sickBlocked = isSick(state) && !run.gentle;
  const miles = run.miles > 0 ? `${round1(run.miles)} mi · ` : "";
  // Night runs show the warning when they are open, and a clear
  // "wait until Evening" line when the sky is still daylight.
  if (run.nightRisk) {
    const dark = isAfterDark(state);
    const detail = dark
      ? `${miles}${cost} energy · ${NIGHT_RUN_WARNING}`
      : NIGHT_RUN_WAIT;
    let reason = LOW_ENERGY;
    if (sickBlocked) reason = SICKNESS_BLOCK_MESSAGE;
    else if (!dark) reason = NIGHT_RUN_WAIT;
    return item(
      run.name,
      detail,
      { type: "run", id: runId },
      sickBlocked || !dark || tired,
      reason,
    );
  }
  return item(
    run.name,
    `${miles}${cost} energy`,
    { type: "run", id: runId },
    sickBlocked || tired,
    sickBlocked ? SICKNESS_BLOCK_MESSAGE : LOW_ENERGY,
  );
}

function mealMenuItem(state) {
  const eaten = dailyCount(state.calendar, "homeMeals", "homeMealUsed");
  if (eaten < FREE_HOME_MEALS) {
    const portion = homeMealPortion(maxNutritionFromGear(state.gear), eaten);
    return item(
      "Eat healthy meal",
      `Free · +${portion} FOOD · Meals ${eaten}/${FREE_HOME_MEALS}`,
      { type: "home-food", id: "meal" },
    );
  }
  // Past the free three, the row stays pressable and names the price.
  // It grays out only when the coins are not there.
  const broke = state.coins < MEAL_COIN_COST;
  return item(
    "Eat healthy meal",
    `Free meals used. Buy one for ${MEAL_COIN_COST} coins?`,
    { type: "home-food", id: "meal" },
    broke,
    "Not enough coins.",
  );
}

function snackMenuItem(state) {
  const eaten = dailyCount(state.calendar, "homeSnacks", "homeSnackUsed");
  if (eaten < FREE_HOME_SNACKS) {
    return item(
      "Eat quick snack",
      `Free · +${HOME_SNACK_NUTRITION} FOOD · Snacks ${eaten}/${FREE_HOME_SNACKS}`,
      { type: "home-food", id: "snack" },
    );
  }
  const broke = state.coins < SNACK_COIN_COST;
  return item(
    "Eat quick snack",
    `Free snacks used. Buy one for ${SNACK_COIN_COST} coins?`,
    { type: "home-food", id: "snack" },
    broke,
    "Not enough coins.",
  );
}

function napMenuItem(state) {
  const naps = napCount(state);
  const blocked = naps >= NAPS_PER_DAY;
  return item(
    "Nap",
    blocked
      ? `Naps ${naps}/${NAPS_PER_DAY} · You've already napped twice today. Sleep will start a new day.`
      : `+${NAP_ENERGY} energy · one time step · Naps ${naps}/${NAPS_PER_DAY}`,
    { type: "nap" },
    blocked,
    "You've already napped twice today. Sleep will start a new day.",
  );
}

export function menuFor(locationId, state) {
  // Lakeport shops that are not the shared six buildings. Null means
  // this id belongs to the switch below (track, store, depot, ...).
  const lakeport = lakeportMenu(locationId, state);
  if (lakeport) return lakeport;
  // Flatland's extra counters (taco, carts, the dome). Null falls through
  // to the shared switch, so the Run Store and the grocery stay shared.
  const flatland = flatlandMenu(locationId, state);
  if (flatland) return flatland;
  switch (locationId) {
    case "home": {
      const meals = dailyCount(state.calendar, "homeMeals", "homeMealUsed");
      const snacks = dailyCount(state.calendar, "homeSnacks", "homeSnackUsed");
      const naps = napCount(state);
      // Counters sit in the intro so they are on screen before the buttons.
      // Meals and snacks switch to a coin offer at the limit. The nap row
      // grays out instead, because a third nap is not for sale.
      return {
        title: "Home",
        speaker: "Home",
        testId: "home-menu",
        introTestId: "home-daily-counters",
        intro: `Meals ${meals}/${FREE_HOME_MEALS} · Snacks ${snacks}/${FREE_HOME_SNACKS} · Naps ${naps}/${NAPS_PER_DAY}\nShoes by the door. The couch knows your name.`,
        items: [
          item("Sleep", "End the day · refill energy to 10/10", { type: "sleep" }),
          napMenuItem(state),
          mealMenuItem(state),
          snackMenuItem(state),
          item("Closet", "Shoes, socks, hats, fuel", { type: "open-gear" }),
          item("Sponsors", "Offers, deals, obligations", { type: "open-sponsors" }),
          item("Save Game", "This browser only", { type: "save" }),
        ],
      };
    }
    case "gym":
      return {
        title: "Gym",
        speaker: "Gym",
        intro: "Rubber floors and a row of treadmills facing a brick wall.",
        items: [
          runItem(state, "treadmill"),
          runItem(state, "threshold"),
          runItem(state, "interval-run"),
          runItem(state, "strength"),
        ],
      };
    case "store": {
      // The arrival line is empty in Brick City, so a new game still
      // hears the old sentence. A later city adds one line about NEW.
      const arrival = catalogArrivalMessage(state);
      const inLakeport = state?.city === "lakeport";
      const inFlatland = state?.city === "flatland";
      const shopName = inLakeport ? BRASS_STOOP_NAME : inFlatland ? OAK_CIRCUIT_NAME : "Run Store";
      const stoop = inLakeport
        ? `${BRASS_STOOP_NAME}. You came down the stoop into dark painted wood, gold letters, and a warm lamp. Nia is on the stool.`
        : inFlatland
          ? `${OAK_CIRCUIT_NAME}. Black painted wood, a limestone pier, one red lamp in the window. The letters are ours. Nia is on the stool.`
          : "Manager Nia is lacing a demo shoe on the stool.";
      return {
        title: shopName,
        speaker: shopName,
        intro: arrival ? `${stoop}\n${arrival}` : stoop,
        items: [
          // One row, every day. The card behind it changes. The label
          // and the SHIFT_ENERGY cost do not, so the board stays put.
          item("Work a shift", `${SHIFT_ENERGY} energy`, { type: "open-shift" }, readEnergy(state) < SHIFT_ENERGY, LOW_ENERGY),
          item("Socks", "The sock wall", { type: "open-socks" }),
          item("Hats", "Ciele, Bandit, Nike ACG, rnnr, BPN", { type: "open-hats" }),
          item(
            SHOP.shake.label,
            shakeMenuDetail(state),
            { type: "buy", id: "shake" },
            state.coins < SHOP.shake.cost,
            "Not enough coins.",
          ),
          item("Gels", "Flavors, shakes, and flasks", { type: "open-gels" }),
          item("Shop shoes", "Trail, Marathon, Backyard", { type: "open-shoe-categories" }),
          item("Belts & vests", "+5 or +10 max nutrition", { type: "open-carry-shop" }),
          item("Sponsors", "Offers, deals, obligations", { type: "open-sponsors" }),
        ],
      };
    }
    case "grocery": {
      const hall = state?.city === "flatland";
      return {
        title: hall ? LIMESTONE_HALL_NAME : "Grocery",
        speaker: hall ? LIMESTONE_HALL_NAME : "Grocery",
        intro: hall
          ? "Limestone Hall. Stone and timber, a covered entry, produce out front, string lights on the patio.\nFresh tortillas. A smoked brisket counter. The board says Hatch chile season."
          : "The produce is better than the pastry case. Both are for sale.",
        items: [
          item(SHOP.meal.label, SHOP.meal.detail, { type: "buy", id: "meal" }, state.coins < SHOP.meal.cost, "Not enough coins."),
          item(SHOP.snack.label, SHOP.snack.detail, { type: "buy", id: "snack" }, state.coins < SHOP.snack.cost, "Not enough coins."),
          item(
            SHOP.gel.label,
            gelMenuDetail(state, "gel"),
            { type: "buy", id: "gel" },
            state.coins < pricedGel(state, SHOP.gel.cost).cost,
            "Not enough coins.",
          ),
          item(
            SHOP["bpn-gel"].label,
            gelMenuDetail(state, "bpn-gel"),
            { type: "buy", id: "bpn-gel" },
            state.coins < pricedGel(state, SHOP["bpn-gel"].cost).cost,
            "Not enough coins.",
          ),
        ],
      };
    }
    case "park":
      return {
        title: "Park",
        speaker: "Park",
        intro: "A dirt loop circles the pond. South of it the trail keeps going. Tall grass off the path sometimes hides a find.",
        items: [
          runItem(state, "easy-run"),
          runItem(state, "zone-2"),
          runItem(state, "long-run"),
          runItem(state, "park-trail"),
          runItem(state, "yards"),
          runItem(state, "night-park"),
        ],
      };
    case "track": {
      const sick = isSick(state);
      const fiveKBlocked = sick || false;
      const tenKOpen = isTenKOpen(state);
      const tenKBlocked = sick || !tenKOpen;
      const halfOpen = isHalfOpen(state);
      const halfBlocked = sick || !halfOpen;
      const marathonOpen = isMarathonOpen(state);
      const marathonBlocked = sick || !marathonOpen;
      let tenKReason = entryNeedsMessage(tenKStatus(state).needs);
      let halfReason = entryNeedsMessage(halfStatus(state).needs);
      let marathonReason = entryNeedsMessage(marathonStatus(state).needs);
      if (sick) {
        tenKReason = SICKNESS_BLOCK_MESSAGE;
        halfReason = SICKNESS_BLOCK_MESSAGE;
        marathonReason = SICKNESS_BLOCK_MESSAGE;
      }
      return {
        title: "Local Track",
        speaker: "Track booth",
        intro: state?.city === "flatland"
          ? "Shoal Oval. The lane is open. Boards by the sidewalk list the usual races."
          : "Lanes are open. The race boards are nailed to the booth.",
        items: [
          runItem(state, "intervals"),
          runItem(state, "threshold"),
          runItem(state, "interval-run"),
          item(
            "Brick City 5K",
            `${RACES["5k"].energy} energy · race readiness`,
            { type: "open-race", id: "5k" },
            fiveKBlocked,
            sick ? SICKNESS_BLOCK_MESSAGE : "",
          ),
          item(
            "Community 10K",
            tenKOpen ? `${RACES["10k"].energy} energy · race readiness` : entryNeedsMessage(tenKStatus(state).needs),
            { type: "open-race", id: "10k" },
            tenKBlocked,
            tenKReason,
          ),
          item(
            "Brick City Half",
            halfOpen ? `${RACES.half.energy} energy · race readiness` : entryNeedsMessage(halfStatus(state).needs),
            { type: "open-race", id: "half" },
            halfBlocked,
            halfReason,
          ),
          item(
            "Brick City Marathon",
            marathonOpen
              ? `${RACES.marathon.energy} energy · race readiness`
              : entryNeedsMessage(marathonStatus(state).needs),
            { type: "open-race", id: "marathon" },
            marathonBlocked,
            marathonReason,
          ),
          // Ridgeview premier trail races appear on the track board when
          // you are in Ridgeview (same booth pattern as Brick City races).
          ...(state?.city === "ridgeview"
            ? TRAIL_RACE_ORDER.map((id) => {
              const race = RACES[id];
              const open = isTrailRaceOpen(state, id);
              const blocked = sick || !open;
              return item(
                race.name,
                open
                  ? `${race.energy} energy · race readiness`
                  : trailRaceNeedsMessage(state, id),
                { type: "open-race", id },
                blocked,
                sick ? SICKNESS_BLOCK_MESSAGE : trailRaceNeedsMessage(state, id),
              );
            })
            : []),
          // Lakeport keeps the Brick City card above, then adds its own.
          ...(state?.city === "lakeport"
            ? LAKEPORT_RACE_ORDER.map((id) => {
              const race = RACES[id];
              const open = isLakeportRaceOpen(state, id);
              const blocked = sick || !open;
              return item(
                race.name,
                open
                  ? `${race.energy} energy · race readiness`
                  : lakeportRaceNeedsMessage(state, id),
                { type: "open-race", id },
                blocked,
                sick ? SICKNESS_BLOCK_MESSAGE : lakeportRaceNeedsMessage(state, id),
              );
            })
            : []),
        ],
      };
    }
    case "yard": {
      // Flatland backyard board.
      const sick = isSick(state);
      const items = Object.values(BACKYARD_EVENTS).map((event) => {
        const status = backyardUnlockStatus(state, event.id);
        const open = status.open && !sick && !injuryBlocksRunning(state);
        return item(
          event.name,
          open
            ? `${event.energy} energy · loop until you stop`
            : sick
              ? SICKNESS_BLOCK_MESSAGE
              : entryNeedsMessage(status.needs),
          { type: "backyard-start", id: event.id },
          !open,
          sick ? SICKNESS_BLOCK_MESSAGE : entryNeedsMessage(status.needs),
        );
      });
      return {
        title: state?.city === "flatland" ? "Bell Corral" : "Practice Yard",
        speaker: "Yard bell",
        intro: state?.city === "flatland"
          ? "The hill-country corral. A bell, a chute, tents, and 4.167 miles every hour. Last one standing wins the premier yards."
          : "4.167 miles every hour. Last one standing wins the premier yards.",
        items,
      };
    }
    case "mountain": {
      const status = mountainStatus(state);
      return {
        title: "Mountain Gate",
        speaker: "Ranger Inez Quill",
        intro: status.open
          ? "The gate is swung back. The trail winds east through the rocks. Tall grass up here finds better things than the park."
          : "I'm Ranger Inez Quill. The high trail stays shut until you're ready.",
        items: status.open
          ? [runItem(state, "ridge-repeats"), runItem(state, "night-trail")]
          : status.needs.map((need) =>
              item(need.label, need.have, { type: "noop" }, true, need.ok ? "Already done." : `Still need this. ${need.have}.`),
            ),
      };
    }
    case "clinic": {
      const rates = ratesFor(state);
      const hurt = Boolean(state.condition?.injury);
      const injuryId = state.condition?.injury?.id;
      const treatCost = hurt && injuryId && injuryId !== "blister"
        ? clinicCostForInjury(state, injuryId)
        : rates.treatment;
      const treatNights = hurt && injuryId && injuryId !== "blister"
        ? INJURY_CLINIC_NIGHTS
        : CLINIC_TREATMENT_NIGHTS;
      const treated = clinicTreated(state);
      const broke = state.coins < treatCost;
      const tired = readEnergy(state) < CLINIC_TREATMENT_ENERGY;
      const sick = isSick(state);
      let treatReason = "";
      if (!hurt) treatReason = "Nothing to treat. The chart is clear.";
      else if (treated) treatReason = "You've already had a treatment today. Sleep starts a new day.";
      else if (broke) treatReason = `Need ${treatCost} coins.`;
      else if (tired) treatReason = LOW_ENERGY;
      // Sick visit only appears while sick. Healthy mornings keep the
      // old four-row board so the menu does not grow a dead button.
      const items = [
        item(
          "Treatment session",
          hurt
            ? `${treatCost} coins · ${CLINIC_TREATMENT_ENERGY} energy · −${treatNights} nights${injuryId && injuryId !== "blister" ? ` · ${state.condition.injury.name}` : ""}`
            : "Nothing to treat. The chart is clear.",
          { type: "clinic-treat" },
          !hurt || treated || broke || tired,
          treatReason,
        ),
        item(
          "Soft tissue work",
          `${rates.tissue} coins · 0 energy · clears soreness · −${TISSUE_FATIGUE_RELIEF} fatigue`,
          { type: "clinic-tissue" },
          state.coins < rates.tissue,
          `Need ${rates.tissue} coins.`,
        ),
        item(
          "Blister care",
          hasBlister(state)
            ? `${rates.blister} coins · 0 energy · clears a blister`
            : "No blister on the chart.",
          { type: "clinic-blister" },
          !hasBlister(state) || state.coins < rates.blister,
          hasBlister(state) ? `Need ${rates.blister} coins.` : "No blister to dress.",
        ),
      ];
      if (sick) {
        items.push(
          item(
            "Sick visit",
            `${rates.sick} coins · clears sickness · −90% Peak`,
            { type: "clinic-sick" },
            state.coins < rates.sick,
            `Need ${rates.sick} coins.`,
          ),
        );
      }
      items.push(item("Injury screen", "Free · what the chart says", { type: "clinic-screen" }));
      return {
        title: "PT Clinic",
        speaker: "PT Clinic",
        testId: "clinic-menu",
        intro: sick
          ? `${rates.name}. Treatment ${rates.treatment} · Soft tissue ${rates.tissue} · Blister care ${rates.blister} · Sick visit ${rates.sick}.\nOne treatment a day. Sleep opens the table again.`
          : `${rates.name}. Treatment ${rates.treatment} coins · Soft tissue ${rates.tissue} coins · Blister care ${rates.blister} coins.\nOne treatment a day. Sleep opens the table again.`,
        items,
      };
    }
    case "activity":
      return {
        title: "Activity Board",
        speaker: "Activity Board",
        testId: "activity-menu",
        intro: "Neighborhood efforts by the fountain. Each one spends energy like any other workout. The night streets wait until Evening.",
        items: [
          runItem(state, "neighborhood-easy"),
          runItem(state, "neighborhood-walk"),
          runItem(state, "neighborhood-speed"),
          runItem(state, "neighborhood-5k"),
          runItem(state, "night-city"),
        ],
      };
    case "cafe": {
      const shop = cafeFor(state);
      const cups = coffeeCount(state);
      const studied = Boolean(state.calendar?.wifiToday);
      const cupNote = cups >= COFFEE_CUPS_BEFORE_JITTER
        ? `Cups ${cups} · next cup is jittery`
        : `Cups ${cups}/${COFFEE_CUPS_BEFORE_JITTER} · +1 energy · pace on the next run`;
      return {
        title: shop.name,
        speaker: shop.name,
        testId: "cafe-menu",
        intro: cafeIntro(shop),
        items: [
          item(
            "Coffee",
            `${shop.coffee} coins · ${cupNote}`,
            { type: "cafe-coffee" },
            state.coins < shop.coffee,
            `Need ${shop.coffee} coins.`,
          ),
          item(
            shop.pastry,
            pastryDetail(shop),
            { type: "cafe-pastry" },
            state.coins < shop.pastryCost,
            `Need ${shop.pastryCost} coins.`,
          ),
          item(
            "Use the Wi-Fi",
            studied
              ? "Already studied today. Sleep opens another hour."
              : `1 time slot · 0 energy · Race IQ · Wi-Fi hours ${readWifiTurns(state)}/${RUN_CLUB_WIFI_TURNS} toward ${RUN_CLUB_NAME}`,
            { type: "cafe-wifi" },
            studied,
            "You've already used the Wi-Fi today. Sleep opens another hour.",
          ),
          item(
            "Weather forecast",
            "Today and tomorrow · free",
            { type: "open-forecast" },
          ),
        ],
      };
    }
    case "depot": {
      const dests = depotDestinations(state);
      const city = state?.city || "brick-city";
      const items = [];
      if (city === "brick-city") {
        const open = ridgeviewRoadOpen(state);
        items.push(item(
          open ? "Walk the road to Ridgeview" : "Road to Ridgeview (locked)",
          open
            ? "Long walk · optional racers on the shoulder"
            : roadExitBlockedMessage("brick-city"),
          { type: "enter-road", id: ROAD_BRICK_RIDGEVIEW },
          !open,
          roadExitBlockedMessage("brick-city"),
        ));
      }
      if (city === "ridgeview") {
        const open = flatlandRoadOpen(state);
        items.push(item(
          open ? "Walk the road to Flatland" : "Road to Flatland (locked)",
          open
            ? "Long walk · optional challengers"
            : roadExitBlockedMessage("ridgeview"),
          { type: "enter-road", id: ROAD_RIDGEVIEW_FLATLAND },
          !open,
          roadExitBlockedMessage("ridgeview"),
        ));
        items.push(item(
          "Walk the road back to Brick City",
          "Return west on the ridge road",
          { type: "enter-road", id: ROAD_BRICK_RIDGEVIEW, side: "east" },
        ));
      }
      if (city === "flatland") {
        const open = lakeportRoadOpen(state);
        items.push(item(
          "Walk the road back to Ridgeview",
          "Return west on the farm road",
          { type: "enter-road", id: ROAD_RIDGEVIEW_FLATLAND, side: "east" },
        ));
        items.push(item(
          open ? "Walk the road to Lakeport" : "Road to Lakeport (locked)",
          open
            ? "Long walk · optional challengers"
            : roadExitBlockedMessage("flatland"),
          { type: "enter-road", id: ROAD_FLATLAND_LAKEPORT },
          !open,
          roadExitBlockedMessage("flatland"),
        ));
      }
      if (city === "lakeport") {
        items.push(item(
          "Walk the road back to Flatland",
          "Return west on the river road",
          { type: "enter-road", id: ROAD_FLATLAND_LAKEPORT, side: "east" },
        ));
      }
      for (const id of dests) {
        const label = CITIES[id]?.name || id;
        items.push(item(
          `Bus to ${label}`,
          `${FAST_TRAVEL_ENERGY} energy · small fatigue`,
          { type: "fast-travel", id },
          readEnergy(state) < FAST_TRAVEL_ENERGY,
          LOW_ENERGY,
        ));
      }
      if (!items.length) {
        items.push(headerItem("Routes", "Finish the Half and Marathon to open Ridge Road."));
      }
      return {
        title: "World Depot",
        speaker: "Sam Hollis",
        testId: "depot-menu",
        intro: "Walk a new road once. After that, the bus runs between cities you have discovered.",
        items,
      };
    }
    case "road-east": {
      const mapId = state?.mapId;
      const roadId = mapId === ROAD_FLATLAND_LAKEPORT
        ? ROAD_FLATLAND_LAKEPORT
        : mapId === ROAD_RIDGEVIEW_FLATLAND
          ? ROAD_RIDGEVIEW_FLATLAND
          : ROAD_BRICK_RIDGEVIEW;
      const label = mapId === ROAD_FLATLAND_LAKEPORT
        ? "Enter Lakeport"
        : mapId === ROAD_RIDGEVIEW_FLATLAND
          ? "Enter Flatland"
          : "Enter Ridgeview";
      return {
        title: "Road ahead",
        speaker: "Road",
        items: [
          item(label, "Arrive in town", { type: "arrive-road", id: roadId }),
        ],
      };
    }
    case "road-west": {
      const mapId = state?.mapId;
      const roadId = mapId === ROAD_FLATLAND_LAKEPORT
        ? ROAD_FLATLAND_LAKEPORT
        : mapId === ROAD_RIDGEVIEW_FLATLAND
          ? ROAD_RIDGEVIEW_FLATLAND
          : ROAD_BRICK_RIDGEVIEW;
      return {
        title: "Road behind",
        speaker: "Road",
        items: [
          item("Head back", "Return to the last town", { type: "return-road", id: roadId }),
        ],
      };
    }
    case "road-exit": {
      // Brick City east exit pin.
      const open = ridgeviewRoadOpen(state);
      return {
        title: "Ridge Road",
        speaker: "Road sign",
        items: [
          item(
            open ? "Walk to Ridgeview" : "Road locked",
            open ? "Long walk · optional racers" : roadExitBlockedMessage("brick-city"),
            { type: "enter-road", id: ROAD_BRICK_RIDGEVIEW },
            !open,
            roadExitBlockedMessage("brick-city"),
          ),
        ],
      };
    }
    case "club": {
      const member = isRunClubMember(state);
      const invited = Boolean(state.runClub?.invited) || runClubInviteReady(state);
      const items = [];
      if (!member && invited) {
        items.push(item(`Join ${RUN_CLUB_NAME}`, "Invite-only · permanent small pace bump", { type: "run-club-join" }));
      }
      if (member) {
        const groupOpen = groupRunAvailable(state);
        items.push(item(
          "Weekly group run",
          groupOpen
            ? `${RUN_CLUB_GROUP_ENERGY} energy · bonus XP · short pace bump`
            : "Already ran with the group this week",
          { type: "run-club-group" },
          !groupOpen || readEnergy(state) < RUN_CLUB_GROUP_ENERGY || isSick(state),
          isSick(state) ? SICKNESS_BLOCK_MESSAGE : (!groupOpen ? "Come back next week." : LOW_ENERGY),
        ));
        const night = state.runClub?.nightQuest;
        if (night !== "done") {
          if (night !== "started") {
            items.push(item("Night-city homework", "Optional side quest from Lina", { type: "run-club-night-start" }));
          } else {
            items.push(item(
              "Turn in night-city report",
              state.runClub?.nightCityDone ? `+${RUN_CLUB_NIGHT_CITY_COIN_REWARD} coins` : "Finish a night city run first",
              { type: "run-club-night-turnin" },
              !state.runClub?.nightCityDone,
              "Finish a night city run first.",
            ));
          }
        }
      }
      if (!items.length) {
        items.push(headerItem(
          "Invite only",
          `Need 5K + 10K + ${RUN_CLUB_WIFI_TURNS} Wi-Fi hours (you have ${readWifiTurns(state)}).`,
        ));
      }
      items.push(headerItem("Segments", runClubSegmentTip(state)));
      return {
        title: RUN_CLUB_NAME,
        speaker: RUN_CLUB_NAME,
        testId: "run-club-menu",
        intro: member
          ? "Gazebo shade. Group run once a week. Tips from Drew and Sable."
          : invited
            ? "Lina Shore has your invite ready."
            : `${RUN_CLUB_NAME} meets here. Finish the Brick City 5K and 10K, and log ${RUN_CLUB_WIFI_TURNS} Wi-Fi hours at Tangentline.`,
        items,
      };
    }
    case "garden": {
      const quest = state.runClub?.gardenQuest;
      const items = [];
      if (quest !== "done") {
        if (quest !== "started") {
          items.push(item(
            "Help the garden",
            `Optional · ${RUN_CLUB_GARDEN_PARK_RUNS} park trail loops`,
            { type: "run-club-garden-start" },
          ));
        } else {
          items.push(item(
            "Report park loops to Pia",
            `+${RUN_CLUB_GARDEN_COIN_REWARD} coins when done`,
            { type: "run-club-garden-turnin" },
          ));
        }
      } else {
        items.push(headerItem("Garden chore", "Done. The beds thank you."));
      }
      return {
        title: "Community Garden",
        speaker: "Community Garden",
        testId: "garden-menu",
        intro: "Raised beds east of the clinic spine. Pia keeps the clipboard.",
        items,
      };
    }
    default:
      return null;
  }
}

export function jobScript(jobId, state) {
  // No id, or the board's generic "shift", means whoever is up today.
  // An old id (shoes, stock, gait, or a later card) still opens that
  // scene, so a half-finished click from before the deck isn't blank.
  if (!jobId || jobId === "shift") {
    return currentShift(state && state.calendar ? state : { calendar: { day: 1, shiftCursor: 0 } });
  }
  return JOBS[jobId] || null;
}

function headerItem(label, detail, testId) {
  return {
    label,
    detail: detail || "",
    action: { type: "noop" },
    disabled: false,
    disabledReason: "",
    header: true,
    testId,
  };
}

function gelMenuDetail(state, id = "gel") {
  const base = SHOP[id]?.cost ?? SHOP.gel.cost;
  const price = pricedGel(state, base);
  const discount = price.name ? ` · ${price.name} deal` : "";
  return `${price.cost} coins · 0 energy · held ${state.gels || 0}${discount}`;
}

function shakeMenuDetail(state) {
  return `${SHOP.shake.cost} coins · 0 energy · held ${state.shakes || 0} · −${PROTEIN_FATIGUE_RELIEF} fatigue, clears soreness`;
}

function shoePriceDetail(state, shoe, owned) {
  const worn = shoeWear(state.gear, shoe.id);
  const price = pricedShoe(state, shoe.id, owned, worn.ratio >= 1);
  const tag = `[${styleLabel(shoe.style)}]`;
  const wear = `${wearPercent(state.gear, shoe.id)}% wear`;
  if (!owned) {
    const costText = price.deal ? `${price.cost} coins (was ${price.base})` : `${price.cost} coins`;
    return {
      label: `Buy ${tag} ${shoe.name}`,
      detail: `${costText} · ${shoeTradeText(shoe)}`,
      cost: price.cost,
    };
  }
  const costText = price.free ? "free replacement" : price.deal ? `${price.cost} coins (sponsor)` : `${price.cost} coins`;
  return {
    label: `Replace ${tag} ${shoe.name}`,
    detail: `${costText} · ${worn.label} · ${wear} · ${Math.round(state.gear.miles[shoe.id] || 0)}/${shoe.maxMiles} mi`,
    cost: price.cost,
  };
}

export function shoeCategoryItems() {
  return [
    item("Trail shoes", "Dirt and climbing. −Marathon and track pace", { type: "open-shop-style", style: "trail" }),
    item("Marathon shoes", "Road pace and speed. −Trail, more long-ultra fatigue", { type: "open-shop-style", style: "road" }),
    item("Backyard Ultra shoes", "Versatile. −Speed in short road races, −Trail on steep ridges", { type: "open-shop-style", style: "versatile" }),
  ];
}

export function shoeStyleItems(state, style) {
  const rows = [headerItem(styleLabel(style), "Boosts this style. The other lines are the cost.")];
  for (const shoe of shoesOfStyle(style)) {
    const owned = state.gear.owned.includes(shoe.id);
    if (!owned && shoe.price <= 0) continue;
    // A pair you already own stays on the list so you can replace it.
    // A pair the cities have not unlocked yet does not.
    if (!owned && !isUnlocked(shoe, state)) continue;
    const worn = shoeWear(state.gear, shoe.id);
    const priced = shoePriceDetail(state, shoe, owned);
    if (!owned) {
      rows.push(item(
        priced.label,
        priced.detail,
        { type: "shoe", id: shoe.id },
        state.coins < priced.cost,
        `Need ${priced.cost} coins.`,
      ));
      continue;
    }
    const on = state.gear.equipped === shoe.id;
    if (!on) {
      rows.push(item(
        `Wear [${styleLabel(shoe.style)}] ${shoe.name}`,
        `${worn.label} · ${wearPercent(state.gear, shoe.id)}% wear · free to swap`,
        { type: "equip", id: shoe.id },
      ));
    }
    rows.push(item(
      priced.label,
      priced.detail,
      { type: "shoe", id: shoe.id },
      state.coins < priced.cost,
      `Need ${priced.cost} coins.`,
    ));
  }
  return rows;
}

export function shoeShopItems(state) {
  const rows = [...shoeCategoryItems()];
  const equipped = shoeById(state.gear.equipped);
  const priced = shoePriceDetail(state, equipped, true);
  rows.unshift(item(
    priced.label,
    priced.detail,
    { type: "shoe", id: equipped.id },
    state.coins < priced.cost,
    `Need ${priced.cost} coins.`,
  ));
  return rows;
}

export function carryShopItems(state) {
  const rows = [
    headerItem("Running belts", "+5 max nutrition. No speed penalty. Any style."),
  ];
  const belts = Object.values(CARRY).filter((entry) => entry.kind === "belt" && !entry.wild && isUnlocked(entry, state));
  const vests = Object.values(CARRY).filter((entry) => entry.kind === "vest" && !entry.wild && isUnlocked(entry, state));
  for (const entry of belts) rows.push(carryRow(state, entry));
  rows.push(headerItem("Trail hydration vests", "+10 max nutrition. Small −speed in short road races."));
  for (const entry of vests) rows.push(carryRow(state, entry));
  return rows;
}

export function sockShopItems(state) {
  const rows = [
    headerItem("Sock wall", "Long ultras lose a little fatigue. Some pairs also ease blisters from worn shoes."),
  ];
  for (const id of Object.keys(SOCKS)) {
    if (!isUnlocked(SOCKS[id], state)) continue;
    rows.push(wearableRow(state, SOCKS[id], "socks", "ownedSocks", "buy-sock", "equip-sock", "unequip-sock"));
  }
  return rows;
}

export function hatShopItems(state) {
  const rows = [
    headerItem("Running hats", "A small fatigue cut on a tiring run. The cap on your sprite takes the brand color. No logos."),
  ];
  for (const id of Object.keys(HATS)) {
    if (!isUnlocked(HATS[id], state)) continue;
    rows.push(wearableRow(state, HATS[id], "hat", "ownedHats", "buy-hat", "equip-hat", "unequip-hat"));
  }
  return rows;
}

export function gelShopItems(state) {
  return Object.values(FUEL)
    .filter((entry) => entry.kind === "gel" && isUnlocked(entry, state))
    .map((entry) => item(
      `${newTag(entry, state)}${entry.name}`,
      gelMenuDetail(state, entry.id),
      { type: "buy", id: entry.id },
      state.coins < pricedGel(state, entry.price).cost,
      "Not enough coins.",
    ));
}

function wearableRow(state, entry, slot, ownedKey, buyType, equipType, unequipType) {
  const owned = (state.gear[ownedKey] || []).includes(entry.id);
  const on = state.gear[slot] === entry.id;
  const text = slot === "socks" ? sockTradeText(entry) : hatTradeText(entry);
  if (!owned) {
    return item(
      `Buy ${entry.name}`,
      `${entry.price} coins · ${text}`,
      { type: buyType, id: entry.id },
      state.coins < entry.price,
      `Need ${entry.price} coins.`,
    );
  }
  if (on) return item(`Unequip ${entry.name}`, text, { type: unequipType });
  return item(`Wear ${entry.name}`, text, { type: equipType, id: entry.id });
}

function carryRow(state, entry) {
  const owned = (state.gear.ownedCarry || []).includes(entry.id);
  const on = state.gear.carry === entry.id;
  const price = pricedCarry(state, entry.id);
  if (!owned) {
    const costText = price.deal ? `${price.cost} coins (was ${price.base})` : `${price.cost} coins`;
    return item(
      `Buy ${entry.name}`,
      `${costText} · +${carryNutrition(entry)} max nutrition · ${entry.kind === "belt" ? "no speed penalty" : "−speed in short road races"}`,
      { type: "buy-carry", id: entry.id },
      state.coins < price.cost,
      `Need ${price.cost} coins.`,
    );
  }
  if (on) {
    return item(`Unequip ${entry.name}`, carryTradeText(entry), { type: "unequip-carry" });
  }
  return item(`Wear ${entry.name}`, carryTradeText(entry), { type: "equip-carry", id: entry.id });
}

/**
 * Page size is five rows plus the next button. A phone at 390 by 844
 * shows about that many menu rows under the HUD and above the d-pad.
 * Shorter racks skip the pager so a three-model brand is not a page.
 */
const SHOP_PAGE = 5;

function pageItems(rows, page, action) {
  const pages = Math.max(1, Math.ceil(rows.length / SHOP_PAGE));
  const safe = Math.min(Math.max(0, page || 0), pages - 1);
  if (pages === 1) return rows;
  const slice = rows.slice(safe * SHOP_PAGE, safe * SHOP_PAGE + SHOP_PAGE);
  const nav = [];
  if (safe > 0) {
    nav.push(item("Previous page", `Page ${safe + 1} of ${pages}`, { ...action, page: safe - 1, replace: true }));
  }
  if (safe < pages - 1) {
    nav.push(item("Next page", `Page ${safe + 1} of ${pages}`, { ...action, page: safe + 1, replace: true }));
  }
  return [
    headerItem(`Page ${safe + 1} of ${pages}`, "Next keeps a long rack short on a phone."),
    ...slice,
    ...nav,
  ];
}

function groupsOf(list, state) {
  const groups = [];
  const index = new Map();
  for (const entry of list) {
    if (!isUnlocked(entry, state)) continue;
    const brand = entry.brand || "Other";
    if (!index.has(brand)) {
      const group = { brand, items: [] };
      index.set(brand, group);
      groups.push(group);
    }
    index.get(brand).items.push(entry);
  }
  return groups;
}

function sinceLine(item) {
  const id = unlockCityOf(item);
  const city = id ? CITIES[id] : null;
  if (!id || id === "brick-city") return "On the shelf from Brick City.";
  return `Arrived with ${city ? city.name : id}. It stays on the shelf after you leave.`;
}

function brandRows(groups, state, actionType, extra) {
  return groups.map((group) => {
    const fresh = group.items.some((entry) => isNewUnlock(entry, state));
    return item(
      `${fresh ? "NEW " : ""}${group.brand}`,
      `${group.items.length} model${group.items.length === 1 ? "" : "s"}`,
      { type: actionType, brand: group.brand, ...extra },
    );
  });
}

function shoeTabs(style) {
  return [
    ["trail", "Trail"],
    ["road", "Marathon"],
    ["versatile", "Backyard"],
  ].map(([id, label]) => ({
    label,
    active: id === style,
    action: { type: "open-shop-style", style: id, replace: true },
  }));
}

function carryTabs(kind) {
  return [
    ["belt", "Belts"],
    ["vest", "Vests"],
  ].map(([id, label]) => ({
    label,
    active: id === kind,
    action: { type: "open-carry-kind", kind: id, replace: true },
  }));
}

function fuelTabs(kind) {
  return [
    ["gel", "Gels"],
    ["shake", "Shakes"],
    ["flask", "Flasks"],
  ].map(([id, label]) => ({
    label,
    active: id === kind,
    action: { type: "open-fuel-kind", kind: id, replace: true },
  }));
}

function shoeStyleView(state, style) {
  const shoes = shoesOfStyle(style).filter((shoe) => shoe.price > 0);
  return {
    title: `${styleLabel(style)} shoes`,
    intro: "Left and right switch style. A brand opens its models.",
    testId: "shoe-shop",
    tabs: shoeTabs(style),
    items: brandRows(groupsOf(shoes, state), state, "open-shop-brand", { style }),
  };
}

function shoeBrandView(state, style, brand) {
  const shoes = shoesOfStyle(style).filter((shoe) => shoe.brand === brand && shoe.price > 0 && isUnlocked(shoe, state));
  return {
    title: brand,
    intro: `${styleLabel(style)}. Open a model for the tradeoff.`,
    testId: "shoe-brand",
    items: shoes.map((shoe) => {
      const owned = state.gear.owned.includes(shoe.id);
      const priced = shoePriceDetail(state, shoe, owned);
      return item(
        `${newTag(shoe, state)}${shoe.name}`,
        owned ? "Owned · open for wear and replace" : `${priced.cost} coins · open for the tradeoff`,
        { type: "open-gear-detail", shelf: "shoe", id: shoe.id },
      );
    }),
  };
}

function carryKindView(state, kind) {
  const list = Object.values(CARRY).filter((entry) => entry.kind === kind && !entry.wild);
  const noun = kind === "belt" ? "Belts" : "Vests";
  return {
    title: noun,
    intro: kind === "belt"
      ? "+5 max nutrition. No speed penalty. Left and right switch."
      : "+10 max nutrition. A small short-road penalty. Left and right switch.",
    testId: "carry-shop",
    tabs: carryTabs(kind),
    items: brandRows(groupsOf(list, state), state, "open-carry-brand", { kind }),
  };
}

function carryBrandView(state, kind, brand) {
  const list = Object.values(CARRY).filter((entry) => entry.kind === kind && entry.brand === brand && !entry.wild && isUnlocked(entry, state));
  return {
    title: brand,
    intro: kind === "belt" ? "Belts. Open a model for the price." : "Vests. Open a model for the price.",
    testId: "carry-brand",
    items: list.map((entry) => item(
      `${newTag(entry, state)}${entry.name}`,
      `${pricedCarry(state, entry.id).cost} coins`,
      { type: "open-gear-detail", shelf: "carry", id: entry.id },
    )),
  };
}

function wearableShop(state, table, title, intro, testId, pageAction) {
  const rows = Object.values(table)
    .filter((entry) => isUnlocked(entry, state))
    .map((entry) => item(
      `${newTag(entry, state)}${entry.name}`,
      `${entry.price} coins · ${entry.brand}`,
      { type: "open-gear-detail", shelf: pageAction.shelf, id: entry.id },
    ));
  return {
    title,
    intro,
    testId,
    items: pageItems(rows, pageAction.page, pageAction),
  };
}

function fuelKindView(state, kind, page) {
  const titles = { gel: "Gels", shake: "Shakes", flask: "Flasks" };
  const rows = Object.values(FUEL)
    .filter((entry) => entry.kind === kind && isUnlocked(entry, state))
    .map((entry) => item(
      `${newTag(entry, state)}${entry.name}`,
      kind === "gel" ? gelMenuDetail(state, entry.id) : `${entry.price} coins · ${entry.blurb}`,
      { type: "open-gear-detail", shelf: "fuel", id: entry.id },
    ));
  return {
    title: titles[kind] || "Nutrition",
    intro: "Left and right switch. A gel is still one gel. A later flavor is not a stronger one.",
    testId: kind === "gel" ? "gel-shop" : "fuel-shop",
    tabs: fuelTabs(kind),
    items: pageItems(rows, page, { type: "open-fuel-kind", kind }),
  };
}

function gearDetail(state, shelf, id) {
  if (shelf === "shoe") {
    const shoe = shoeById(id);
    if (!shoe) return null;
    const owned = state.gear.owned.includes(id);
    const priced = shoePriceDetail(state, shoe, owned);
    const lines = [
      shoe.blurb,
      shoeTradeText(shoe),
      `${shoe.maxMiles} miles before they wear out.`,
      sinceLine(shoe),
      isNewUnlock(shoe, state) ? "NEW. This city just put it on the wall." : "",
    ].filter(Boolean);
    const items = [];
    if (!owned) {
      items.push(item(
        `Buy for ${priced.cost} coins`,
        priced.deal ? `Was ${priced.base}. ${shoe.brand}` : shoe.brand,
        { type: "shoe", id },
        state.coins < priced.cost,
        `Need ${priced.cost} coins.`,
      ));
    } else {
      if (state.gear.equipped !== id) items.push(item("Wear these", "Free to swap", { type: "equip", id }));
      items.push(item(
        priced.free ? "Replace for free" : `Replace for ${priced.cost} coins`,
        `${priced.detail}`,
        { type: "shoe", id },
        state.coins < priced.cost,
        `Need ${priced.cost} coins.`,
      ));
    }
    return { title: `${newTag(shoe, state)}${shoe.name}`, intro: lines.join("\n"), items, testId: "item-detail" };
  }
  if (shelf === "carry") {
    const entry = carryById(id);
    if (!entry) return null;
    const owned = (state.gear.ownedCarry || []).includes(id);
    const price = pricedCarry(state, id);
    const lines = [entry.blurb, carryTradeText(entry), sinceLine(entry)].filter(Boolean);
    if (isNewUnlock(entry, state)) lines.push("NEW. This city just put it on the wall.");
    const items = [];
    if (!owned) {
      const costText = price.deal ? `${price.cost} coins (was ${price.base})` : `${price.cost} coins`;
      items.push(item(
        `Buy for ${costText}`,
        entry.brand,
        { type: "buy-carry", id },
        state.coins < price.cost,
        `Need ${price.cost} coins.`,
      ));
    } else if (state.gear.carry === id) {
      items.push(item(`Unequip ${entry.name}`, carryTradeText(entry), { type: "unequip-carry" }));
    } else {
      items.push(item(`Wear ${entry.name}`, carryTradeText(entry), { type: "equip-carry", id }));
    }
    return { title: `${newTag(entry, state)}${entry.name}`, intro: lines.join("\n"), items, testId: "item-detail" };
  }
  if (shelf === "socks" || shelf === "hat") {
    const table = shelf === "socks" ? SOCKS : HATS;
    const entry = table[id];
    if (!entry) return null;
    const slot = shelf === "socks" ? "socks" : "hat";
    const ownedKey = shelf === "socks" ? "ownedSocks" : "ownedHats";
    const buyType = shelf === "socks" ? "buy-sock" : "buy-hat";
    const equipType = shelf === "socks" ? "equip-sock" : "equip-hat";
    const unequipType = shelf === "socks" ? "unequip-sock" : "unequip-hat";
    const text = shelf === "socks" ? sockTradeText(entry) : hatTradeText(entry);
    const owned = (state.gear[ownedKey] || []).includes(id);
    const lines = [entry.blurb, text, sinceLine(entry)];
    if (isNewUnlock(entry, state)) lines.push("NEW. This city just put it on the wall.");
    const items = [];
    if (!owned) {
      items.push(item(
        `Buy for ${entry.price} coins`,
        entry.brand,
        { type: buyType, id },
        state.coins < entry.price,
        `Need ${entry.price} coins.`,
      ));
    } else if (state.gear[slot] === id) {
      items.push(item(`Unequip ${entry.name}`, text, { type: unequipType }));
    } else {
      items.push(item(`Wear ${entry.name}`, text, { type: equipType, id }));
    }
    return { title: `${newTag(entry, state)}${entry.name}`, intro: lines.join("\n"), items, testId: "item-detail" };
  }
  if (shelf === "fuel") {
    const entry = FUEL[id];
    if (!entry) return null;
    const price = entry.kind === "gel" ? pricedGel(state, entry.price) : { cost: entry.price, name: null, base: entry.price };
    const lines = [entry.blurb, sinceLine(entry)];
    if (price.name) lines.push(`${price.name} deal. Was ${entry.price} coins.`);
    if (isNewUnlock(entry, state)) lines.push("NEW. This city just put it on the wall.");
    return {
      title: `${newTag(entry, state)}${entry.name}`,
      intro: lines.join("\n"),
      items: [
        item(
          `Buy for ${price.cost} coins`,
          entry.brand,
          { type: "buy", id },
          state.coins < price.cost,
          "Not enough coins.",
        ),
      ],
      testId: "item-detail",
    };
  }
  return null;
}

/**
 * One door for every Run Store rack. PlayScreen asks this instead of
 * building a list itself, so the phone tabs and the pages stay in the
 * same place as the unlock rules. replace on an action means "switch
 * tab or page", and the screen keeps the menu underneath as Back.
 */
export function presentShop(action, state) {
  if (!action) return null;
  if (action.type === "open-shoe-categories" || action.type === "open-shop") return shoeStyleView(state, "trail");
  if (action.type === "open-shop-style") return shoeStyleView(state, action.style || "trail");
  if (action.type === "open-shop-brand") return shoeBrandView(state, action.style, action.brand);
  if (action.type === "open-carry-shop") return carryKindView(state, "belt");
  if (action.type === "open-carry-kind") return carryKindView(state, action.kind || "belt");
  if (action.type === "open-carry-brand") return carryBrandView(state, action.kind, action.brand);
  if (action.type === "open-socks") {
    return wearableShop(state, SOCKS, "Socks", "Long ultras lose a little fatigue. Some pairs also ease blisters.", "sock-shop", { type: "open-socks", shelf: "socks", page: action.page });
  }
  if (action.type === "open-hats") {
    return wearableShop(state, HATS, "Hats", "A small fatigue cut. The cap takes the brand color. No logos.", "hat-shop", { type: "open-hats", shelf: "hat", page: action.page });
  }
  if (action.type === "open-gels" || action.type === "open-fuel") return fuelKindView(state, "gel", 0);
  if (action.type === "open-fuel-kind") return fuelKindView(state, action.kind || "gel", action.page || 0);
  if (action.type === "open-gear-detail") return gearDetail(state, action.shelf, action.id);
  return null;
}

/**
 * The bus is not running yet, so the depot does not call this. A test,
 * a debug save, and a future trip do. It only writes citiesReached.
 * It does not move you, and it does not read or write state.city, because
 * that field is the cafe and clinic price table for the town you can
 * actually stand in. Naming a later town keeps every earlier town.
 */
export function arriveInCity(state, cityId) {
  if (!CITY_UNLOCK_ORDER.includes(cityId)) {
    return { ok: false, state, lines: ["That town is not on the road."], ticker: "" };
  }
  const before = citiesReached(state);
  if (before.includes(cityId)) {
    return { ok: true, state, lines: [], ticker: "" };
  }
  const next = clone(state);
  next.citiesReached = normalizeCitiesReached([...(next.citiesReached || []), cityId]);
  const lines = [];
  const msg = catalogArrivalMessage(next);
  if (msg) lines.push(msg);
  return { ok: true, state: next, lines, ticker: "" };
}

export function closetItems(state) {
  const rows = [];
  const eat = canEatGel(state);
  rows.push(item(
    eat.ok ? "Eat 1 gel (+1 energy)" : "Eat a gel",
    eat.ok ? "0 coins · +1 energy · +12 nutrition" : eat.reason,
    { type: "eat-gel" },
    !eat.ok,
    eat.reason,
  ));
  const shakes = state.shakes || 0;
  rows.push(item(
    shakes > 0 ? `Drink protein shake (${shakes})` : "Drink a protein shake",
    shakes > 0
      ? `0 energy · −${PROTEIN_FATIGUE_RELIEF} fatigue · clears soreness`
      : "No protein shake in the pocket.",
    { type: "use-shake" },
    shakes <= 0,
    "No protein shake in the pocket.",
  ));
  const flasks = state.flasks || 0;
  rows.push(item(
    flasks > 0 ? `Use soft flask (${flasks})` : "Use a soft flask",
    flasks > 0
      ? `0 energy · +${FLASK_RACE_BONUS} nutrition at the next race`
      : "No soft flask in the pocket.",
    { type: "drink-flask" },
    flasks <= 0,
    "No soft flask in the pocket.",
  ));
  rows.push(headerItem("Shoes", "One pair at a time."));
  for (const id of state.gear.owned || []) {
    const shoe = shoeById(id);
    const worn = shoeWear(state.gear, id);
    const on = state.gear.equipped === id;
    rows.push(item(
      on ? `[${styleLabel(shoe.style)}] ${shoe.name} (on)` : `Equip [${styleLabel(shoe.style)}] ${shoe.name}`,
      `${shoeTradeText(shoe)} · ${worn.label} · ${wearPercent(state.gear, id)}% wear · ${Math.round(state.gear.miles[id] || 0)}/${shoe.maxMiles} mi`,
      { type: "equip", id },
      on,
      "Already wearing these.",
    ));
  }
  rows.push(headerItem("Belts & vests", "One fuel-carry item. Belts +5, vests +10."));
  const ownedCarry = state.gear.ownedCarry || [];
  if (state.gear.carry) {
    const wornItem = carryById(state.gear.carry);
    rows.push(item(
      `Unequip ${wornItem ? wornItem.name : "fuel carry"}`,
      wornItem ? carryTradeText(wornItem) : "Back to max nutrition 100",
      { type: "unequip-carry" },
    ));
  }
  if (ownedCarry.length === 0) {
    rows.push(item("No belt or vest yet", "The Run Store sells them", { type: "noop" }, true, "Buy one at the Run Store."));
  }
  for (const id of ownedCarry) {
    if (id === state.gear.carry) continue;
    const entry = carryById(id);
    if (!entry) continue;
    rows.push(item(
      `Equip ${entry.name}`,
      carryTradeText(entry),
      { type: "equip-carry", id },
    ));
  }
  rows.push(headerItem("Socks", "One pair. They ease long ultras."));
  pushWearableCloset(rows, state, "socks", "ownedSocks", sockById, sockTradeText, "equip-sock", "unequip-sock", "No socks yet");
  rows.push(headerItem("Hats", "One hat. The sprite's cap takes its color."));
  pushWearableCloset(rows, state, "hat", "ownedHats", hatById, hatTradeText, "equip-hat", "unequip-hat", "No hat yet");
  rows.push(item("Sponsors", "Deals, standing, obligations", { type: "open-sponsors" }));
  return rows;
}

function pushWearableCloset(rows, state, slot, ownedKey, lookup, trade, equipType, unequipType, emptyLabel) {
  const owned = state.gear[ownedKey] || [];
  if (state.gear[slot]) {
    const worn = lookup(state.gear[slot]);
    rows.push(item(
      `Unequip ${worn ? worn.name : slot}`,
      worn ? trade(worn) : "",
      { type: unequipType },
    ));
  }
  if (owned.length === 0) {
    rows.push(item(emptyLabel, "The Run Store sells them", { type: "noop" }, true, "Buy one at the Run Store."));
  }
  for (const id of owned) {
    if (id === state.gear[slot]) continue;
    const entry = lookup(id);
    if (!entry) continue;
    rows.push(item(`Equip ${entry.name}`, trade(entry), { type: equipType, id }));
  }
}

function offerTermsDetail(kind, sponsor, offer) {
  if (kind === "nutrition") return nutritionPerkText(sponsor);
  if (kind === "gear") return gearPerkText(sponsor, offer);
  return shoePerkText(sponsor, offer);
}

function emptySlotLabel(kind) {
  if (kind === "shoe") return "No shoe sponsor";
  if (kind === "gear") return "No gear sponsor";
  return "No nutrition sponsor";
}

function signedTerms(state, kind) {
  if (kind === "shoe") return shoeDealNumbers(state);
  if (kind === "gear") return gearDealNumbers(state);
  return null;
}

function sponsorRows(state, kind, ids) {
  const field = sponsorField(kind);
  const activeId = state.sponsors?.[field] || null;
  const pending = liveOffer(state, kind);
  const rows = [];
  if (activeId) {
    const sponsor = sponsorById(kind, activeId);
    if (sponsor) {
      const terms = signedTerms(state, kind);
      const perk = offerTermsDetail(kind, sponsor, terms);
      rows.push(item(
        `End ${sponsor.name} deal`,
        `Standing ${standingOf(state, sponsor.id)}. ${perk}`,
        { type: "end-sponsor", kind },
      ));
    }
  } else {
    rows.push(item(
      emptySlotLabel(kind),
      "Brands offer when a result in their style is good enough.",
      { type: "noop" },
      true,
      "No deal yet.",
    ));
  }
  if (pending) {
    const sponsor = sponsorById(kind, pending.id);
    if (sponsor) {
      const perk = offerTermsDetail(kind, sponsor, pending);
      rows.push(item(
        `Accept ${sponsor.name}`,
        perk,
        { type: "sign-sponsor", kind, id: pending.id },
      ));
      rows.push(item(
        `Decline ${sponsor.name}`,
        `They wait ${COOLDOWN_PASS} days before asking again.`,
        { type: "decline-offer", kind },
      ));
    }
  }
  const locked = [];
  const watching = [];
  for (const id of ids) {
    if (id === activeId || id === pending?.id) continue;
    const sponsor = sponsorById(kind, id);
    const status = gateStatus(state, sponsor);
    if (!status.open) {
      const needs = status.needs.filter((need) => !need.ok).map((need) => need.label).join(" · ");
      locked.push(item(
        `${sponsor.name} · not interested yet`,
        needs,
        { type: "noop" },
        true,
        `${sponsor.name} is not interested yet.`,
      ));
      continue;
    }
    watching.push(item(
      `${sponsor.name} · watching`,
      "No offer right now.",
      { type: "noop" },
      true,
      "They have not made an offer.",
    ));
  }
  rows.push(...watching);
  rows.push(...locked);
  return rows;
}

function slotTestId(line) {
  if (line.startsWith("Shoe sponsor")) return "sponsor-slot-shoe";
  if (line.startsWith("Nutrition sponsor")) return "sponsor-slot-nutrition";
  if (line.startsWith("Gear sponsor")) return "sponsor-slot-gear";
  return undefined;
}

export function sponsorMenuItems(state) {
  const rows = [];
  const job = state.sponsors?.obligation;
  if (job && job.kind === "gear" && job.task === "wear") {
    const brand = sponsorById("gear", job.sponsorId);
    const name = brand ? brand.name : "your sponsor";
    const itemOn = carryById(state.gear?.carry);
    const wearing = Boolean(brand && itemOn && brand.brands.includes(itemOn.brand));
    rows.push(item(
      wearing ? `${name} kit is on` : `Wear a ${name} belt or vest`,
      wearing
        ? `Your next race settles this. +${job.pay} coins if you finish in it.`
        : `The note is your next race, in a ${name} belt or vest.`,
      { type: "noop" },
      true,
      wearing ? "Start a race while wearing it." : "Equip their belt or vest, then race.",
    ));
    rows.push(item(
      "Skip the wear note",
      `${name} standing goes down. Too many skips ends the deal.`,
      { type: "obligation", choice: "skip" },
    ));
  } else if (job) {
    const brand = sponsorById(job.kind, job.sponsorId);
    const name = brand ? brand.name : "your sponsor";
    const tired = readEnergy(state) < OBLIGATION_ENERGY;
    rows.push(item(
      `Do ${job.label}`,
      `${OBLIGATION_ENERGY} energy · +${job.pay} coins · ${name} standing up`,
      { type: "obligation", choice: "accept" },
      tired,
      LOW_ENERGY,
    ));
    rows.push(item(
      `Skip ${job.label}`,
      `${name} standing goes down. Too many skips ends the deal.`,
      { type: "obligation", choice: "skip" },
    ));
  } else if (state.sponsors?.shoe || state.sponsors?.nutrition || state.sponsors?.gear) {
    rows.push(headerItem("No obligation today", "The next note shows up after you sleep."));
  }
  for (const line of sponsorSlotLines(state)) {
    rows.push(headerItem(line, "", slotTestId(line)));
  }
  rows.push(headerItem("Shoe deals", "One shoe sponsor. Rivals can offer better terms."));
  rows.push(...sponsorRows(state, "shoe", SHOE_SPONSOR_IDS));
  rows.push(headerItem("Nutrition deals", "One fuel deal. Stacks with a belt or vest. No speed penalty."));
  rows.push(...sponsorRows(state, "nutrition", NUTRITION_SPONSOR_IDS));
  rows.push(headerItem("Gear deals", "One belt-and-vest sponsor. Rivals can offer better terms."));
  rows.push(...sponsorRows(state, "gear", GEAR_SPONSOR_IDS));
  return rows;
}

export function chatLines(locationId, state = null) {
  const lakeportLine = lakeportChat(locationId);
  if (lakeportLine) return lakeportLine;
  const flatlandLine = flatlandChat(locationId);
  if (flatlandLine) return flatlandLine;
  if (locationId === "chat-juniper") {
    return {
      speaker: "Juniper Hale",
      lines: [
        "The dirt loop is kind until it isn't.",
        "Five of those and the ranger starts to know your name.",
        "Otto Venn hangs farther south on the trail if you want a soft race.",
      ],
    };
  }
  if (locationId === "chat-bram") {
    return {
      speaker: "Coach Bram",
      lines: [
        "Easy days are still training days.",
        "Peak gets you the 5K. Endurance gets you home after.",
        "Kit Solano times fountain laps. Tess Quay owns the grocery block.",
      ],
    };
  }
  if (locationId === "chat-ned") {
    return {
      speaker: "Ned Brickley",
      lines: [
        "Ten energy blocks. Sleep fills them. Gels buy one back.",
        "Wi-Fi at Tangentline does not cost energy, but it still spends the day.",
        "If the Cornerstone Pace Club ever invites you, it's because you finished real races and studied.",
      ],
    };
  }
  if (locationId === "chat-pia") {
    return {
      speaker: "Pia Moss",
      lines: [
        "The community garden listens for footsteps on the park trail.",
        "Talk to me at the garden board if you want a small chore.",
      ],
    };
  }
  if (locationId === "chat-harlan") {
    return {
      speaker: "Harlan Voss",
      lines: [
        "This kiln used to fire the bricks under your shoes.",
        "Brick City grew east. The overlook stayed. Good place to breathe before a hard week.",
      ],
    };
  }
  if (locationId === "chat-lina") {
    if (state && isRunClubMember(state)) {
      return {
        speaker: "Lina Shore",
        lines: [
          `${RUN_CLUB_NAME} meets at this gazebo.`,
          "Group run once a week. Optional. Costs energy like a normal easy run.",
          runClubSegmentTip(state),
        ],
      };
    }
    if (state && (state.runClub?.invited || runClubInviteReady(state))) {
      return {
        speaker: "Lina Shore",
        lines: [
          `You're on the invite list for ${RUN_CLUB_NAME}.`,
          "Stand on the club mat and join when you're ready. Rematches and side quests stay optional.",
        ],
      };
    }
    return {
      speaker: "Lina Shore",
      lines: [
        `${RUN_CLUB_NAME} is invite-only.`,
        `Brick City 5K, Community 10K, and ${RUN_CLUB_WIFI_TURNS} Wi-Fi hours at Tangentline. Total hours, not a streak.`,
      ],
    };
  }
  if (locationId === "chat-drew") {
    return {
      speaker: "Drew Pebble",
      lines: [
        isRunClubMember(state)
          ? "Member tip: even splits on Brick Street. The fountain bend eats people who go out hot."
          : "Club members get the boring tips that save races. Earn the invite first.",
      ],
    };
  }
  if (locationId === "chat-sable") {
    return {
      speaker: "Sable Wren",
      lines: [
        isRunClubMember(state)
          ? "Member tip: a nap before a night city run is not weakness. It's a headlamp you can't buy yet."
          : "I talk pace once you're stamped in. Until then, wave from the road.",
      ],
    };
  }
  if (locationId === "depot") {
    // Depot is a menu now (menuFor). Fallback chat if menu missed.
    return {
      speaker: "Sam Hollis",
      lines: [
        "Finish the Brick City Half and Marathon to open the road to Ridgeview.",
        "Walk it once. After you arrive, this depot buses you between discovered cities.",
        "Finish all four Ridgeview premiers to open the road to Flatland.",
        "Finish Flatland's three premier yards to open the road to Lakeport.",
      ],
    };
  }
  if (locationId === "guide-dylan") {
    return {
      speaker: "Dylan Broman",
      lines: [
        "Dylan Broman, Ridgeview guide. Trails climb from here.",
        "Premier races: 50K, then 100K, 100 Mile, 200 Mile. Finish one to open the next.",
        "Tall grass hides running watches. Segments need one.",
      ],
    };
  }
  if (locationId === "guide-dark") {
    return {
      speaker: "Dark Mowdle",
      lines: [
        "Dark Mowdle. Flatland. Last one standing.",
        "The bell corral is west, in the hills. 4.167 every hour. Practice is gentler. Premiers are not.",
        "Granite Avenue runs to the dome. The lake and the bridges are south.",
      ],
    };
  }
  if (locationId === "chat-nessa") {
    return {
      speaker: "Nessa Quill",
      lines: ["Cafe Wi-Fi still works up here. Forecast is on the radio board."],
    };
  }
  if (locationId === "chat-wren") {
    // Trailhead ranger beside the park mat — points at the gold tile, not
    // a locked gate. Keep lines short so the first A press teaches the run.
    return {
      speaker: "Wren Vale",
      lines: [
        "Trail runs start on that gold mat beside me.",
        "Stand on it and press A — easy loops head south through the meadow.",
        "Tall grass hides finds. The TRAILS board marks the gate in.",
      ],
    };
  }
  if (locationId === "chat-lane") {
    // Track starter beside the Ridgeview booth mat. Same teaching job as
    // Wren: point at the gold tile. The menu still opens from the mat.
    return {
      speaker: "Lane Holt",
      lines: [
        "Track runs start on that gold mat beside me.",
        "Stand on it and press A — intervals and the local races are posted there.",
        "The TRACK board marks this entrance. The red oval is the lane.",
      ],
    };
  }
  if (locationId === "road-exit-ridgeview" || locationId === "road-brick-exit") {
    if (!ridgeviewRoadOpen(state)) {
      return { speaker: "Road sign", lines: [roadExitBlockedMessage("brick-city")] };
    }
    return {
      speaker: "Road sign",
      lines: ["Ridge Road east to Ridgeview. Optional racers on the shoulder."],
    };
  }
  if (locationId === "road-exit-flatland") {
    if (!flatlandRoadOpen(state)) {
      return { speaker: "Trail Post", lines: [roadExitBlockedMessage("ridgeview")] };
    }
    return {
      speaker: "Trail Post",
      lines: ["Farm road east to Flatland. Optional challengers — race or walk past."],
    };
  }
  if (locationId === "road-west" || locationId === "road-east") {
    return null;
  }
  if (locationId === "rival") {
    return {
      speaker: "Remy Calder",
      lines: ["You again. One mile, no excuses. Readiness board is right there if you want the truth first."],
    };
  }
  if (locationId === "garden") {
    return {
      speaker: "Community Garden",
      lines: [
        "Raised beds, soft dirt, and Pia's clipboard.",
        "Press A on Pia for the park-trail chore if you want it.",
      ],
    };
  }
  if (locationId === "library") {
    return {
      speaker: "Branch Nook",
      lines: [
        "A tiny shelf of race reports and local maps.",
        "The real study still happens on the Wi-Fi at Tangentline Roasters.",
      ],
    };
  }
  if (locationId === "kiln") {
    return {
      speaker: "Brick Kiln Overlook",
      lines: [
        "Old chimney. New view of the east blocks.",
        "Harlan Voss will talk bricks until the sun goes down.",
      ],
    };
  }
  return null;
}

/**
 * Dialogue + race choice for Tess / Kit / Otto / Mara.
 * Rematch copy only appears after the cooldown.
 */
export function streetRaceChat(locationId, state) {
  const opponent = streetOpponentByLocation(locationId);
  if (!opponent) return null;
  const raced = hasRacedBefore(state, opponent.id);
  const ready = rematchReady(state, opponent.id);
  let lines;
  if (!raced) {
    lines = [
      opponent.blurb,
      `${opponent.name}: "Short race. No medals. You in?"`,
    ];
  } else if (ready) {
    lines = [
      `${opponent.name}: "Been about a week or two. Rematch? Just for fun. Skip it if you're busy."`,
    ];
  } else {
    lines = [
      `${opponent.name}: "Good race. Give it a week or two and I'll be itchy for another."`,
      "Optional rematch later. Nothing story-locked behind it.",
    ];
  }
  const canRace = !raced || ready;
  return {
    speaker: opponent.name,
    lines,
    opponentId: opponent.id,
    canRace,
    choices: canRace
      ? [
          { id: "street-race", label: raced ? "Rematch" : "Race" },
          { id: "later", label: "Not now" },
        ]
      : [{ id: "later", label: "See you" }],
  };
}

export function calendarView(state) {
  return {
    when: formatWhen(state.calendar),
    weekIndex: state.calendar.weekIndex,
    weekMiles: state.calendar.weekMiles,
    weekXp: state.calendar.weekXp,
    daysSinceRun: state.calendar.daysSinceRun,
    hardWeeks: state.calendar.hardWeeks,
    races: [
      { name: "Brick City 5K", status: "Open", detail: "Local Track" },
      {
        name: "Community 10K",
        status: isTenKOpen(state) ? "Open" : "Locked",
        detail: isTenKOpen(state) ? "Local Track" : entryNeedsMessage(tenKStatus(state).needs),
      },
      {
        name: "Brick City Half",
        status: isHalfOpen(state) ? "Open" : "Locked",
        detail: isHalfOpen(state) ? "Local Track" : entryNeedsMessage(halfStatus(state).needs),
      },
      {
        name: "Brick City Marathon",
        status: isMarathonOpen(state) ? "Open" : "Locked",
        detail: isMarathonOpen(state) ? "Local Track" : entryNeedsMessage(marathonStatus(state).needs),
      },
      {
        name: "Mountain trail",
        status: isMountainOpen(state) ? "Open" : "Locked",
        detail: describeNeeds(mountainStatus(state).needs),
      },
    ],
    history: state.weeklyHistory,
    sponsorNotes: sponsorSummaryLines(state),
  };
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

export { RUNS, formatWhen };
