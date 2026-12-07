// Every tuning number, colour, hotspot and line of dialogue in one place.
// The scene is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 596 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the dialogue panel and the inventory strip sit (drawn over the scene's foot). */
export const DIALOGUE = { x: 140, y: 560, width: 1000, height: 92 };
export const INVENTORY_BAR = { x: 0, y: 660, width: 1280, height: 60 };
export const OBJECTIVE = { x: 24, y: 24 };

export const PLAYER = {
  /** Mara, the traveller: a small silhouette with a red scarf, so she reads at a glance. */
  startX: 180,
  walkSpeed: 230,
  height: 92,
  interactReach: 150,
};

/** Bram, the old lighthouse keeper, waiting by the lighthouse door. */
export const NPC = { x: 1010, y: FIELD.groundY, height: 104 };

export const PALETTE = {
  skyTop: '#1b2340',
  skyMid: '#3a3560',
  horizon: '#c97a4a',
  seaDeep: '#1d3247',
  seaLight: '#3d6b8a',
  rock: '#4a4450',
  rockDark: '#322e38',
  cottageWall: '#cbb59a',
  cottageRoof: '#7a4a3a',
  cottageDoor: '#5d3a28',
  windowGlow: '#ffcf7d',
  tower: '#e8ddc8',
  towerBand: '#a03d2d',
  lampDark: '#2c3440',
  lampLit: '#ffe9a8',
  beam: 'rgba(255, 233, 168, 0.20)',
  path: '#6b5d4f',
  grass: '#4a5d3a',
  panel: 'rgba(16, 18, 32, 0.88)',
  panelBorder: '#8a6f4d',
  text: '#f2ead8',
  muted: '#b9ac93',
  gold: '#f2c94c',
  accent: '#ff9d5c',
  playerCoat: '#3f6d8e',
  playerScarf: '#c0392b',
  npcCoat: '#2e4a6b',
  npcBeard: '#d8d2c4',
};

/** Item ids the inventory can hold. */
export const ITEM_LANTERN = 'lantern';
export const ITEM_LETTER = 'letter';
export const ITEM_KEY = 'brass-key';
export const ITEM_OIL = 'oil-can';

/** What Mara carries when the game opens: a lantern and a letter. */
export const STARTING_ITEMS = [ITEM_LANTERN, ITEM_LETTER];

export const ITEM_INFO = {
  [ITEM_LANTERN]: { name: 'Lantern', blurb: 'Your own lantern. Its flame is small, but it is yours.' },
  [ITEM_LETTER]: { name: 'Letter', blurb: 'A letter from home, creased from the road. "Come back safe." ' },
  [ITEM_KEY]: { name: 'Brass key', blurb: 'A heavy brass key, green at the edges. It smells of salt.' },
  [ITEM_OIL]: { name: 'Oil can', blurb: 'A dented can, still half full of lamp oil.' },
};

/**
 * Hotspots: what can be clicked, where it is, where Mara stands to use it,
 * and the label the hover tooltip shows. `looksUsable` is what the renderer
 * draws the glow and the hand icon for.
 */
export const HOTSPOTS = [
  { id: 'bram', label: 'Bram, the keeper', x: 960, y: 500, w: 110, h: 110, standX: 930, looksUsable: true },
  { id: 'lamp', label: 'The lighthouse lamp', x: 1072, y: 108, w: 96, h: 96, standX: 1010, looksUsable: true },
  { id: 'chest', label: 'The sea-chest', x: 452, y: 528, w: 108, h: 76, standX: 470, looksUsable: true },
  { id: 'doormat', label: 'The worn doormat', x: 288, y: 576, w: 104, h: 30, standX: 320, looksUsable: true },
  { id: 'door', label: 'The cottage door', x: 296, y: 452, w: 88, h: 148, standX: 330, looksUsable: true },
  { id: 'window', label: 'The cottage window', x: 196, y: 452, w: 72, h: 66, standX: 250, looksUsable: true },
  { id: 'gull', label: 'A gull on the rock', x: 668, y: 520, w: 84, h: 64, standX: 700, looksUsable: true },
  { id: 'signpost', label: 'The weathered signpost', x: 596, y: 500, w: 56, h: 104, standX: 620, looksUsable: true },
];

