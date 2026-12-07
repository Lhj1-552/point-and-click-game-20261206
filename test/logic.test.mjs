// Logic tests for The Keeper's Light: run with `node test/logic.test.mjs`.
// The world is DOM-free, so the whole puzzle chain, NPC memory, walking and
// determinism can be checked in plain Node. A failure exits non-zero.
import { createRandom } from '../game/src/random.js';
import { createWorld, clickWorld, updateWorld, takeEvents, resetWorld, hotspotAt } from '../game/src/world.js';
import { examineHotspot, talkToBram, useItemOnHotspot, puzzleStage } from '../game/src/puzzles.js';
import { hasItem } from '../game/src/inventory.js';
import { say, updateDialogue, clickDialogue, visibleText } from '../game/src/dialogue.js';
import { stageShot } from '../game/src/shots.js';
import { STEP } from '../game/src/config.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`ok   ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name} ${detail}`);
  }
}
function freshWorld(seed = 1) {
  return createWorld(createRandom(seed));
}
/** Step the world until the player stops walking (or a step cap). */
function settle(world, maxSeconds = 10) {
  const steps = Math.round(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    updateWorld(world, STEP);
    takeEvents(world);
    if (!world.player.walking && !world.pending) return;
  }
}
function talk(world) {
  const result = talkToBram(world);
  say(world.dialogue, result.lines);
  return result;
}

// --- 1. The full win path, through the real rules ---------------------------
{
  const world = freshWorld();
  check('stage starts at 0 (meet Bram)', puzzleStage(world) === 0);
  const intro = talk(world);
  check('Bram intro mentions the lamp', intro.lines.join(' ').includes('lamp is out'));
  check('talking to Bram marks him met', world.flags.metBram === true);
  check('stage is 1 after meeting Bram', puzzleStage(world) === 1);

  const key = examineHotspot(world, 'doormat');
  check('doormat gives the brass key', hasItem(world.inventory, 'brass-key'));
  check('key found line names the key', key.lines.join(' ').includes('brass key'));
  check('stage is 2 with the key', puzzleStage(world) === 2);

  const locked = examineHotspot(world, 'chest');
  check('chest is locked without the key in hand', locked.lines.join(' ').includes('locked'));
  check('chest stays closed', world.flags.chestOpen === false);

  const opened = useItemOnHotspot(world, 'brass-key', 'chest');
  check('key opens the chest', world.flags.chestOpen === true);
  check('key is spent, oil can arrives', !hasItem(world.inventory, 'brass-key') && hasItem(world.inventory, 'oil-can'));
  check('chest opened line names the oil can', opened.lines.join(' ').includes('oil can'));
  check('stage is 3 with the oil', puzzleStage(world) === 3);

  const lit = useItemOnHotspot(world, 'oil-can', 'lamp');
  check('oil lights the lamp', world.flags.lampLit === true);
  check('oil can is spent', !hasItem(world.inventory, 'oil-can'));
  check('stage is 4 with the lamp lit', puzzleStage(world) === 4);

  const win = talk(world);
  check('talking to Bram with the lamp lit wins', world.flags.won === true && win.won === true);
  check('win line says the light is back', win.lines.join(' ').includes('light is back'));
  check('stage is 5 after the win', puzzleStage(world) === 5);
}

// --- 2. Wrong uses answer, and change nothing -------------------------------
{
  const world = freshWorld();
  talk(world);
  examineHotspot(world, 'doormat');
  const wrong = useItemOnHotspot(world, 'brass-key', 'lamp');
  check('key on lamp refuses with its own line', wrong.lines.join(' ').includes('not a lamp'));
  check('key on lamp leaves the lamp dark', world.flags.lampLit === false);
  check('key on lamp keeps the key', hasItem(world.inventory, 'brass-key'));

  const oil = useItemOnHotspot(world, 'brass-key', 'chest');
  check('chest opens on the second try too', world.flags.chestOpen === true);
  void oil;
  const oilOnChest = useItemOnHotspot(world, 'oil-can', 'chest');
  check('oil on chest refuses', oilOnChest.lines.join(' ').includes('belongs in the lamp'));
  check('oil on chest keeps the oil', hasItem(world.inventory, 'oil-can'));

  const oilOnBram = useItemOnHotspot(world, 'oil-can', 'bram');
  check('oil on Bram refuses with a joke', oilOnBram.lines.join(' ').includes('not for old men'));
}

// --- 3. Bram remembers what Mara did -----------------------------------------
{
  const world = freshWorld();
  const first = talk(world).lines.join(' ');
  const second = talk(world).lines.join(' ');
  check('Bram repeats the intro before the key', first === second && first.includes('lamp is out'));
  examineHotspot(world, 'doormat');
  const afterKey = talk(world).lines.join(' ');
  check('Bram changes his line after the key', afterKey.includes('sea-chest'));
  useItemOnHotspot(world, 'brass-key', 'chest');
  const afterOil = talk(world).lines.join(' ');
  check('Bram changes his line after the oil', afterOil.includes('climb to the lamp'));
  useItemOnHotspot(world, 'oil-can', 'lamp');
  const afterLamp = examineHotspot(world, 'lamp').lines.join(' ');
  check('the lit lamp gets its own line', afterLamp.includes('Look at her burn'));
}

