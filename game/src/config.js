// Tumbleforge — shared constants, palette and challenge definitions.
// Every number here is tuned for a 1280x800 canvas with a ground line at y=700.
export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 700,
  gravity: 0.55,
  airDrag: 0.999,
  groundFriction: 0.86,
  bounce: 0.32,
  substeps: 3,
  iterations: 9,
  maxPoints: 900,
  maxSticks: 1400,
};

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyMid: '#bfe6fb',
  skyLow: '#ffe9b8',
  sun: '#ffd94d',
  hillFar: '#8fce9b',
  hillNear: '#5da86e',
  groundTop: '#7ec850',
  groundDirt: '#8a5a33',
  groundDark: '#6b4423',
  wood: '#c98f4a',
  woodDark: '#9c6a2e',
  woodLight: '#e8b878',
  metal: '#7d8aa0',
  metalDark: '#55627a',
  rope: '#d9c08a',
  rubber: '#3a3f4a',
  balloonRed: '#ef5350',
  balloonBlue: '#42a5f5',
  balloonYellow: '#ffee58',
  bomb: '#22242c',
  flag: '#ff7043',
  uiPanel: 'rgba(20, 32, 48, 0.88)',
  uiAccent: '#ffb300',
};

// One tool per toolbar slot: key, label, hint, colour.
export const TOOLS = [
  { id: 'drag', key: '1', label: 'Drag', hint: 'Grab & throw parts', color: '#90a4ae' },
  { id: 'plank', key: '2', label: 'Plank', hint: 'Drag to draw a beam', color: '#c98f4a' },
  { id: 'box', key: '3', label: 'Box', hint: 'Click to drop a crate', color: '#ffb300' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'Click to drop a wheel', color: '#7d8aa0' },
  { id: 'ball', key: '5', label: 'Ball', hint: 'Click to drop a boulder', color: '#ef5350' },
  { id: 'rope', key: '6', label: 'Rope', hint: 'Drag between two points', color: '#d9c08a' },
  { id: 'spring', key: '7', label: 'Spring', hint: 'Drag to stretch a spring', color: '#42a5f5' },
  { id: 'balloon', key: '8', label: 'Balloon', hint: 'Click to float a lifter', color: '#ffee58' },
  { id: 'bomb', key: '9', label: 'Bomb', hint: 'Click to blast it apart', color: '#22242c' },
  { id: 'erase', key: '0', label: 'Erase', hint: 'Click a part to remove it', color: '#b0bec5' },
];

export const PRESETS = [
  { id: 'tower', label: 'Tower', hint: 'Stacked plank tower' },
  { id: 'bridge', label: 'Bridge', hint: 'Plank bridge over the gap' },
  { id: 'catapult', label: 'Catapult', hint: 'Spring launcher + ball' },
  { id: 'rover', label: 'Rover', hint: 'Two-wheel drive vehicle' },
  { id: 'castle', label: 'Castle', hint: 'Box fort to knock down' },
  { id: 'domino', label: 'Dominoes', hint: 'A run of falling blocks' },
];

// Three goals beyond free play. Each is checked every frame in world.js.
export const CHALLENGES = [
  {
    id: 'bridge',
    title: 'Bridge the Gap',
    text: 'Get the rover across the river gap to the orange flag.',
    target: { x: 1130, y: 640 },
  },
  {
    id: 'demolish',
    title: 'Demolish the Castle',
    text: 'Knock every castle block below the red line (y > 620).',
    target: { x: 1010, y: 620 },
  },
  {
    id: 'launch',
    title: 'Sky Launch',
    text: 'Launch any part above the cloud line (y < 180) and keep it there.',
    target: { x: 640, y: 180 },
  },
];

export const SOUND_NAMES = ['thud', 'snap', 'pop', 'clank', 'fanfare', 'click'];