/** Every line Bram or the world ever says, grouped by the moment it belongs to. */
export const LINES = {
  intro: [
    'Bram: "Evening, traveller. You picked a bad night to walk the cliff road."',
    'Bram: "The lamp is out. No oil, no light — and three ships out there past the point."',
    'Bram: "I keep a spare key under the doormat, mind the damp. My chest holds the last of the oil."',
  ],
  afterKey: [
    'Bram: "That key opens the sea-chest by the cottage wall. The oil can is inside."',
  ],
  afterOil: [
    'Bram: "Oil! Good. Now climb to the lamp and give her a drink. Mind the steps."',
  ],
  lampLit: [
    'Bram: "Look at her burn! The whole bay will see that light tonight."',
  ],
  win: [
    'Bram: "You did it, traveller. The light is back — and so is my good name."',
    'Bram: "Stay for supper. The kettle is on, and the ships are safe."',
  ],
  alreadyLit: [
    'Bram: "The lamp is burning bright. You did a fine thing tonight."',
  ],
  keyFound: [
    'You lift the doormat. Underneath, a heavy brass key, green at the edges.',
    'Mara: "One key. Let us see what it opens."',
  ],
  keyAlready: [
    'Nothing else under the mat — just damp straw and a beetle.',
  ],
  chestLocked: [
    'The sea-chest is locked tight. The brass key would fit this, I think.',
  ],
  chestOpened: [
    'The key turns with a salt-stiff click. Inside, wrapped in oilcloth: a dented oil can.',
    'Mara: "Half full. Enough for one good burn."',
  ],
  chestEmpty: [
    'The chest stands open and empty, smelling of tar and old rope.',
  ],
  lampDark: [
    'The lamp room is dark and cold. The great lens waits for oil.',
  ],
  lampFilled: [
    'You pour the oil in, strike the flint — and the lamp catches with a warm whoomph.',
    'Mara: "There. Now tell Bram the light is back."',
  ],
  doorLocked: [
    'The cottage door is bolted from inside. Bram must have locked up for the night.',
  ],
  doorAfter: [
    'The cottage door is still bolted. Supper can wait until the lamp is lit.',
  ],
  windowLook: [
    'Through the window: a kettle on the stove, a cat asleep on the rug, a life kept tidy.',
  ],
  gull: [
    'The gull watches you with one yellow eye, unimpressed, and goes back to the sea.',
  ],
  signpost: [
    'The signpost reads: HARROW POINT — 1 MILE. The paint is peeling, the arrow sure.',
  ],
  lanternUse: [
    'Your lantern throws a small warm circle on the stones. Not enough for a lighthouse.',
  ],
  letterRead: [
    'You unfold the letter. "Come back safe. — Mother." You fold it again, carefully.',
  ],
  wrongUse: [
    'That does not work here.',
  ],
  keyOnLamp: [
    'The key is for a lock, not a lamp. The lamp wants oil.',
  ],
  oilOnChest: [
    'The chest is already open. The oil belongs in the lamp, not back in the chest.',
  ],
  oilOnBram: [
    'Bram steps back. "Careful with that — lamp oil is for the lamp, not for old men."',
  ],
  keyOnBram: [
    'Bram: "Keep the key. You will need it more than I do tonight."',
  ],
  letterOnBram: [
    'Bram reads the letter over your shoulder and smiles. "Someone waits for you at home, then."',
  ],
  lanternOnBram: [
    'Bram: "A fine lantern. But it is the great lamp that must burn tonight."',
  ],
  useOnGull: [
    'The gull eyes what you are holding, decides it is not food, and ignores you.',
  ],
  useOnSignpost: [
    'You could hang it on the signpost, but the signpost does not need it.',
  ],
};

/** The goal line the top of the screen shows, by puzzle stage. */
export const OBJECTIVES = [
  'Talk to Bram, the lighthouse keeper',
  'Find the spare key under the doormat',
  'Unlock the sea-chest with the brass key',
  'Fill the lighthouse lamp with oil',
  'Tell Bram the light is back',
  'The light is back. The ships are safe.',
];

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest steps) win is kept between visits (this browser only). */
export const BEST_KEY = 'keepers-light.best-steps';
