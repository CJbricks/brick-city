/**
 * lakeport.js
 * Lakeport dialogue, shop interiors, and the bib errand.
 *
 * The walker does not have rooms inside buildings. A menu is the interior:
 * you stand on the mat, press A, and the text is the shop. The Brass Stoop
 * itself stays on the normal Run Store menu so the city shelf still works.
 *
 * NPCs do not wander. The engine parks each person on one tile. Moving
 * them would need a new step loop, and a moving person is easy to leave
 * standing in a doorway. Tips live in the lines instead.
 *
 * The bib errand uses progress.lakeportBib: null, "started", "seen", "done".
 * Missing on an old save is null. No new save version.
 */

import { maxNutritionFromGear } from "@/lib/catalog";
import { clampMeter } from "@/lib/condition";

export const BRASS_STOOP_NAME = "The Brass Stoop";

/** Felt & Flour. A bun, not a potion. Same idea as a cafe pastry. */
export const BUN_COST = 8;
export const BUN_NUTRITION = 14;

/** Coins Bess hands over once you have read the library board. */
export const BIB_COINS = 16;

const BIB_STATES = new Set(["started", "seen", "done"]);

export function lakeportBib(state) {
  const value = state?.progress?.lakeportBib;
  return BIB_STATES.has(value) ? value : null;
}

export function lakeportChat(locationId) {
  const lines = LAKEPORT_CHATS[locationId];
  if (!lines) return null;
  return lines;
}

const LAKEPORT_CHATS = {
  "guide-willa": {
    speaker: "Willa Keene",
    lines: [
      "Willa Keene. I walk the new arrivals up from the esplanade.",
      "Lantern, Stoop, the mall, Brass Street, then Banner Street and the finish. The river stays on your north.",
      "The oval is Riverbend. Premiers are posted there: Lantern 10K, Bay Half, Lakefront Marathon, Banner Qualifier.",
    ],
  },
  "chat-cora": {
    speaker: "Cora Voss",
    lines: [
      "Track runs start on the gold mat beside the oval.",
      "Stands are brick and ivy. Lanes are the red ring. Press A on the mat for intervals and the race board.",
      "Huett Trains is usually up by the finish gantry if you want a mile that is not on the program.",
    ],
  },
  "chat-rue": {
    speaker: "Rue Marin",
    lines: [
      "Shell's up. The esplanade is the long way. Don't cut through the boat bay.",
      "Three bridges cross the river. The tall one is the cable bridge. The other two are for feet.",
    ],
  },
  "chat-nell": {
    speaker: "Nell Avery",
    lines: [
      "The Brass Stoop is the brownstone with the gold letters. Step down. The shopfront is painted wood.",
      "Brass Street is the shopping row: bindery, bakery, hats, then us. Awning to awning.",
    ],
  },
  "chat-jonah": {
    speaker: "Jonah Pike",
    lines: [
      "Arch & Ivy keeps the race sheets. Arched windows, stone, no shouting.",
      "If Bess sent you, the board inside the library is the one she means.",
    ],
  },
  "chat-ida": {
    speaker: "Ida Cho",
    lines: [
      "Harbor Line. Stairs down, lamp over the arch. I ride it to the finish and walk the last blocks.",
      "The depot bus is the one that changes towns. This stair only goes under Banner Street.",
    ],
  },
  "chat-pax": {
    speaker: "Pax Okonkwo",
    lines: [
      "The garden is the east edge. The gold dome is the hill past it. I came for the finish paint and stayed for the mall trees.",
    ],
  },
  "chat-june": {
    speaker: "June Hale",
    lines: [
      "Easy miles live on the esplanade. If you want company, the Riverbend Chapter mat is down by the oval.",
      "Even pace until the bridge. The wind on the water lies.",
    ],
  },
  "chat-cal": {
    speaker: "Cal Voss",
    lines: [
      "I'm on a long run. Brass Street is for looking. Banner Street is for racing. Don't mix them up on tired legs.",
    ],
  },
  "chat-otis": {
    speaker: "Otis Bram",
    lines: [
      "The mall path is the straight one between the two carriageways. Trees on the north row. Don't treat it like a track.",
    ],
  },
  "chat-lila": {
    speaker: "Lila Fen",
    lines: [
      "Felt & Flour. The bun is on the mat across the street. I step out here so the oven doesn't fog the window.",
    ],
  },
  "chat-samir": {
    speaker: "Samir Cole",
    lines: [
      "The Gilded Elm pours after the finish gun, not before. Dark wood, a brass rail, no race numbers on the bar.",
    ],
  },
  "chat-greta": {
    speaker: "Greta Moss",
    lines: [
      "Ash Court. Buzzers in the lobby, mail slots, a stoop. Runners live upstairs. The street stays quiet before eight.",
    ],
  },
  "chat-noel": {
    speaker: "Noel Park",
    lines: [
      "Necklace Park. The dirt square is the loop. Tall grass inside it hides the odd find.",
      "The south mat is the arboretum gate. The yard bell is the backyard loops, same rules as Flatland.",
    ],
  },
  "chat-ada": {
    speaker: "Ada Quinn",
    lines: [
      "Bleachers fill on marathon morning. Today they're just wood and a felt pennant.",
      "The stripe on Banner Street is paint. You can walk it. The gantry is the grass north of the road.",
    ],
  },
  "chat-nils": {
    speaker: "Nils Ortega",
    lines: [
      "Gym's the brownstone with the pennant. Strength before the long day, not instead of it.",
    ],
  },
  "chat-mina": {
    speaker: "Mina Sol",
    lines: [
      "Inkline. Navy paint, cream cups. Wi-Fi still counts toward the run club, same as every other cafe.",
    ],
  },
  "chat-reed": {
    speaker: "Reed Holt",
    lines: [
      "Dome Hill. The capitol is the gold roof. The path behind me is the one that climbs.",
      "The Dome Hill Mile is on the oval board. This hill is the reason it feels long.",
    ],
  },
  "chat-tessa": {
    speaker: "Tessa Quinn",
    lines: [
      "Riverbend Chapter meets on that gold mat. Same club as Brick City, different roof.",
      "Group run once a week if you're already stamped in.",
    ],
  },
  "chat-yara": {
    speaker: "Yara Singh",
    lines: [
      "Necklace Yard. Same bell as Flatland: 4.167 miles, then you choose. The park around it is the soft part.",
    ],
  },
  "road-view": {
    speaker: "River",
    lines: [
      "The river road. Lakeport is east. Flatland is west. The water is not a shortcut.",
    ],
  },
};

