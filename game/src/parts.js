// Tumbleforge parts — factories that turn points and sticks into game objects.
// Every part is a small record {kind, points, sticks, ...} so the renderer,
// the eraser and the challenge checker all read the same shape.
import { WORLD, PALETTE } from './config.js';
import { makePoint, makeStick, addPoint, addStick } from './physics.js';

let nextId = 1;
function nid() { return nextId++; }

function link(world, a, b, opts) {
  const s = makeStick(a, b, opts);
  return addStick(world, s);
}

// A plank: two end points joined by a beam that can snap under overload.
export function makePlank(world, x1, y1, x2, y2, opts = {}) {
  const a = addPoint(world, makePoint(x1, y1, { id: nid(), mass: 1.2 }));
  const b = addPoint(world, makePoint(x2, y2, { id: nid(), mass: 1.2 }));
  if (!a || !b) return null;
  const stick = link(world, a, b, { kind: 'beam', breakAt: opts.breakAt ?? 320 });
  return { kind: 'plank', points: [a, b], sticks: [stick], color: opts.color || PALETTE.wood };
}

// A crate: four corners, edge beams plus a cross brace so it keeps its shape.
export function makeBox(world, cx, cy, size = 46, opts = {}) {
  const h = size / 2;
  const corners = [
    addPoint(world, makePoint(cx - h, cy - h, { id: nid() })),
    addPoint(world, makePoint(cx + h, cy - h, { id: nid() })),
    addPoint(world, makePoint(cx + h, cy + h, { id: nid() })),
    addPoint(world, makePoint(cx - h, cy + h, { id: nid() })),
  ];
  if (corners.some((p) => !p)) return null;
  const sticks = [];
  for (let i = 0; i < 4; i++) sticks.push(link(world, corners[i], corners[(i + 1) % 4], { kind: 'beam', breakAt: 420 }));
  sticks.push(link(world, corners[0], corners[2], { kind: 'brace', breakAt: 420 }));
  sticks.push(link(world, corners[1], corners[3], { kind: 'brace', breakAt: 420 }));
  return { kind: 'box', points: corners, sticks, size, color: opts.color || '#ffb300' };
}

// A wheel: hub plus eight rim points, spokes and a rim ring. Motor torque is
// applied by the rover driver in world.js, spinning the rim around the hub.
export function makeWheel(world, cx, cy, r = 26) {
  const hub = addPoint(world, makePoint(cx, cy, { id: nid(), mass: 2, radius: 6 }));
  if (!hub) return null;
  const rim = [];
  const sticks = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = addPoint(world, makePoint(cx + Math.cos(a) * r, cy + Math.sin(a) * r, { id: nid(), mass: 0.8, radius: 4 }));
    rim.push(p);
    sticks.push(link(world, hub, p, { kind: 'spoke', breakAt: 500 }));
  }
  for (let i = 0; i < 8; i++) sticks.push(link(world, rim[i], rim[(i + 1) % 8], { kind: 'rim', breakAt: 500 }));
  return { kind: 'wheel', points: [hub, ...rim], sticks, hub, rim, r, color: PALETTE.rubber };
}

// A free ball (boulder or cannonball): one heavy point with a draw radius.
export function makeBall(world, x, y, r = 18, opts = {}) {
  const p = addPoint(world, makePoint(x, y, { id: nid(), mass: (r / 10) * 1.6, radius: r, vx: opts.vx || 0, vy: opts.vy || 0 }));
  if (!p) return null;
  const ball = { p, r, color: opts.color || '#ef5350', label: opts.label || 'ball' };
  world.balls.push(ball);
  return { kind: 'ball', points: [p], sticks: [], ball };
}

// A rope: a chain of short sticks with slack, so it drapes instead of staying rigid.
export function makeRope(world, x1, y1, x2, y2, segments = 8) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = addPoint(world, makePoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 12, { id: nid(), mass: 0.5, radius: 3 }));
    pts.push(p);
  }
  if (pts.some((p) => !p)) return null;
  const sticks = [];
  for (let i = 0; i < segments; i++) {
    sticks.push(link(world, pts[i], pts[i + 1], { kind: 'rope', stiffness: 0.9, breakAt: 200 }));
  }
  return { kind: 'rope', points: pts, sticks, color: PALETTE.rope };
}

// A spring: two points with a soft stick that stretches and snaps back.
export function makeSpring(world, x1, y1, x2, y2) {
  const a = addPoint(world, makePoint(x1, y1, { id: nid(), mass: 1 }));
  const b = addPoint(world, makePoint(x2, y2, { id: nid(), mass: 1 }));
  if (!a || !b) return null;
  const stick = link(world, a, b, { kind: 'spring', spring: true, stiffness: 1.4, breakAt: 600 });
  return { kind: 'spring', points: [a, b], sticks: [stick], color: PALETTE.balloonBlue };
}

// A balloon: a ball that lifts. Its point is pulled up in physics.js.
export function makeBalloon(world, x, y) {
  const p = addPoint(world, makePoint(x, y, { id: nid(), mass: 0.6, radius: 22 }));
  if (!p) return null;
  const ball = { p, r: 22, color: PALETTE.balloonRed, label: 'balloon', balloon: true };
  world.balls.push(ball);
  return { kind: 'balloon', points: [p], sticks: [], ball };
}

// --- Preset builds -------------------------------------------------------

