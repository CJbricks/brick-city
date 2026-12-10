/**
 * flatland.js
 * Flatland dialogue and the small shop menus that are not the six
 * shared buildings.
 *
 * The walker does not have rooms. You stand on the mat, press A, and the
 * text is the shop. Oak Circuit stays on the normal Run Store menu, and
 * Limestone Hall stays on the normal grocery menu, so the shelf and the
 * meal prices do not fork. These extras are look-around counters, plus
 * one taco that fills food the same way a bakery bun does.
 *
 * NPCs do not wander. Moving them would need a new step loop, and a
 * moving person is easy to leave standing in a doorway.
 */

import { maxNutritionFromGear } from "@/lib/catalog";

export const OAK_CIRCUIT_NAME = "Oak Circuit";
export const LIMESTONE_HALL_NAME = "Limestone Hall";

/** A taco from Clay Oven. Food, not a potion. Same idea as a cafe pastry. */
export const TACO_COST = 8;
export const TACO_NUTRITION = 14;

export function flatlandChat(locationId) {
  const lines = FLATLAND_CHATS[locationId];
  if (!lines) return null;
  return lines;
}

const FLATLAND_CHATS = {
  "chat-pax": {
    speaker: "Pax Hollis",
    lines: [
      "Pax Hollis. I ring the bell when the hour is up.",
      "The chute is the dirt west of the corral. Tents are for between loops, not for a nap that skips the bell.",
      "Practice yard first. Premiers are Big's, then Go One More, then Storm City.",
    ],
  },
  "chat-cleo": {
    speaker: "Cleo Marsh",
    lines: [
      "The tower is the campus. The dome is south of it, pink granite, and Granite Avenue runs straight at it.",
      "I run the numbered streets at lunch. Eleventh is the quiet one. Sixth is not.",
    ],
  },
  "chat-omar": {
    speaker: "Omar Diaz",
    lines: [
      "Class let out. The sidewalk on Eleventh is the long way back.",
      "If you want the lake, keep going south until the bridges. Don't cut through the water.",
    ],
  },
  "chat-nina": {
    speaker: "Nina Sol",
    lines: [
      "The Night Whistle is the loud room on Sixth. No cover that changes your stats. The music is the point.",
      "Captain's bakery is the Wi-Fi. This door is just the songs.",
    ],
  },
  "chat-teo": {
    speaker: "Teo Garza",
    lines: [
      "Clay Oven. Tortillas on the griddle, not a gel.",
      "Limestone Hall down the street has the brisket counter when you want a real plate.",
    ],
  },
  "chat-luz": {
    speaker: "Luz Peña",
    lines: [
      "Cart Row. I park on the sidewalk side so the street stays open.",
      "The other cart is east, same idea, later hours.",
    ],
  },
  "chat-ben": {
    speaker: "Ben Calder",
    lines: [
      "Late Cart. If the first window is closed, this one is still plating.",
      "I don't sell shoes. Oak Circuit is south of the lake, black front, one red lamp.",
    ],
  },
  "chat-ada-bats": {
    speaker: "Ada Ruiz",
    lines: [
      "They come out from under the Granite bridge. We stand on the bank, not in the lane.",
      "The trail along the water is the easy loop. The bridges are the way across.",
    ],
  },
  "chat-jon-bats": {
    speaker: "Jon Keel",
    lines: [
      "Bring a jacket. The show is under the bridge and it starts when the sky goes orange.",
      "I'm not racing. Remy Noct might, if you want a mile instead of a crowd.",
    ],
  },
  "chat-wynn": {
    speaker: "Wynn Peck",
    lines: [
      "Last one standing is a choice you make every hour, not a speech.",
      "The hills here are the soft version. The bell is the same bell.",
    ],
  },
  "chat-hal": {
    speaker: "Hal Boone",
    lines: [
      "I crewed Storm City once. Mud, wind, and nobody talking by loop eight.",
      "The practice corral is the place to learn the whistle before you pay for a premier.",
    ],
  },
  "chat-mia": {
    speaker: "Mia Cho",
    lines: [
      "Shoal to Lamp, Eleventh down to Second. The lake cuts the grid, so use a bridge.",
      "Granite is the wide one. It does not turn.",
    ],
  },
  "chat-lev": {
    speaker: "Lev Ortiz",
    lines: [
      "I commute the numbered streets. Sixth is where I walk, not where I run.",
      "The oval is south of Barton, on the Lamp sidewalk. Gold mat, then the lane.",
    ],
  },
  "chat-rae": {
    speaker: "Rae Quinn",
    lines: [
      "Spring Lawn. The pool is the cold one. The dirt square is the run.",
      "Tall grass inside the loop still hides the odd find. The gate to the hills is west, not here.",
    ],
  },
  "chat-jo": {
    speaker: "Jo Pell",
    lines: [
      "Bell Chapter meets on that gold mat. Same club as Brick City, different roof.",
      "Group run once a week if you're already stamped in. The corral is a different bell.",
    ],
  },
  "chat-ned-books": {
    speaker: "Ned Moss",
    lines: [
      "Live Oak Books. Maps of the lake loop and the hill trail. Nothing here is a brand.",
      "The real study is still the Wi-Fi at Captain's.",
    ],
  },
  "chat-ines": {
    speaker: "Ines Vale",
    lines: [
      "Greenbelt gate. The dirt square is the hill loop. The corral sits inside it.",
      "West Rim is the overlook north of the road. The path is one file wide. Don't stand in it.",
    ],
  },
  "chat-cal-rim": {
    speaker: "Cal Bonn",
    lines: [
      "West Rim. Live oaks, then the grid, then the lake if the light is right.",
      "The path behind me drops back to Eighth. It is not a shortcut to the bell.",
    ],
  },
  "chat-pia-cafe": {
    speaker: "Pia Dane",
    lines: [
      "Captain's is the cinnamon and the kolaches. The kettle up the street is just coffee to look at.",
      "Wi-Fi here still counts toward the club, same as every other cafe.",
    ],
  },
  "chat-lane-flat": {
    speaker: "Lane Voss",
    lines: [
      "Gym's the stone building with the east door. Strength before the long day, not instead of it.",
      "Shoal Oval is for the track board. The corral is for the bell.",
    ],
  },
  "chat-tess": {
    speaker: "Tess Haro",
    lines: [
      "Limestone Hall. Stone, timber, produce out front, lights on the patio.",
      "Tortillas, the brisket counter, and a board for chile season. The grocery menu is the one that sells.",
    ],
  },
  "chat-rio": {
    speaker: "Rio Nash",
    lines: [
      "Shoal Kettle. I like the line. The bakery is the one with the Wi-Fi and the kolaches.",
      "If you came for shoes, Oak Circuit is across the lake.",
    ],
  },
};