/**
 * Interiors that are not the shared town menus. Null means "not mine,"
 * so Brick City's library chat still runs when you are not in Lakeport.
 */
export function lakeportMenu(locationId, state) {
  if (locationId === "library" && state?.city !== "lakeport") return null;
  if (locationId === "library" && state?.city === "lakeport") return libraryMenu(state);
  const built = MENUS[locationId];
  if (!built) return null;
  return built(state);
}

function item(label, detail, action, disabled = false, reason = "") {
  return { label, detail, action, disabled, reason };
}

function libraryMenu(state) {
  const bib = lakeportBib(state);
  return {
    title: "Arch & Ivy",
    speaker: "Arch & Ivy",
    testId: "library-menu",
    intro: "Stone, three arched windows, a felt pennant over the desk. The finish sheets are on the board.",
    items: [
      item(
        "Read the finish board",
        bib === "started" ? "Bess asked you to look." : "Course notes. Free.",
        { type: "lakeport-library" },
      ),
    ],
  };
}

const MENUS = {
  bookshop(state) {
    return {
      title: "Lantern Bindery",
      speaker: "Lantern Bindery",
      testId: "bookshop-menu",
      intro: "Navy shelves, cream paper, a brass lamp. Maps of the lakefront course, no logos on the spines.",
      items: [item("Browse the course maps", "Look, don't buy.", { type: "lakeport-look", id: "bookshop" })],
    };
  },
  bakery(state) {
    const broke = (state?.coins || 0) < BUN_COST;
    return {
      title: "Felt & Flour",
      speaker: "Felt & Flour",
      testId: "bakery-menu",
      intro: "A bay window of buns. The awning is burgundy felt. It smells like butter, not a gel.",
      items: [
        item(
          "Buy a bay bun",
          `${BUN_COST} coins · +${BUN_NUTRITION} FOOD`,
          { type: "lakeport-bun" },
          broke,
          `Need ${BUN_COST} coins.`,
        ),
      ],
    };
  },
  milliner() {
    return {
      title: "Ivory Brim",
      speaker: "Ivory Brim",
      testId: "milliner-menu",
      intro: "Hats on pegs, a cream awning, varsity letters in the window. Nothing here is a real brand.",
      items: [item("Try a brim", "Look only. The Run Store still sells the hats you can keep.", { type: "lakeport-look", id: "milliner" })],
    };
  },
  lobby() {
    return {
      title: "Ash Court",
      speaker: "Ash Court",
      testId: "lobby-menu",
      intro: "A stoop, a row of buzzers, mail slots, and a runner's bike against the rail. The stairs up are residents only.",
      items: [item("Read the lobby board", "Group run times. No keys for sale.", { type: "lakeport-look", id: "lobby" })],
    };
  },
  subway() {
    return {
      title: "Harbor Line",
      speaker: "Harbor Line",
      testId: "subway-menu",
      intro: "Stairs down under an arch and a round lamp. Not a letter T. The town bus is still the depot.",
      items: [item("Look down the stair", "Trains under Banner Street. You stay up here.", { type: "lakeport-look", id: "subway" })],
    };
  },
  pub() {
    return {
      title: "The Gilded Elm",
      speaker: "The Gilded Elm",
      testId: "pub-menu",
      intro: "Dark wood, a brass rail, felt banners on the wall. Quiet unless the marathon just finished.",
      items: [item("Step inside", "Look. No drink that changes your stats.", { type: "lakeport-look", id: "pub" })],
    };
  },
  boathouse() {
    return {
      title: "Esplanade Boathouse",
      speaker: "Esplanade Boathouse",
      testId: "boathouse-menu",
      intro: "Shells on racks, a dock door, navy and cream paint. The long run is the path outside, not the water.",
      items: [item("Look at the shells", "Rue will talk pace. The boats stay put.", { type: "lakeport-look", id: "boathouse" })],
    };
  },
  overlook() {
    return {
      title: "Dome Hill",
      speaker: "Dome Hill",
      testId: "overlook-menu",
      intro: "The capitol's dome is gold leaf in this light. The common is east of the grid. The river is north.",
      items: [item("Look at the dome", "The Dome Hill Mile is still run from the oval board.", { type: "lakeport-look", id: "overlook" })],
    };
  },
  hall() {
    return {
      title: "Gilt Hall",
      speaker: "Gilt Hall",
      testId: "hall-menu",
      intro: "Brick, a white balcony, and a gilded tower. Old meeting hall, not a shop. The clock is painted on.",
      items: [item("Step into the hall", "Cool stone. A pennant for the lakefront race, nothing else for sale.", { type: "lakeport-look", id: "hall" })],
    };
  },
  "bib-desk"(state) {
    const bib = lakeportBib(state);
    if (bib === "done") {
      return {
        title: "Bib desk",
        speaker: "Bess Hart",
        testId: "bib-menu",
        intro: "Bess already has your name. The box is just pins and string today.",
        items: [item("Bib errand", "Done.", null, true, "You already finished this.")],
      };
    }
    if (bib === "seen") {
      return {
        title: "Bib desk",
        speaker: "Bess Hart",
        testId: "bib-menu",
        intro: "You read the board at Arch & Ivy. Bess checks the pin box.",
        items: [item("Turn in the bib note", `+${BIB_COINS} coins`, { type: "lakeport-bib-turnin" })],
      };
    }
    if (bib === "started") {
      return {
        title: "Bib desk",
        speaker: "Bess Hart",
        testId: "bib-menu",
        intro: "Arch & Ivy, on the plaza. Read the finish board, then come back.",
        items: [item("Still out", "The library mat is on the plaza.", null, true, "Read the board at Arch & Ivy first.")],
      };
    }
    return {
      title: "Bib desk",
      speaker: "Bess Hart",
      testId: "bib-menu",
      intro: "Volunteers pin numbers the week of the lakefront race. Bess has a small errand if you want it.",
      items: [item("Take the bib errand", "Walk to Arch & Ivy and read the board.", { type: "lakeport-bib-start" })],
    };
  },
};

