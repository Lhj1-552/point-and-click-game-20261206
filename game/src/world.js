// The world: everything the game is, with no DOM in it, so the puzzle logic
// can be tested in plain Node. It owns the player, the flags, the seeded
// scenery, the walk-to-then-act queue, and the hover state the renderer reads.

import {
  DIALOGUE,
  FIELD,
  HOTSPOTS,
  INVENTORY_BAR,
  ITEM_LANTERN,
  ITEM_LETTER,
  NPC,
  PLAYER,
  STARTING_ITEMS,
} from './config.js';
import { createDialogue, clickDialogue, say, updateDialogue } from './dialogue.js';
import { addItem, clearSelection, createInventory, hasItem, selectItem } from './inventory.js';
import { examineHotspot, puzzleStage, useItemOnHotspot, useItemOnItself } from './puzzles.js';
import { randomRange } from './random.js';

/** Inventory slots: 8 squares, centred in the strip. */
export const SLOT = { size: 48, gap: 8, count: 8 };
export function slotRect(index) {
  const total = SLOT.count * SLOT.size + (SLOT.count - 1) * SLOT.gap;
  const x0 = (FIELD.width - total) / 2;
  return {
    x: x0 + index * (SLOT.size + SLOT.gap),
    y: INVENTORY_BAR.y + 6,
    w: SLOT.size,
    h: SLOT.size,
  };
}

/** The hotspot whose rectangle holds (x, y), or null. */
export function hotspotAt(x, y) {
  for (const hotspot of HOTSPOTS) {
    if (x >= hotspot.x && x <= hotspot.x + hotspot.w && y >= hotspot.y && y <= hotspot.y + hotspot.h) return hotspot;
  }
  return null;
}

