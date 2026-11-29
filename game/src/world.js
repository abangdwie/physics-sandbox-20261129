// Tumbleforge world — game state, challenges, scoring and the rover driver.
// The physics engine owns motion; this file owns meaning: what counts as a win,
// what the player built, and what the HUD reports.
import { WORLD, CHALLENGES } from './config.js';
import { createWorld, stepPhysics, explode } from './physics.js';
import { PRESET_BUILDERS } from './parts.js';

export function createGame() {
  const world = createWorld();
  const game = {
    world,
    tool: 'drag',
    parts: [],
    score: 0,
    stars: 0,
    builtCount: 0,
    demolished: 0,
    message: 'Build something, then press Play.',
    messageUntil: 0,
    challenges: CHALLENGES.map((c) => ({ ...c, done: false })),
    roverDrive: 0, // -1 left, 0 stop, 1 right; set by arrow keys
    shake: 0,
    muted: false,
    startedAt: Date.now(),
    events: [],
  };
  return game;
}

export function addPart(game, part) {
  if (!part) return null;
  game.parts.push(part);
  game.builtCount++;
  return part;
}

export function addPreset(game, presetId) {
  const build = PRESET_BUILDERS[presetId];
  if (!build) return [];
  const made = build(game.world) || [];
  for (const p of made) game.parts.push(p);
  game.builtCount += made.length;
  game.events.push({ type: 'preset', id: presetId, at: game.world.time });
  return made;
}

export function clearWorld(game) {
  game.world.points.length = 0;
  game.world.sticks.length = 0;
  game.world.balls.length = 0;
  game.parts.length = 0;
  game.builtCount = 0;
  game.score = 0;
  game.stars = 0;
  game.demolished = 0;
  game.challenges.forEach((c) => { c.done = false; });
  game.world.stats.breaks = 0;
  game.world.stats.maxHeight = WORLD.groundY;
  setMessage(game, 'World cleared. Build something new.');
}

export function setMessage(game, text, ms = 3500) {
  game.message = text;
  game.messageUntil = Date.now() + ms;
}

export function detonateAt(game, x, y) {
  explode(game.world, x, y, 170, 14);
  game.events.push({ type: 'bomb', x, y, at: game.world.time });
  setMessage(game, 'Boom! The blast threw everything nearby.');
}

// The rover's wheels are spun by nudging each rim point sideways around its hub.
function driveRover(game) {
  if (!game.roverDrive) return;
  for (const part of game.parts) {
    if (part.kind !== 'rover') continue;
    for (const wheel of part.wheels || []) {
      if (!wheel || !wheel.hub) continue;
      for (const rim of wheel.rim) {
        const dx = rim.x - wheel.hub.x;
        const dy = rim.y - wheel.hub.y;
        const d = Math.hypot(dx, dy) || 1;
        // Tangential push: perpendicular to the spoke, in the drive direction.
        const tx = (-dy / d) * 0.55 * game.roverDrive;
        const ty = (dx / d) * 0.55 * game.roverDrive;
        rim.px -= tx;
        rim.py -= ty;
      }
    }
  }
}

function checkChallenges(game) {
  const w = game.world;
  const rover = game.parts.find((p) => p.kind === 'rover');
  // Bridge: rover hub crosses x=1130 near the flag.
  const bridge = game.challenges[0];
  if (!bridge.done && rover && rover.wheels && rover.wheels[0]) {
    const hx = rover.wheels[0].hub.x;
    if (hx > 1100) { bridge.done = true; award(game, 'Bridge the Gap', 150); }
  }
  // Demolish: count castle boxes whose centre fell below y=620.
  const demolish = game.challenges[1];
  if (!demolish.done) {
    let down = 0;
    for (const p of game.parts) {
      if (p.kind !== 'box') continue;
      const cy = p.points.reduce((s, q) => s + q.y, 0) / p.points.length;
      if (cy > 620 && p.points[0].x > 880) down++;
    }
    game.demolished = down;
    if (down >= 6) { demolish.done = true; award(game, 'Demolish the Castle', 150); }
  }
  // Launch: any point above y=180.
  const launch = game.challenges[2];
  if (!launch.done && w.stats.maxHeight < 180) {
    launch.done = true;
    award(game, 'Sky Launch', 150);
  }
  // Breakage bonus: every 5 snapped sticks is worth points, once per threshold.
  const breaks = w.stats.breaks;
  const bonus = Math.floor(breaks / 5) * 10;
  if (bonus > game.breakBonus) {
    game.score += bonus - game.breakBonus;
    game.breakBonus = bonus;
  }
}

function award(game, title, points) {
  game.score += points;
  game.stars = game.challenges.filter((c) => c.done).length;
  setMessage(game, `Challenge complete: ${title}! +${points} pts`, 5000);
  game.events.push({ type: 'challenge', title, at: game.world.time });
}

export function tick(game) {
  driveRover(game);
  stepPhysics(game.world);
  game.breakBonus = game.breakBonus || 0;
  checkChallenges(game);
}

export function gameStats(game) {
  const w = game.world;
  return {
    parts: game.parts.length,
    points: w.points.length,
    sticks: w.sticks.filter((s) => !s.broken).length,
    broken: w.stats.breaks,
    score: game.score,
    stars: game.stars,
    challengesDone: game.challenges.filter((c) => c.done).length,
    time: Math.floor((Date.now() - game.startedAt) / 1000),
    paused: w.paused,
  };
}
