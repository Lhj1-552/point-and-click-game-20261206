// The puzzle chain, as pure rules over the world state: what each hotspot does,
// what each item does on each hotspot, and what Bram says at each stage.
// Bram remembers what Mara did: his lines change after the key, the oil and
// the lamp, so the story is solved from the story, not by trying everything.
//
// Every function returns { lines, sound } — the lines to say and the sound to
// play — and mutates only the flags and inventory it is given.

import { ITEM_KEY, ITEM_LANTERN, ITEM_LETTER, ITEM_OIL, LINES } from './config.js';
import { addItem, hasItem, removeItem } from './inventory.js';

/** The puzzle stage: 0 meet Bram, 1 find the key, 2 open the chest, 3 light the lamp, 4 tell Bram, 5 won. */
export function puzzleStage(world) {
  const f = world.flags;
  if (f.won) return 5;
  if (f.lampLit) return 4;
  if (f.chestOpen) return 3;
  if (hasItem(world.inventory, ITEM_KEY)) return 2;
  if (f.metBram) return 1;
  return 0;
}

/**
 * Talk to Bram. He remembers the stage: first he asks for help, then he
 * points at the chest, then at the lamp, and once the lamp burns he ends the game.
 */
export function talkToBram(world) {
  const f = world.flags;
  f.metBram = true;
  world.steps += 1;
  if (f.won) return { lines: LINES.alreadyLit, sound: 'click' };
  if (f.lampLit) {
    f.won = true;
    return { lines: LINES.win, sound: 'win', won: true };
  }
  if (f.chestOpen) return { lines: LINES.afterOil, sound: 'click' };
  if (hasItem(world.inventory, ITEM_KEY)) return { lines: LINES.afterKey, sound: 'click' };
  return { lines: LINES.intro, sound: 'click' };
}

/** Click a hotspot with empty hands: look at it, take from it, or open it. */
export function examineHotspot(world, hotspotId) {
  const f = world.flags;
  world.steps += 1;
  switch (hotspotId) {
    case 'bram':
      return talkToBram(world);
    case 'doormat':
      if (hasItem(world.inventory, ITEM_KEY) || f.chestOpen) return { lines: LINES.keyAlready, sound: 'click' };
      addItem(world.inventory, ITEM_KEY);
      return { lines: LINES.keyFound, sound: 'pickup' };
    case 'chest':
      if (f.chestOpen) return { lines: LINES.chestEmpty, sound: 'click' };
      return { lines: LINES.chestLocked, sound: 'wrong' };
    case 'lamp':
      if (f.lampLit) return { lines: LINES.lampLit, sound: 'click' };
      return { lines: LINES.lampDark, sound: 'click' };
    case 'door':
      return { lines: f.lampLit ? LINES.doorAfter : LINES.doorLocked, sound: 'click' };
    case 'window':
      return { lines: LINES.windowLook, sound: 'click' };
    case 'gull':
      return { lines: LINES.gull, sound: 'gull' };
    case 'signpost':
      return { lines: LINES.signpost, sound: 'click' };
    default:
      return { lines: LINES.wrongUse, sound: 'wrong' };
  }
}

/** Use an inventory item on a hotspot: the real puzzle moves happen here. */
export function useItemOnHotspot(world, itemId, hotspotId) {
  const f = world.flags;
  world.steps += 1;
  if (itemId === ITEM_KEY && hotspotId === 'chest') {
    if (f.chestOpen) return { lines: LINES.chestEmpty, sound: 'click' };
    f.chestOpen = true;
    removeItem(world.inventory, ITEM_KEY);
    addItem(world.inventory, ITEM_OIL);
    return { lines: LINES.chestOpened, sound: 'unlock' };
  }
  if (itemId === ITEM_OIL && hotspotId === 'lamp') {
    if (f.lampLit) return { lines: LINES.alreadyLit, sound: 'click' };
    f.lampLit = true;
    removeItem(world.inventory, ITEM_OIL);
    return { lines: LINES.lampFilled, sound: 'lamp' };
  }
  if (itemId === ITEM_KEY && hotspotId === 'lamp') return { lines: LINES.keyOnLamp, sound: 'wrong' };
  if (itemId === ITEM_OIL && hotspotId === 'chest') return { lines: LINES.oilOnChest, sound: 'wrong' };
  if (itemId === ITEM_OIL && hotspotId === 'bram') return { lines: LINES.oilOnBram, sound: 'wrong' };
  if (itemId === ITEM_KEY && hotspotId === 'bram') return { lines: LINES.keyOnBram, sound: 'click' };
  if (itemId === ITEM_LETTER && hotspotId === 'bram') return { lines: LINES.letterOnBram, sound: 'click' };
  if (itemId === ITEM_LANTERN && hotspotId === 'bram') return { lines: LINES.lanternOnBram, sound: 'click' };
  if (itemId === ITEM_LETTER && hotspotId === 'lamp') return { lines: LINES.letterRead, sound: 'click' };
  if (itemId === ITEM_LANTERN && hotspotId === 'lamp') return { lines: LINES.lanternUse, sound: 'click' };
  if (hotspotId === 'gull') return { lines: LINES.useOnGull, sound: 'gull' };
  if (hotspotId === 'signpost') return { lines: LINES.useOnSignpost, sound: 'wrong' };
  return { lines: LINES.wrongUse, sound: 'wrong' };
}

/** Use an item on itself in the inventory: read the letter, raise the lantern. */
export function useItemOnItself(world, itemId) {
  world.steps += 1;
  if (itemId === ITEM_LETTER) return { lines: LINES.letterRead, sound: 'click' };
  if (itemId === ITEM_LANTERN) return { lines: LINES.lanternUse, sound: 'click' };
  return { lines: LINES.wrongUse, sound: 'wrong' };
}
