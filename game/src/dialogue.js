// The dialogue box: a queue of lines, typed out one character at a time.
// Clicking while a line is still typing finishes it at once; clicking again
// moves to the next line. Pure state plus a clock the caller passes in.

export const TYPE_INTERVAL = 0.018;

export function createDialogue() {
  return {
    queue: [],
    current: '',
    shown: 0,
    active: false,
    done: false,
  };
}

/** Replace the queue with `lines` and start typing the first one. */
export function say(dialogue, lines) {
  dialogue.queue = [...lines];
  dialogue.current = dialogue.queue.shift() ?? '';
  dialogue.shown = 0;
  dialogue.active = dialogue.current.length > 0;
  dialogue.done = false;
}

/** Advance the typewriter by `dt` seconds. */
export function updateDialogue(dialogue, dt) {
  if (!dialogue.active || dialogue.done) return;
  dialogue.shown = Math.min(dialogue.current.length, dialogue.shown + dt / TYPE_INTERVAL);
  if (dialogue.shown >= dialogue.current.length) dialogue.done = true;
}

/**
 * What a click on the dialogue box does: finish the line, or move to the
 * next one, or close the box when the queue is empty. Returns true when the
 * click was consumed by the dialogue box.
 */
export function clickDialogue(dialogue) {
  if (!dialogue.active) return false;
  if (!dialogue.done) {
    dialogue.shown = dialogue.current.length;
    dialogue.done = true;
    return true;
  }
  if (dialogue.queue.length > 0) {
    dialogue.current = dialogue.queue.shift();
    dialogue.shown = 0;
    dialogue.done = false;
    return true;
  }
  dialogue.active = false;
  dialogue.current = '';
  dialogue.shown = 0;
  return true;
}

/** The text currently visible, typed out so far. */
export function visibleText(dialogue) {
  return dialogue.current.slice(0, Math.floor(dialogue.shown));
}

/** True while there is more dialogue waiting after the current line. */
export function hasMoreDialogue(dialogue) {
  return dialogue.active && (dialogue.queue.length > 0 || !dialogue.done);
}