/** The inventory slot index under (x, y), or -1. */
export function inventorySlotAt(x, y) {
  for (let i = 0; i < SLOT.count; i += 1) {
    const r = slotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/** True when (x, y) is on the dialogue panel. */
export function onDialoguePanel(x, y) {
  return x >= DIALOGUE.x && x <= DIALOGUE.x + DIALOGUE.width && y >= DIALOGUE.y && y <= DIALOGUE.y + DIALOGUE.height;
}

export function createWorld(random) {
  const world = {
    random,
    time: 0,
    steps: 0,
    player: { x: PLAYER.startX, targetX: PLAYER.startX, walking: false, facing: 1, bob: 0 },
    flags: { metBram: false, chestOpen: false, lampLit: false, won: false },
    inventory: createInventory(STARTING_ITEMS),
    dialogue: createDialogue(),
    pending: null,
    hover: { hotspot: null, slot: -1, x: 0, y: 0 },
    events: [],
    stars: [],
    gulls: [],
    beamAngle: -0.5,
  };
  seedScenery(world);
  return world;
}

/** Stars, gull perches and wave phases: fixed by the seed, so shots repeat. */
function seedScenery(world) {
  const { random } = world;
  world.stars = [];
  for (let i = 0; i < 90; i += 1) {
    world.stars.push({
      x: randomRange(random, 0, FIELD.width),
      y: randomRange(random, 0, 260),
      r: randomRange(random, 0.6, 1.8),
      twinkle: randomRange(random, 0, Math.PI * 2),
    });
  }
  world.gulls = [];
  for (let i = 0; i < 3; i += 1) {
    world.gulls.push({
      x: randomRange(random, 620, 780),
      y: randomRange(random, 180, 300),
      phase: randomRange(random, 0, Math.PI * 2),
      speed: randomRange(random, 0.3, 0.7),
    });
  }
}

export function resetWorld(world) {
  world.time = 0;
  world.steps = 0;
  world.player = { x: PLAYER.startX, targetX: PLAYER.startX, walking: false, facing: 1, bob: 0 };
  world.flags = { metBram: false, chestOpen: false, lampLit: false, won: false };
  world.inventory = createInventory(STARTING_ITEMS);
  world.dialogue = createDialogue();
  world.pending = null;
  world.events = [];
  world.beamAngle = -0.5;
}

/** Take and clear the events the update produced (sounds, win). */
export function takeEvents(world) {
  const events = world.events;
  world.events = [];
  return events;
}

/** Say lines through the dialogue box and queue the sound. */
function act(world, result) {
  if (result.lines) say(world.dialogue, result.lines);
  if (result.sound) world.events.push({ sound: result.sound });
  if (result.won) world.events.push({ won: true });
}

/** Walk toward `x`, then run `pending` when Mara arrives. */
function updatePlayer(world, dt) {
  const p = world.player;
  if (!p.walking) return;
  const dx = p.targetX - p.x;
  const step = PLAYER.walkSpeed * dt;
  if (Math.abs(dx) <= step) {
    p.x = p.targetX;
    p.walking = false;
    if (world.pending) {
      const pending = world.pending;
      world.pending = null;
      if (pending.kind === 'examine') act(world, examineHotspot(world, pending.hotspotId));
      else if (pending.kind === 'use') act(world, useItemOnHotspot(world, pending.itemId, pending.hotspotId));
    }
    return;
  }
  p.x += Math.sign(dx) * step;
  p.facing = dx > 0 ? 1 : -1;
  const before = Math.floor(p.bob / Math.PI);
  p.bob += dt * 10;
  // A soft footfall each half-bob, so walking answers at once.
  if (Math.floor(p.bob / Math.PI) !== before) world.events.push({ sound: 'step' });
}

/** Advance the world by `dt` seconds: walking, the beam, the typewriter. */
export function updateWorld(world, dt) {
  world.time += dt;
  updatePlayer(world, dt);
  updateDialogue(world.dialogue, dt);
  if (world.flags.lampLit) {
    world.beamAngle += dt * 0.25;
    if (world.beamAngle > 0.5) world.beamAngle = -0.5;
  }
}

/** Start walking to `x`; when Mara arrives, run the queued action. */
function walkToAnd(world, x, pending) {
  const p = world.player;
  p.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
  p.walking = Math.abs(p.targetX - p.x) > 4;
  world.pending = pending;
  if (!p.walking && pending) {
    world.pending = null;
    if (pending.kind === 'examine') act(world, examineHotspot(world, pending.hotspotId));
    else if (pending.kind === 'use') act(world, useItemOnHotspot(world, pending.itemId, pending.hotspotId));
  }
}

/**
 * A click at logical scene coordinates. Dialogue eats the click first; then
 * the inventory strip; then a hotspot (walk there, then act); then the ground
 * (walk there). Returns true when the click did something.
 */
export function clickWorld(world, x, y) {
  // The ending is up: read the win lines first, then any click after the
  // dialogue closes starts a new night.
  if (world.dialogue.active) {
    clickDialogue(world.dialogue);
    return true;
  }
  if (world.flags.won) {
    resetWorld(world);
    return true;
  }
  if (y >= INVENTORY_BAR.y) {
    const slot = inventorySlotAt(x, y);
    if (slot >= 0 && slot < world.inventory.items.length) {
      const itemId = world.inventory.items[slot];
      if (world.inventory.selected === itemId) {
        act(world, useItemOnItself(world, itemId));
        clearSelection(world.inventory);
      } else {
        selectItem(world.inventory, itemId);
        world.events.push({ sound: 'click' });
      }
      return true;
    }
    return false;
  }
  const hotspot = hotspotAt(x, y);
  if (hotspot) {
    const selected = world.inventory.selected;
    if (selected) {
      clearSelection(world.inventory);
      walkToAnd(world, hotspot.standX, { kind: 'use', itemId: selected, hotspotId: hotspot.id });
    } else {
      walkToAnd(world, hotspot.standX, { kind: 'examine', hotspotId: hotspot.id });
    }
    world.events.push({ sound: 'click' });
    return true;
  }
  // Open ground: walk there.
  clearSelection(world.inventory);
  walkToAnd(world, x, null);
  return true;
}

/** Where the mouse is, for hover glow, labels and the cursor. */
export function setHover(world, x, y) {
  world.hover.x = x;
  world.hover.y = y;
  world.hover.hotspot = y < INVENTORY_BAR.y ? hotspotAt(x, y) : null;
  world.hover.slot = y >= INVENTORY_BAR.y ? inventorySlotAt(x, y) : -1;
}

/** The current objective line for the top of the screen. */
export function currentObjective(world) {
  const stage = puzzleStage(world);
  return stage;
}

/** True when the player is close enough to reach a hotspot without walking. */
export function playerNear(world, hotspot) {
  return Math.abs(world.player.x - hotspot.standX) <= PLAYER.interactReach;
}

export { NPC, ITEM_LANTERN, ITEM_LETTER, hasItem, addItem };