function item(label, detail, action, disabled = false, reason = "") {
  return { label, detail, action, disabled, reason };
}

/**
 * Menus that are not the shared town switch. Null means "not mine."
 */
export function flatlandMenu(locationId, state) {
  const built = MENUS[locationId];
  if (!built) return null;
  return built(state);
}

const MENUS = {
  taco(state) {
    const broke = (state?.coins || 0) < TACO_COST;
    return {
      title: "Clay Oven",
      speaker: "Clay Oven",
      testId: "taco-menu",
      intro: "A clay oven, a timber counter, tortillas on the griddle. No logo on the awning.",
      items: [
        item(
          "Buy a taco",
          `${TACO_COST} coins · +${TACO_NUTRITION} FOOD`,
          { type: "flatland-taco" },
          broke,
          `Need ${TACO_COST} coins.`,
        ),
      ],
    };
  },
  trucks() {
    return lookMenu(
      "Cart Row",
      "A food truck on the sidewalk edge. The window faces the walk, not the lane.",
      "trucks",
    );
  },
  cart() {
    return lookMenu(
      "Late Cart",
      "The later truck. Same curb, warmer light, nothing that changes your stats.",
      "cart",
    );
  },
  venue() {
    return lookMenu(
      "The Night Whistle",
      "A low room on Sixth. String lights, a small stage, no cover charge that touches your coins.",
      "venue",
    );
  },
  books() {
    return lookMenu(
      "Live Oak Books",
      "Timber shelves and a limestone step. Course maps on the table. You can look.",
      "books",
    );
  },
  kettle() {
    return lookMenu(
      "Shoal Kettle",
      "A small coffee counter. Captain's, down the street, is the one with Wi-Fi and pastries.",
      "kettle",
    );
  },
  capitol() {
    return lookMenu(
      "Granite Dome",
      "Pink granite, a dome, wide steps. Granite Avenue ends at this lawn.",
      "capitol",
    );
  },
  tower() {
    return lookMenu(
      "Tower Lawn",
      "A limestone tower on the campus lawn. The clock is painted on. The door is students only.",
      "tower",
    );
  },
  overlook() {
    return lookMenu(
      "West Rim",
      "Hill country. Live oaks below, the grid and the lake when the haze lifts.",
      "overlook",
    );
  },
  spring() {
    return lookMenu(
      "Spring Pool",
      "A cold pool in the lawn, stone rim, the hike-and-bike trail along the bank. You don't swim it.",
      "spring",
    );
  },
  bats() {
    return lookMenu(
      "Bat Bridge",
      "The Granite Avenue bridge. People gather on the bank at dusk. The deck stays a road.",
      "bats",
    );
  },
};

