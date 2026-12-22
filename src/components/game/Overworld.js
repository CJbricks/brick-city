/**
 * Overworld.js
 * The PixiJS 8 town. React draws the HUD and the menus on top of this
 * canvas; Pixi only draws the map, the neighbors, and you.
 *
 * Crisp pixels come from three choices that have to agree:
 * 1. Textures use nearest-neighbor filtering (no smoothing).
 * 2. The camera and sprites sit on whole pixels (roundPixels).
 * 3. The world is scaled by an integer, so each game pixel becomes a
 *    block of the same screen pixels. CSS image-rendering: pixelated is
 *    the backup if the browser stretches the canvas.
 *
 * v2 tiles are 32px, so the integer scale is about half of v1 (a phone
 * that used to be 2× on 16px tiles is now 1× on 32px tiles). The number
 * of tiles on screen stays in the same range.
 *
 * Movement lives in the Pixi ticker, not in React state. Writing the
 * position into React every frame would re-render the whole HUD 60 times
 * a second. The parent asks for the position when you talk to someone,
 * travel, or save.
 *
 * Draw order, back to front: map, pond shimmer, felt-pennant tips,
 * pixel foot shadows, dust, runners, then a full-screen time-of-day grade,
 * then (dusk and night only) the window and streetlamp glows. The glows
 * are last so the dark wash does not paint over the lamps. Win confetti
 * is a screen-space layer on top of that, and it does not take clicks.
 *
 * Water glints, pennant tips, and string-light bulbs move on a two-frame
 * loop from artPolish.js. Every coordinate is an integer. If the browser
 * asks for reduced motion, the loop stays on frame 0.
 *
 * A small "A" floats over your head only while your feet are on a gold
 * mat. The mat list is activationTiles(), the same squares the map paints.
 */

"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { RUNNER_FRAMES, RUNNER_H, RUNNER_W, ambientStringLights, feltPennantAnchors, makeRunnerSheet, npcLook, renderWorld, runnerLook } from "@/game/art";
import { contactShadowRects, feltPennantFly, hexColor, waterGlints } from "@/game/artPolish";
import { CONFETTI_MS, pieceCount, spawnPieces, stepPieces } from "@/game/confetti";
import {
  TILE,
  activationTiles,
  buildActiveWorld,
  footBlocked,
  lookupInteract,
  noteArrival,
  tileOf,
  mapFrameCount,
  worldPixelSize,
} from "@/game/town";
import { currentMapId } from "@/lib/travel";
import { forageArea } from "@/lib/forage";
import { MOODS, glowAnchors, lightingForSlot } from "@/lib/lighting";