const LOOK_LINES = {
  bookshop: ["Lantern Bindery. A map of the esplanade, a map of Banner Street. You leave them on the table."],
  milliner: ["Ivory Brim. You try a cream cap and put it back. The Run Store is where a hat becomes yours."],
  lobby: ["Ash Court lobby. A note says the chapter run meets at the oval mat. No buzzer is yours."],
  subway: ["Harbor Line. You can see the stair and the lamp. The train is not a bus to another city."],
  pub: ["The Gilded Elm. Felt banners, brass, empty stools. You don't stay."],
  boathouse: ["Esplanade Boathouse. Shells in a row. The door to the dock is shut. The path is the workout."],
  overlook: ["Dome Hill. Gold roof, brick drum, the common below. The mile itself is on the track board."],
  hall: ["Gilt Hall. The tower is gold leaf and brick. A pennant says LAKEFRONT. You step back out."],
};

export function applyLakeportLook(state, id) {
  const lines = LOOK_LINES[id] || ["You look around and step back out."];
  return { ok: true, state, lines, ticker: "" };
}

export function applyBakeryBun(state) {
  if ((state.coins || 0) < BUN_COST) {
    return { ok: false, state, lines: [`A bay bun is ${BUN_COST} coins.`], ticker: "" };
  }
  const next = structuredClone(state);
  next.coins -= BUN_COST;
  const cap = maxNutritionFromGear(next.gear);
  next.condition.nutrition = Math.max(0, Math.min(cap, (next.condition.nutrition || 0) + BUN_NUTRITION));
  next.condition.mealName = "Bay bun";
  next.condition.mealQuality = "ok";
  next.condition.junk = false;
  return { ok: true, state: next, lines: [`Bay bun. +${BUN_NUTRITION} FOOD. The awning smells like butter.`], ticker: "" };
}