export function buildTower(world, baseX = 300, baseY = WORLD.groundY) {
  // A tower of rigid boxes (cross-braced, shape-keeping) with plank floors:
  // it stands tall, leans when hit, and topples as a whole instead of
  // folding flat like a stack of loose beams. The base row is pinned so the
  // tower has a footing to lean from.
  const parts = [];
  const rows = [3, 3, 2, 2, 1];
  for (let row = 0; row < rows.length; row++) {
    const n = rows[row];
    for (let col = 0; col < n; col++) {
      const x = baseX + (col - (n - 1) / 2) * 48;
      // Row spacing equals the box size: rows touch exactly, so the
      // contact push is zero at spawn instead of a 9px shove.
      const box = makeBox(world, x, baseY - 22 - row * 44, 44, { color: row % 2 ? '#e8b878' : '#ffb300' });
      if (box && row === 0) { box.points[2].pinned = true; box.points[3].pinned = true; }
      parts.push(box);
    }
    // No plank floors between rows: a floating floor is a hinge the stack
    // slides off. Boxes sit directly on the row below (3px settle gap).
  }
  parts.push(makePlank(world, baseX - 84, baseY - rows.length * 44 - 4, baseX + 84, baseY - rows.length * 44 - 4));
  parts.push(makeBall(world, baseX, baseY - rows.length * 44 - 22, 14, { color: '#ffee58', label: 'crown' }));
  return parts.filter(Boolean);
}

export function buildBridge(world) {
  // Planks anchored at both banks (end points pinned) so the span holds
  // while the rover crosses; ropes hang from the banks as handrails.
  const parts = [];
  let first = null;
  let last = null;
  for (let i = 0; i < 6; i++) {
    const x = 540 + i * 32;
    const plank = makePlank(world, x, 668, x + 34, 668, { breakAt: 900 });
    if (i === 0) first = plank;
    if (i === 5) last = plank;
    parts.push(plank);
  }
  if (first) first.points[0].pinned = true;
  if (last) last.points[1].pinned = true;
  // A mid-span pier: without it the chained planks sag into a V under the
  // rover's weight and the rover slides off the edge.
  const planks0 = parts.filter((p) => p && p.kind === 'plank');
  if (planks0[3]) planks0[3].points[0].pinned = true;
  // Join consecutive planks end to end: without this each plank is an
  // island the rover rolls off. Ropes are pinned at their top ends.
  const planks = parts.filter((p) => p && p.kind === 'plank');
  for (let i = 0; i < planks.length - 1; i++) {
    link(world, planks[i].points[1], planks[i + 1].points[0], { kind: 'beam', breakAt: 900 });
  }
  const ropeA = makeRope(world, 540, 668, 540, 560, 5);
  const ropeB = makeRope(world, 742, 668, 742, 560, 5);
  if (ropeA) ropeA.points[ropeA.points.length - 1].pinned = true;
  if (ropeB) ropeB.points[ropeB.points.length - 1].pinned = true;
  parts.push(ropeA, ropeB);
  return parts.filter(Boolean);
}

export function buildCatapult(world) {
  const parts = [];
  parts.push(makeBox(world, 180, WORLD.groundY - 23, 46));
  const arm = makePlank(world, 150, WORLD.groundY - 60, 260, WORLD.groundY - 150);
  parts.push(arm);
  parts.push(makeSpring(world, 260, WORLD.groundY - 150, 300, WORLD.groundY - 20));
  parts.push(makeBall(world, 258, WORLD.groundY - 168, 15, { color: '#42a5f5', label: 'ammo' }));
  return parts.filter(Boolean);
}

export function buildRover(world, x = 420, y = WORLD.groundY) {
  const parts = [];
  const w1 = makeWheel(world, x, y - 26, 26);
  const w2 = makeWheel(world, x + 96, y - 26, 26);
  parts.push(w1, w2);
  const deck = makePlank(world, x - 10, y - 62, x + 106, y - 62);
  parts.push(deck);
  if (w1 && w2 && deck) {
    // Axles plus a cross truss: each hub is tied to both deck ends, so the
    // chassis cannot shear apart when the wheels roll.
    link(world, w1.hub, deck.points[0], { kind: 'axle', breakAt: 500 });
    link(world, w2.hub, deck.points[1], { kind: 'axle', breakAt: 500 });
    link(world, w1.hub, deck.points[1], { kind: 'axle', breakAt: 500 });
    link(world, w2.hub, deck.points[0], { kind: 'axle', breakAt: 500 });
  }
  parts.push(makeBox(world, x + 48, y - 92, 36));
  const rover = { kind: 'rover', points: [], sticks: [], wheels: [w1, w2].filter(Boolean), deck };
  parts.push(rover);
  return parts.filter(Boolean);
}

export function buildCastle(world, baseX = 980, baseY = WORLD.groundY) {
  const parts = [];
  const rows = [3, 3, 2, 1];
  for (let row = 0; row < rows.length; row++) {
    const n = rows[row];
    for (let col = 0; col < n; col++) {
      const x = baseX + (col - (n - 1) / 2) * 50 + 25;
      const box = makeBox(world, x, baseY - 23 - row * 46, 46, { color: row % 2 ? '#b0bec5' : '#90a4ae' });
      if (box && row === 0) { box.points[2].pinned = true; box.points[3].pinned = true; }
      parts.push(box);
    }
  }
  parts.push(makePlank(world, baseX - 60, baseY - rows.length * 48 - 8, baseX + 110, baseY - rows.length * 48 - 8));
  return parts.filter(Boolean);
}

export function buildDominoes(world, startX = 820, baseY = WORLD.groundY) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const box = makeBox(world, startX + i * 42, baseY - 30, 30, { color: i % 2 ? '#ab47bc' : '#26a69a' });
    parts.push(box);
  }
  parts.push(makeBall(world, startX - 60, baseY - 18, 16, { color: '#ef5350', label: 'pusher', vx: 6 }));
  return parts.filter(Boolean);
}

export const PRESET_BUILDERS = {
  tower: buildTower,
  bridge: buildBridge,
  catapult: buildCatapult,
  rover: buildRover,
  castle: buildCastle,
  domino: buildDominoes,
};
