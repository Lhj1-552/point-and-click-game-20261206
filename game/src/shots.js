// The screenshot scenes behind ?shot=start|play|late|end. Each one plays the
// real rules forward from a fresh world — talking, walking, taking the key,
// opening the chest, filling the lamp — so the frame is what a short game
// really looks like, and the same seed always gives the same frame. Every
// staged shot shows the painted scene, the character, the hotspots, a
// dialogue line and the inventory strip with at least two objects in it.

import { STEP } from './config.js';
import { say } from './dialogue.js';
import { LINES } from './config.js';
import { examineHotspot, talkToBram, useItemOnHotspot } from './puzzles.js';
import { clickWorld, resetWorld, updateWorld } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Step the world forward `seconds` of game time. */
function runFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) updateWorld(world, STEP);
}

/** Walk Mara to `x` and let her arrive, so the frame catches her mid-scene. */
function walkTo(world, x) {
  world.player.targetX = x;
  world.player.walking = true;
  let guard = 0;
  while (world.player.walking && guard < 600) {
    updateWorld(world, STEP);
    guard += 1;
  }
}

/** Run one puzzle action the way a player would, then let the dialogue type out. */
function doAction(world, result) {
  if (result.lines) say(world.dialogue, result.lines);
  runFor(world, 1.2);
  finishLine(world);
}

/** Complete the current dialogue line at once, so a staged frame shows the whole line. */
function finishLine(world) {
  if (world.dialogue.active) {
    world.dialogue.shown = world.dialogue.current.length;
    world.dialogue.done = true;
  }
}

function stageStart(world) {
  resetWorld(world);
  runFor(world, 3);
  // Bram is already talking: the cover shows the scene, the dialogue, the
  // inventory and the hotspots all at once.
  doAction(world, talkToBram(world));
  return { screen: SCREEN_TITLE };
}

function stagePlay(world) {
  resetWorld(world);
  runFor(world, 2);
  doAction(world, talkToBram(world));
  walkTo(world, 320);
  doAction(world, examineHotspot(world, 'doormat'));
  walkTo(world, 470);
  // Mid-puzzle: the key is in the inventory, Bram's hint is on screen, and
  // Mara stands at the sea-chest.
  return { screen: SCREEN_PLAY };
}

function stageLate(world) {
  resetWorld(world);
  runFor(world, 2);
  talkToBram(world);
  examineHotspot(world, 'doormat');
  doAction(world, useItemOnHotspot(world, 'brass-key', 'chest'));
  walkTo(world, 1010);
  // The oil can is in the inventory, Bram's instruction is on screen, and
  // Mara waits beneath the dark lamp.
  say(world.dialogue, LINES.afterOil);
  runFor(world, 1.2);
  finishLine(world);
  return { screen: SCREEN_PLAY };
}

function stageEnd(world) {
  resetWorld(world);
  runFor(world, 2);
  talkToBram(world);
  examineHotspot(world, 'doormat');
  useItemOnHotspot(world, 'brass-key', 'chest');
  doAction(world, useItemOnHotspot(world, 'oil-can', 'lamp'));
  runFor(world, 1.5);
  // The lamp burns, the beam sweeps, and Bram's thanks closes the story.
  doAction(world, talkToBram(world));
  return { screen: SCREEN_PLAY };
}

/**
 * Set `world` to the named scene (start, play, late or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'late') return stageLate(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}

export { clickWorld };