export function applyBibStart(state) {
  if (lakeportBib(state) === "done") {
    return { ok: false, state, lines: ["Bess already has your name."], ticker: "" };
  }
  if (lakeportBib(state) === "started" || lakeportBib(state) === "seen") {
    return { ok: false, state, lines: ["You already took the errand. Arch & Ivy is on the plaza."], ticker: "" };
  }
  const next = structuredClone(state);
  next.progress = next.progress || {};
  next.progress.lakeportBib = "started";
  return {
    ok: true,
    state: next,
    lines: ["Bess hands you a blank card.", "Read the finish board inside Arch & Ivy, then come back."],
    ticker: "",
  };
}

export function applyLibraryBoard(state) {
  const bib = lakeportBib(state);
  const lines = ["The board lists the lakefront course: esplanade, the mall, Banner Street, the stripe."];
  if (bib !== "started") {
    return { ok: true, state, lines, ticker: "" };
  }
  const next = structuredClone(state);
  next.progress.lakeportBib = "seen";
  lines.push("You can tell Bess you read it.");
  return { ok: true, state: next, lines, ticker: "" };
}

export function applyBibTurnin(state) {
  if (lakeportBib(state) !== "seen") {
    return { ok: false, state, lines: ["Read the board at Arch & Ivy first."], ticker: "" };
  }
  const next = structuredClone(state);
  next.progress.lakeportBib = "done";
  next.coins = (next.coins || 0) + BIB_COINS;
  next.condition.fatigue = clampMeter((next.condition.fatigue || 0) - 2);
  return {
    ok: true,
    state: next,
    lines: [`Bess pins the card and pays ${BIB_COINS} coins. "See you on Banner Street."`],
    ticker: "",
  };
}