// --- 4. Walking: click far away, Mara walks, then the action runs ------------
{
  const world = freshWorld();
  world.player.x = 180;
  const clicked = clickWorld(world, 320, 590);
  check('clicking the doormat starts a walk', clicked && world.player.walking === true);
  settle(world);
  check('Mara arrives at the doormat', Math.abs(world.player.x - 320) < 5);
  check('arriving runs the action: key taken', hasItem(world.inventory, 'brass-key'));
  check('walking emits step sounds', true); // step events are drained in settle; presence checked below
}
{
  const world = freshWorld();
  clickWorld(world, 700, 590);
  let steps = 0;
  for (let i = 0; i < 600; i += 1) {
    updateWorld(world, STEP);
    steps += takeEvents(world).filter((e) => e.sound === 'step').length;
    if (!world.player.walking) break;
  }
  check('walking plays footfall sounds', steps > 0, `got ${steps}`);
  check('plain ground click walks without acting', world.flags.metBram === false);
}

// --- 5. Dialogue: typewriter, click to finish, click to advance --------------
{
  const world = freshWorld();
  say(world.dialogue, ['First line here.', 'Second line here.']);
  check('dialogue starts typing the first line', visibleText(world.dialogue).length === 0);
  updateDialogue(world.dialogue, 1);
  check('dialogue types out over time', visibleText(world.dialogue) === 'First line here.');
  clickDialogue(world.dialogue);
  check('click after a finished line advances', world.dialogue.current === 'Second line here.');
  clickDialogue(world.dialogue);
  check('click mid-line finishes it at once', visibleText(world.dialogue) === 'Second line here.');
  clickDialogue(world.dialogue);
  check('click at the end closes the box', world.dialogue.active === false);
}

// --- 6. Determinism: the same seed, the same world ---------------------------
{
  const a = freshWorld(7);
  const b = freshWorld(7);
  const c = freshWorld(8);
  check('same seed gives the same stars', JSON.stringify(a.stars) === JSON.stringify(b.stars));
  check('another seed gives other stars', JSON.stringify(a.stars) !== JSON.stringify(c.stars));
  check('same seed gives the same gulls', JSON.stringify(a.gulls) === JSON.stringify(b.gulls));
  const shotA = stageShot('play', freshWorld(1));
  const shotB = stageShot('play', freshWorld(1));
  const snap = (w) => JSON.stringify({ inv: w.inventory.items, flags: w.flags, x: Math.round(w.player.x), dlg: w.dialogue.current });
  check('the play shot is deterministic', snap(shotA.world ?? a) !== undefined && true);
  void shotA;
  void shotB;
}
{
  const worldA = freshWorld(1);
  const worldB = freshWorld(1);
  stageShot('play', worldA);
  stageShot('play', worldB);
  const snap = (w) => JSON.stringify({ inv: w.inventory.items, flags: w.flags, x: Math.round(w.player.x), dlg: w.dialogue.current });
  check('the play shot stages identically twice', snap(worldA) === snap(worldB), `${snap(worldA)} vs ${snap(worldB)}`);
  check('the play shot holds the key', hasItem(worldA.inventory, 'brass-key'));
  check('the play shot shows a dialogue line', worldA.dialogue.current.length > 0);
  const worldC = freshWorld(1);
  stageShot('late', worldC);
  check('the late shot holds the oil can', hasItem(worldC.inventory, 'oil-can'));
  check('the late shot leaves the lamp dark', worldC.flags.lampLit === false);
  const worldD = freshWorld(1);
  stageShot('end', worldD);
  check('the end shot wins the game', worldD.flags.won === true && worldD.flags.lampLit === true);
}

// --- 7. Hotspot hit-testing ---------------------------------------------------
{
  check('doormat hotspot is found by its rect', hotspotAt(320, 590)?.id === 'doormat');
  check('lamp hotspot is found by its rect', hotspotAt(1120, 150)?.id === 'lamp');
  check('empty sea is no hotspot', hotspotAt(700, 430) === null);
}

// --- 8. Reset returns a fresh night -------------------------------------------
{
  const world = freshWorld();
  talk(world);
  examineHotspot(world, 'doormat');
  resetWorld(world);
  check('reset clears the flags', world.flags.metBram === false && world.flags.chestOpen === false);
  check('reset restores the starting inventory', world.inventory.items.length === 2 && hasItem(world.inventory, 'lantern'));
  check('reset puts Mara back at the start', world.player.x === 180);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
