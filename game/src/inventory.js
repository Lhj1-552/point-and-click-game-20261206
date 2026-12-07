// The inventory strip: the objects Mara carries, in the order she got them,
// and which one is selected for use on a hotspot. Click an item to select it;
// click it again (or press Escape) to put it away.

import { ITEM_INFO } from './config.js';

export function createInventory(startingItems) {
  return {
    items: [...startingItems],
    selected: null,
  };
}

export function hasItem(inventory, itemId) {
  return inventory.items.includes(itemId);
}

export function addItem(inventory, itemId) {
  if (!hasItem(inventory, itemId)) inventory.items.push(itemId);
}

export function removeItem(inventory, itemId) {
  inventory.items = inventory.items.filter((id) => id !== itemId);
  if (inventory.selected === itemId) inventory.selected = null;
}

export function selectItem(inventory, itemId) {
  inventory.selected = inventory.selected === itemId ? null : itemId;
}

export function clearSelection(inventory) {
  inventory.selected = null;
}

/** The name and blurb of an item, for tooltips and the examine line. */
export function describeItem(itemId) {
  const info = ITEM_INFO[itemId];
  return info ? `${info.name} — ${info.blurb}` : itemId;
}
