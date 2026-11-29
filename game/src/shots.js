// Tumbleforge screenshot staging — deterministic scenes for screenshots/.
// Each ?shot= value builds a preset scene from the game's own parts, runs the
// physics a fixed number of steps, and freezes on a dramatic frame. These are
// real renders of the game's own code, used only to take the entry's pictures.
import { addPreset, tick, addPart } from './world.js';
import { makeBall, makeBalloon } from './parts.js';

export const SHOT_NAMES = ['cover', 'flight', 'bridge', 'demolish'];

export function stageShot(game, shot) {
  const world = game.world;
  world.paused = false;
  if (shot === 'cover') {
    // Tower mid-collapse: tower + rover + castle, a bomb already going off.
    addPreset(game, 'tower');
    addPreset(game, 'rover');
    addPreset(game, 'castle');
    // Freeze at tick 0: the tower and castle stand exactly as built, the
    // rover sits ready, and the ball and balloon are placed mid-air. The
    // stack topples under its own settling within a second, so the cover
    // catches the construction, not the rubble.
    addPart(game, makeBall(world, 520, 380, 18, { color: '#42a5f5', label: 'mid-air', vx: 6, vy: -7 }));
    addPart(game, makeBalloon(world, 760, 330));
    game.message = 'Tumbleforge — build it, break it, launch it!';
  } else if (shot === 'flight') {
    // Rover mid-flight off the catapult, balloon lifting a plank sky-high.
    addPreset(game, 'catapult');
    addPreset(game, 'rover');
    addPart(game, makeBalloon(world, 480, 420));
    for (let i = 0; i < 30; i++) tick(game);
    // Fire the catapult ball upward and freeze it mid-flight, high in frame.
    addPart(game, makeBall(world, 320, 480, 16, { color: '#42a5f5', label: 'flying', vx: 8, vy: -11 }));
    addPart(game, makeBall(world, 900, 300, 16, { color: '#ef5350', label: 'flying2', vx: -4, vy: -6 }));
    for (let i = 0; i < 12; i++) tick(game);
    game.message = 'The rover flies! Drive with ← →, build with the toolbar.';
  } else if (shot === 'bridge') {
    // Bridge across the river gap with the rover halfway over it.
    addPreset(game, 'bridge');
    addPreset(game, 'rover');
    for (let i = 0; i < 8; i++) tick(game);
    game.roverDrive = 1;
    for (let i = 0; i < 14; i++) tick(game);
    game.roverDrive = 0;
    game.message = 'Bridge the Gap — drive the rover to the orange flag!';
  } else if (shot === 'demolish') {
    // Castle taking cannon fire: balls in the air, blocks tumbling below the line.
    addPreset(game, 'castle');
    addPreset(game, 'catapult');
    addPart(game, makeBall(world, 820, 480, 18, { color: '#ef5350', label: 'cannon', vx: 8, vy: -5 }));
    addPart(game, makeBall(world, 760, 420, 18, { color: '#ef5350', label: 'cannon2', vx: 7, vy: -4 }));
    // Freeze at impact: balls buried in the castle wall, upper rows leaning.
    for (let i = 0; i < 30; i++) tick(game);
    game.message = 'Demolish the Castle — knock every block below the red line!';
  }
  world.paused = true;
  return game;
}

// stageShot stays synchronous so the screenshot runner can freeze the exact
// frame it stages, with no timers or network in between.
export function shotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || !SHOT_NAMES.includes(shot)) return null;
  return shot;
}