function lookMenu(title, intro, id) {
  return {
    title,
    speaker: title,
    testId: `${id}-menu`,
    intro,
    items: [item("Look around", "Then step back out.", { type: "flatland-look", id })],
  };
}

const LOOK_LINES = {
  trucks: ["Cart Row. You read the board and leave the window for someone who is eating."],
  cart: ["Late Cart. The griddle is on. You are not hungry enough to wait."],
  venue: ["The Night Whistle. A chord, a light, an empty stool. You step back onto Sixth."],
  books: ["Live Oak Books. A map of the lake loop and a map of the hill trail. You leave them on the table."],
  kettle: ["Shoal Kettle. It smells like coffee. The Wi-Fi is at Captain's."],
  capitol: ["Granite Dome. Pink stone, a round roof, steps wide enough for a crowd. You stay on the mat."],
  tower: ["Tower Lawn. The shaft is limestone. The clock has no seal on it. Class is in session."],
  overlook: ["West Rim. Oaks, then roofs, then the lake. The path back is the one you climbed."],
  spring: ["Spring Pool. Clear and cold. The run is the dirt square around the lawn, not the water."],
  bats: ["Bat Bridge. The crowd faces the water. You can still walk the deck."],
};

export function applyFlatlandLook(state, id) {
  const lines = LOOK_LINES[id] || ["You look around and step back out."];
  return { ok: true, state, lines, ticker: "" };
}

export function applyFlatlandTaco(state) {
  if ((state.coins || 0) < TACO_COST) {
    return { ok: false, state, lines: [`A taco is ${TACO_COST} coins.`], ticker: "" };
  }
  const next = structuredClone(state);
  next.coins -= TACO_COST;
  const cap = maxNutritionFromGear(next.gear);
  next.condition.nutrition = Math.max(0, Math.min(cap, (next.condition.nutrition || 0) + TACO_NUTRITION));
  next.condition.mealName = "Clay Oven taco";
  next.condition.mealQuality = "ok";
  next.condition.junk = false;
  return {
    ok: true,
    state: next,
    lines: [`Taco. +${TACO_NUTRITION} FOOD. The tortilla is still warm.`],
    ticker: "",
  };
}
