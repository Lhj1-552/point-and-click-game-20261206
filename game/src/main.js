// Boot and the one loop: the world advances in fixed 1/60 s steps (several in
// a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between two screens: title and play; the win banner draws
// over play once the lamp is lit and Bram has been told.
//
// ?seed=N fixes the stars, gulls and waves. ?shot=start|play|late|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, takeEvents, updateWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { playSound, unlockAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The first click anywhere leaves the title and starts the night. It is
  // registered before the input handler, and stops the click reaching the
  // world, so the first click never also walks Mara.
  canvas.addEventListener('click', (event) => {
    if (screen === SCREEN_TITLE) {
      event.stopImmediatePropagation();
      unlockAudio();
      startGame();
    }
  });

  const input = createInput(canvas, world, {
    onRestart: () => {
      resetWorld(world);
      announce('A new night begins. The lamp is out.');
    },
    onMute: (muted) => announce(muted ? 'Sound off.' : 'Sound on.'),
  });
  void input;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each win.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Talk to Bram, the lighthouse keeper.');
  }

  function drainEvents() {
    for (const event of takeEvents(world)) {
      if (event.sound) playSound(event.sound);
      if (event.won) {
        if (best === 0 || world.steps < best) {
          best = world.steps;
          saveBest(best);
        }
        announce(`The light is back. Finished in ${world.steps} steps. Best ${best}.`);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      updateWorld(world, STEP);
      accumulator -= STEP;
    }
    drainEvents();
    renderer.draw(world, screen);
  }

  // Leaving the tab pauses the typewriter's clock rather than letting it run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = performance.now();
  });

  announce("The Keeper's Light. Click to begin.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