function chooseScale(cssW, cssH) {
  // Target about 72 screen pixels per tile. v1 phones were 32px/tile
  // (16×2) and v1 desktops were 80px/tile (16×5). 72 is the whole-number
  // landing between those, so a cap and a window stay readable.
  //
  // A scale that would show fewer than 8 tiles across or 6 down is
  // rejected. On a 390-wide phone the canvas is about 390×700, which
  // keeps scale 1 (about 12 tiles across, the same framing as v1's 2×).
  // On a 1280×800 desktop the canvas is about 1280×660, which lands on
  // scale 2 (about 20×10 tiles) instead of cropping the town to one roof.
  let best = 1;
  let bestDist = Infinity;
  for (let candidate = 1; candidate <= 4; candidate += 1) {
    const tilePx = candidate * TILE;
    const tilesX = cssW / tilePx;
    const tilesY = cssH / tilePx;
    if (tilesX < 8 || tilesY < 6) continue;
    const dist = Math.abs(tilePx - 72);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

function blockedAt(world, x, y) {
  // Shared with the lap test. A second copy here is how the oval and
  // the runner used to disagree about a one-pixel gap.
  return footBlocked(world, x, y);
}

// Feet sit this far below the tile center. v1 used +6 on a 20px sprite
// and a 16px tile. Doubling it plants a 40px sprite on the new tile.
const FOOT_DROP = (6 * TILE) / 16;

function poseBase(facing) {
  if (facing === "up") return 4;
  if (facing === "left" || facing === "right") return 8;
  return 0;
}

function shimmerSpots(ground) {
  // One glint every fourth water tile. A full lake of two dots per tile
  // was more paint than a phone needs, and cobble ("n") is not water.
  const spots = [];
  for (let y = 0; y < ground.length; y += 1) {
    for (let x = 0; x < ground[y].length; x += 1) {
      if (ground[y][x] !== "w") continue;
      if ((x + y * 2) % 4 !== 0) continue;
      spots.push({ x: x * TILE, y: y * TILE, phase: (x + y) % 3 });
    }
  }
  return spots;
}

export const Overworld = forwardRef(function Overworld({ initialPosition }, ref) {
  const hostRef = useRef(null);
  const propsRef = useRef({});
  const held = useRef({ up: false, down: false, left: false, right: false });
  const pos = useRef({
    x: initialPosition.x,
    y: initialPosition.y,
    facing: initialPosition.facing || "down",
  });
  const worldRef = useRef(null);
  const jumped = useRef(false);

  useImperativeHandle(ref, () => ({
    setDirection(dir, down) {
      held.current[dir] = down;
    },
    clearHeld() {
      held.current = { up: false, down: false, left: false, right: false };
    },
    getPosition() {
      return { x: pos.current.x, y: pos.current.y, facing: pos.current.facing };
    },
    travelTo(spawn) {
      pos.current = { x: spawn.x, y: spawn.y, facing: spawn.facing || "down" };
      // Map travel is not a step. The ticker must not treat the landing
      // tile as "just walked onto the mat" or Home opens after every jump.
      jumped.current = true;
    },
    interact() {
      const world = worldRef.current;
      if (!world) return null;
      const tile = tileOf(pos.current.x, pos.current.y);
      return lookupInteract(world, tile.tx, tile.ty, pos.current.facing);
    },
    setLive(live) {
      propsRef.current = live;
    },
  }));

  useEffect(() => {
    const host = hostRef.current;
    let destroyed = false;
    let app = null;
    let grades = [];

    (async () => {
      const PIXI = await import("pixi.js");
      if (destroyed || !host) return;
      PIXI.TextureStyle.defaultOptions.scaleMode = "nearest";
      app = new PIXI.Application();
      const initOptions = {
        width: host.clientWidth || 320,
        height: host.clientHeight || 240,
        background: "#6db54a",
        antialias: false,
        resolution: 1,
        autoDensity: false,
        // roundPixels is a constructor option. The renderer exposes it as a
        // getter only, so assigning it after init throws and the map never mounts.
        roundPixels: true,
      };
      try {
        await app.init({ ...initOptions, preference: "webgl" });
      } catch {
        // Headless or software machines may not have WebGL. Canvas still
        // draws the same pixels; it just skips the GPU.
        await app.init({ ...initOptions, preference: "canvas" });
      }
      if (destroyed) {
        app.destroy(true);
        app = null;
        return;
      }
      app.canvas.style.imageRendering = "pixelated";
      app.canvas.style.width = "100%";
      app.canvas.style.height = "100%";
      host.appendChild(app.canvas);

      const worldLayer = new PIXI.Container();
      const actors = new PIXI.Container();
      const shadows = new PIXI.Graphics();
      const dust = new PIXI.Graphics();
      const shimmer = new PIXI.Graphics();
      const grade = new PIXI.Graphics();
      const glowLayer = new PIXI.Container();
      const glows = new PIXI.Graphics();
      // Screen-space, like Marathon City's overlay. Not a child of the
      // world, so the camera scale does not shrink the pieces, and
      // eventMode none means the squares never eat a tap.
      const confettiGfx = new PIXI.Graphics();
      confettiGfx.eventMode = "none";
      // 'add' is canvas "lighter". Drawn after the grade, the yellow
      // circles add light instead of painting a flat sticker on the night.
      glowLayer.blendMode = "add";
      glowLayer.addChild(glows);
      app.stage.addChild(worldLayer);
      app.stage.addChild(grade);
      app.stage.addChild(glowLayer);
      app.stage.addChild(confettiGfx);

      const mapSprite = new PIXI.Sprite({ roundPixels: true });
      worldLayer.addChild(mapSprite);
      worldLayer.addChild(shimmer);
      worldLayer.addChild(shadows);
      worldLayer.addChild(dust);
      worldLayer.addChild(actors);

      try {
        grades = MOODS.map((mood) => new PIXI.FillGradient({
          type: "linear",
          start: { x: 0, y: 0 },
          end: { x: 0, y: 1 },
          textureSpace: "local",
          colorStops: [
            { offset: 0, color: mood.sky },
            { offset: 0.45, color: mood.mid },
            { offset: 1, color: mood.ground },
          ],
        }));
      } catch {
        grades = [];
      }

      // Rebuilt in syncMap when the active town changes so window glows
      // follow each map's building footprints (buildingKit relative panes).
      let lights = glowAnchors();
      const sheetCache = new Map();
      function framesFor(palette, gender) {
        // carry and carryKind are in the key so a new gear deal, or
        // taking the vest off, builds a new sheet instead of reusing
        // the plain shirt.
        const look = typeof palette === "string"
          ? palette
          : `${palette?.cap}|${palette?.shirt}|${palette?.shorts}|${palette?.stripe}|${palette?.carry || ""}|${palette?.carryKind || ""}`;
        const styleKey = palette?.npcStyle ? `${palette.npcStyle.hat}|${palette.npcStyle.gear}` : "";
        const key = `${look}:${gender}:${styleKey}`;
        if (!sheetCache.has(key)) {
          const base = PIXI.Texture.from(makeRunnerSheet(palette, gender));
          base.source.scaleMode = "nearest";
          const frames = Array.from({ length: RUNNER_FRAMES }, (_, index) => new PIXI.Texture({
            source: base.source,
            frame: new PIXI.Rectangle(index * RUNNER_W, 0, RUNNER_W, RUNNER_H),
          }));
          sheetCache.set(key, frames);
        }
        return sheetCache.get(key);
      }

      const player = new PIXI.Sprite({ roundPixels: true });
      player.anchor.set(0.5, 1);
      actors.addChild(player);
      // World-space, so the camera carries it. eventMode none so it
      // never eats a tap on the map. One letter, only while you stand
      // on a mat, so a phone screen is not full of prompts.
      const prompt = new PIXI.Graphics();
      prompt.eventMode = "none";
      actors.addChild(prompt);
      let padKeys = new Set();
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      function drawPrompt(x, y) {
        prompt.clear();
        // 5×5 gold A with a dark lip. 2px blocks, so it stays a pixel
        // letter after the camera's integer scale.
        const cells = [
          [1, 0], [2, 0], [3, 0],
          [0, 1], [4, 1],
          [0, 2], [1, 2], [2, 2], [3, 2], [4, 2],
          [0, 3], [4, 3],
          [0, 4], [4, 4],
        ];
        const ox = Math.round(x) - 5;
        const oy = Math.round(y);
        for (const [cx, cy] of cells) {
          prompt.beginPath();
          prompt.rect(ox + cx * 2 - 1, oy + cy * 2 - 1, 4, 4).fill({ color: 0x3e1c10 });
        }
        for (const [cx, cy] of cells) {
          prompt.beginPath();
          prompt.rect(ox + cx * 2, oy + cy * 2, 2, 2).fill({ color: 0xfff1c2 });
        }
      }

      let arrival = null;
      let mapKey = "";
      let mapFrames = [];
      let waterFrame = 0;
      let waterMs = 0;
      let anim = 0;
      let dustMs = 0;
      let fxMs = 0;
      const puffs = [];
      const npcFeet = [];
      let sparkles = [];
      let pennants = [];
      let stringLights = [];
      const npcSprites = [];
      let confettiBits = [];
      let confettiUntil = 0;
      let confettiParty = 0;

      function placeActor(sprite, tx, ty, facing, palette, gender) {
        const frames = framesFor(palette, gender);
        sprite.texture = frames[poseBase(facing)];
        sprite.anchor.set(0.5, 1);
        sprite.roundPixels = true;
        sprite.x = (tx + 0.5) * TILE;
        sprite.y = (ty + 0.5) * TILE + FOOT_DROP;
        sprite.scale.x = facing === "left" ? -1 : 1;
      }

      function paintShadow(x, y) {
        // Integer rectangles, not ellipses. An ellipse anti-aliases into
        // a muddy oval; two pixel bands sit on the tile the way a GBC
        // contact shadow does. The rects come from artPolish so a test
        // can check they stay on whole pixels.
        for (const band of contactShadowRects(x, y)) {
          shadows.beginPath();
          shadows.rect(band.x, band.y, band.w, band.h).fill({
            color: hexColor(band.color),
            alpha: band.alpha,
          });
        }
      }

      function syncActors() {
        const game = propsRef.current.game;
        if (!game) return;
        worldRef.current = buildActiveWorld(game);
        padKeys = new Set(activationTiles(worldRef.current).map((tile) => `${tile.tx},${tile.ty}`));
        sparkles = shimmerSpots(worldRef.current.ground);
        for (const sprite of npcSprites) sprite.destroy();
        npcSprites.length = 0;
        npcFeet.length = 0;
        for (const npc of worldRef.current.npcs) {
          const sprite = new PIXI.Sprite({ roundPixels: true });
          // Skip sprites that are off the phone screen. Lakeport has more people.
          sprite.cullable = true;
          placeActor(sprite, npc.tx, npc.ty, npc.facing, npcLook(npc), npc.gender);
          actors.addChild(sprite);
          npcSprites.push(sprite);
          npcFeet.push({ x: sprite.x, y: sprite.y });
        }
        actors.addChild(player);
      }

      function syncMap(frame) {
        const game = propsRef.current.game;
        if (!game) return;
        const key = `${currentMapId(game)}|${(game.milestones || []).join(",")}|${propsRef.current.mountainOpen ? 1 : 0}`;
        if (key !== mapKey) {
          mapKey = key;
          for (const texture of mapFrames) texture.destroy(true);
          syncActors();
          const frames = mapFrameCount(worldRef.current);
          // One texture on a big town. The shimmer still moves the water.
          mapFrames = Array.from({ length: frames }, (_, water) => {
            const canvas = renderWorld(game, water);
            const texture = PIXI.Texture.from(canvas);
            texture.source.scaleMode = "nearest";
            return texture;
          });
          lights = glowAnchors(worldRef.current?.buildings);
          pennants = feltPennantAnchors(worldRef.current, game);
          stringLights = ambientStringLights(worldRef.current);
        }
        const frameIndex = mapFrames[frame] ? frame : 0;
        if (mapFrames[frameIndex]) mapSprite.texture = mapFrames[frameIndex];
      }

      app.ticker.add((ticker) => {
        const live = propsRef.current;
        const game = live.game;
        if (!game) return;
        syncMap(waterFrame);

        const frozen = Boolean(live.frozen);
        let mx = 0;
        let my = 0;
        if (!frozen) {
          if (held.current.left) mx -= 1;
          if (held.current.right) mx += 1;
          if (held.current.up) my -= 1;
          if (held.current.down) my += 1;
        }
        if (mx && my) {
          const inv = 1 / Math.SQRT2;
          mx *= inv;
          my *= inv;
        }
        // 72px/s was tuned when a tile was 16px (about 4.5 tiles a second).
        // Tiles are 32px now, so the same stroll is 144px/s. TILE/16 keeps
        // that ratio if the tile size changes again.
        const step = ((72 * (TILE / 16)) * ticker.deltaMS) / 1000;
        const collision = worldRef.current;
        const moving = Boolean(mx || my);
        if (collision && moving) {
          const nx = pos.current.x + mx * step;
          const ny = pos.current.y + my * step;
          if (!blockedAt(collision, nx, pos.current.y)) pos.current.x = nx;
          if (!blockedAt(collision, pos.current.x, ny)) pos.current.y = ny;
          pos.current.x = Math.round(pos.current.x);
          pos.current.y = Math.round(pos.current.y);
          if (Math.abs(mx) > Math.abs(my)) pos.current.facing = mx > 0 ? "right" : "left";
          else if (my) pos.current.facing = my > 0 ? "down" : "up";
          anim += ticker.deltaMS;
        } else {
          anim = 0;
        }

        // Open Home, Grocery, the Gym, and the Run Store only when a step
        // changes the tile onto their mat. The first tick (spawn or a
        // loaded save) and a map jump only remember the tile. Park and the
        // mountain are not entrances, so they stay on the A button.
        const here = tileOf(pos.current.x, pos.current.y);
        if (jumped.current) {
          arrival = here;
          jumped.current = false;
        } else {
          // Pass this map's places so a Ridgeview / Flatland mat still
          // auto-opens after layouts moved the door tiles.
          const stepOn = noteArrival(arrival, here, moving && !frozen, collision?.places);
          const changed = arrival && (arrival.tx !== here.tx || arrival.ty !== here.ty);
          arrival = stepOn.previous;
          if (stepOn.entered) {
            held.current = { up: false, down: false, left: false, right: false };
            live.onEnter?.(stepOn.entered);
          } else if (changed && moving && !frozen && collision.ground[here.ty]?.[here.tx] === "h" && forageArea(here.tx, here.ty, game)) {
            // A new tile of deep grass, not every pixel of the same tile.
            // The find itself is pure (forage.js). This only notices the step.
            live.onGrass?.(here);
          }
        }

        const gender = game.runner.gender === "female" ? "female" : "male";
        // Shoe sponsor id is the outfit. The gear sponsor, if you are
        // wearing their belt or vest, tints that item. Every walk frame
        // comes from this sheet, so the recolor is not just the standing pose.
        const frames = framesFor(runnerLook(game), gender);
        // Sheet layout is 12 frames: down 0-3, up 4-7, side 8-11.
        // Each group plays idle, strideA, idle, strideB. Holding idle
        // between the two strides is the walk; % 4 is that cycle.
        // Standing still forces frame 0, the idle pose.
        const phase = moving ? Math.floor(anim / 140) % 4 : 0;
        player.texture = frames[poseBase(pos.current.facing) + phase];
        player.scale.x = pos.current.facing === "left" ? -1 : 1;
        player.x = pos.current.x;
        player.y = pos.current.y + FOOT_DROP;

        fxMs += ticker.deltaMS;
        const feet = tileOf(pos.current.x, pos.current.y);
        const onPad = !frozen && padKeys.has(`${feet.tx},${feet.ty}`);
        if (onPad) {
          // One pixel of bob. Reduced-motion keeps the letter still.
          const bob = reduceMotion ? 0 : Math.round(Math.sin(fxMs / 280));
          // Beside the head, not above it. Name boards sit on the same
          // tile, and an A over the cap disappears behind the letters.
          actors.addChild(prompt);
          const side = pos.current.facing === "left" ? -22 : 18;
          drawPrompt(player.x + side, player.y - 30 + bob);
        } else {
          prompt.clear();
        }
        shadows.clear();
        for (const foot of npcFeet) paintShadow(foot.x, foot.y);
        paintShadow(player.x, player.y);

        if (moving) {
          dustMs += ticker.deltaMS;
          if (dustMs > 120) {
            dustMs = 0;
            const facing = pos.current.facing;
            const behind = facing === "down" ? -4 : facing === "up" ? 4 : 0;
            const side = facing === "left" ? 6 : facing === "right" ? -6 : (puffs.length % 2 === 0 ? -4 : 4);
            puffs.push({
              x: player.x + side,
              y: player.y + behind,
              age: 0,
            });
          }
        }
        dust.clear();
        for (let i = puffs.length - 1; i >= 0; i -= 1) {
          const puff = puffs[i];
          puff.age += ticker.deltaMS;
          if (puff.age > 380) {
            puffs.splice(i, 1);
            continue;
          }
          const life = 1 - puff.age / 380;
          const rise = Math.round(puff.age / 80);
          const px = Math.round(puff.x);
          const py = Math.round(puff.y - rise);
          dust.beginPath();
          dust.rect(px, py, 2, 2).fill({ color: 0xd8c4a0, alpha: 0.45 * life });
          dust.beginPath();
          dust.rect(px + 3, py - 1, 2, 2).fill({ color: 0xefe0c4, alpha: 0.28 * life });
        }

        shimmer.clear();
        // Frame 0 is the still picture. Reduced motion never leaves it.
        // Everyone else flips every 680ms, on whole pixels.
        const breeze = reduceMotion ? 0 : waterFrame;
        if (!reduceMotion) {
          for (const spot of sparkles) {
            const glint = waterGlints(breeze)[spot.phase] || waterGlints(breeze)[0];
            shimmer.beginPath();
            shimmer.rect(spot.x + glint.x, spot.y + glint.y, glint.w, glint.h).fill({
              color: hexColor(glint.color),
              alpha: 0.85,
            });
          }
        }
        for (const pen of pennants) {
          for (const rect of feltPennantFly(pen.x, pen.y, { ...pen, frame: breeze, reduced: reduceMotion })) {
            shimmer.beginPath();
            shimmer.rect(rect.x, rect.y, rect.w, rect.h).fill({ color: hexColor(rect.color) });
          }
        }

        const cssW = host.clientWidth || 320;
        const cssH = host.clientHeight || 240;
        if (app.renderer.width !== cssW || app.renderer.height !== cssH) {
          app.renderer.resize(cssW, cssH);
        }
        // Integer scale keeps every texel a solid block. The camera is then
        // rounded so the map does not shimmer between pixels while you walk.
        const scale = chooseScale(cssW, cssH);
        const viewW = cssW / scale;
        const viewH = cssH / scale;
        const size = worldPixelSize(worldRef.current);
        const maxX = Math.max(0, size.width - viewW);
        const maxY = Math.max(0, size.height - viewH);
        const camX = Math.round(Math.min(maxX, Math.max(0, pos.current.x - viewW / 2)));
        const camY = Math.round(Math.min(maxY, Math.max(0, pos.current.y - viewH / 2)));
        worldLayer.scale.set(scale);
        worldLayer.position.set(-camX * scale, -camY * scale);
        glowLayer.scale.set(scale);
        glowLayer.position.set(-camX * scale, -camY * scale);

        const moodIndex = Math.max(0, Math.min(MOODS.length - 1, game.calendar.slot | 0));
        const mood = lightingForSlot(game.calendar.slot);
        grade.clear();
        if (grades[moodIndex]) {
          grade.rect(0, 0, cssW, cssH).fill(grades[moodIndex]);
        }

        glows.clear();
        glowLayer.visible = mood.glow;
        if (mood.glow) {
          const pulse = reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(fxMs / 340);
          const strength = mood.strength * pulse;
          const paintGlow = (x, y, radius) => {
            glows.beginPath();
            glows.circle(x, y, radius).fill({ color: 0xffb45a, alpha: 0.16 * strength });
            glows.beginPath();
            glows.circle(x, y, radius * 0.55).fill({ color: 0xffd48a, alpha: 0.28 * strength });
            glows.beginPath();
            glows.circle(x, y, Math.max(2, radius * 0.22)).fill({ color: 0xfff3c4, alpha: 0.5 * strength });
          };
          for (const pane of lights.windows) {
            paintGlow(pane.x, pane.y, pane.r);
            // A 2px warm core on the same window center the glow uses.
            if (!reduceMotion) {
              const hot = breeze === 1;
              glows.beginPath();
              glows.rect(Math.round(pane.x) - 1, Math.round(pane.y) - 1, 2, 2).fill({
                color: hot ? 0xfff6d0 : 0xffb45a,
                alpha: hot ? 0.7 : 0.4,
              });
            }
          }
          if (!reduceMotion) {
            const hot = breeze === 1;
            for (const bulb of stringLights) {
              glows.beginPath();
              glows.rect(bulb.x, bulb.y, 2, 2).fill({
                color: hot ? 0xfff6d0 : 0xffb45a,
                alpha: hot ? 0.9 : 0.45,
              });
            }
          }
          for (const lantern of lights.lanterns) paintGlow(lantern.x, lantern.y, lantern.r);
          for (const lamp of lights.lamps) {
            paintGlow(lamp.x, lamp.y, lamp.r);
            glows.beginPath();
            glows.ellipse(lamp.x, lamp.y + 26, lamp.r * 0.85, lamp.r * 0.32).fill({ color: 0xffb45a, alpha: 0.1 * strength });
          }
        }

        if (!reduceMotion) {
          waterMs += ticker.deltaMS;
          if (waterMs > 680) {
            waterMs = 0;
            waterFrame = waterFrame ? 0 : 1;
          }
        }

        // A new win id starts a 30 second shower. The ticker keeps
        // walking input alone. When the clock runs out the array is
        // dropped so the graphics object is empty.
        const party = live.partyId || 0;
        if (party && party !== confettiParty) {
          confettiParty = party;
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const count = pieceCount(reduced);
          confettiUntil = performance.now() + CONFETTI_MS;
          confettiBits = spawnPieces(count, host.clientWidth || 320, host.clientHeight || 240);
        }
        confettiGfx.clear();
        if (confettiBits.length && performance.now() < confettiUntil) {
          const viewW = host.clientWidth || 320;
          const viewH = host.clientHeight || 240;
          stepPieces(confettiBits, viewW, viewH);
          const spec = Math.max(3, scale * 2);
          for (const bit of confettiBits) {
            confettiGfx.rect(Math.round(bit.x), Math.round(bit.y), spec, spec).fill({ color: bit.c });
          }
          host.dataset.confetti = "1";
        } else {
          confettiBits = [];
          host.dataset.confetti = "0";
        }
      });
    })();

    return () => {
      destroyed = true;
      for (const gradient of grades) {
        try {
          gradient.destroy();
        } catch {
          // The gradient may not have built a texture yet.
        }
      }
      if (app) {
        try {
          app.destroy(true);
        } catch {
          // Init can still be in flight when the screen unmounts.
        }
        app = null;
      }
    };
  }, []);

  return <div className="play-canvas-host" ref={hostRef} data-testid="overworld" />;
});
