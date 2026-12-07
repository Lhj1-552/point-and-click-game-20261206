// Mouse and keyboard input: the canvas is scaled to the window, so every
// pointer position is mapped back to the scene's 1280x720 logical coordinates
// before the world sees it. Hovering a hotspot changes the cursor to a hand
// and shows its label; a selected inventory item follows the mouse.

import { FIELD, HOTSPOTS } from './config.js';
import { clickWorld, setHover } from './world.js';
import { clearSelection } from './inventory.js';
import { toggleMute, unlockAudio } from './audio.js';

export function createInput(canvas, world, callbacks) {
  const rect = () => canvas.getBoundingClientRect();
  const toLogical = (event) => {
    const r = rect();
    return {
      x: ((event.clientX - r.left) / r.width) * FIELD.width,
      y: ((event.clientY - r.top) / r.height) * FIELD.height,
    };
  };

  function updateCursor(x, y) {
    const hotspot = y < 660 ? HOTSPOTS.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) : null;
    if (world.inventory.selected) canvas.style.cursor = 'crosshair';
    else if (hotspot) canvas.style.cursor = 'pointer';
    else canvas.style.cursor = 'default';
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toLogical(event);
    setHover(world, x, y);
    updateCursor(x, y);
  });

  canvas.addEventListener('click', (event) => {
    unlockAudio();
    const { x, y } = toLogical(event);
    clickWorld(world, x, y);
    updateCursor(x, y);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      clearSelection(world.inventory);
    } else if (event.key === 'm' || event.key === 'M') {
      const muted = toggleMute();
      callbacks.onMute?.(muted);
    } else if (event.key === 'r' || event.key === 'R') {
      callbacks.onRestart?.();
    }
  });

  return { updateCursor };
}
