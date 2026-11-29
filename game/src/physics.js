// Tumbleforge physics — a small Verlet point-and-stick engine written for this game.
// Points carry position, previous position and mass; sticks hold two points at a
// rest length; springs are sticks with a soft rest length. No library is used.
import { WORLD } from './config.js';

export function makePoint(x, y, opts = {}) {
  return {
    x, y,
    px: x - (opts.vx || 0),
    py: y - (opts.vy || 0),
    mass: opts.mass || 1,
    pinned: !!opts.pinned,
    radius: opts.radius || 4,
    id: opts.id || 0,
  };
}

export function makeStick(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b,
    rest: opts.rest ?? Math.hypot(dx, dy),
    stiffness: opts.stiffness ?? 1,
    spring: !!opts.spring,
    kind: opts.kind || 'beam',
    breakAt: opts.breakAt ?? Infinity,
    broken: false,
  };
}

export function createWorld() {
  return {
    points: [],
    sticks: [],
    balls: [], // free circles: {p, r, color, label}
    time: 0,
    paused: false,
    gravity: WORLD.gravity,
    explosions: [], // {x, y, r, life}
    shake: 0,
    stats: { breaks: 0, launches: 0, maxHeight: WORLD.groundY },
  };
}

export function addPoint(world, point) {
  if (world.points.length >= WORLD.maxPoints) return null;
  world.points.push(point);
  return point;
}

export function addStick(world, stick) {
  if (world.sticks.length >= WORLD.maxSticks) return null;
  world.sticks.push(stick);
  return stick;
}

function integrate(world, dt) {
  const g = world.gravity * dt * dt;
  for (const p of world.points) {
    if (p.pinned) continue;
    const vx = (p.x - p.px) * WORLD.airDrag;
    const vy = (p.y - p.py) * WORLD.airDrag;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + g;
  }
  for (const b of world.balls) {
    const p = b.p;
    if (p.pinned) continue;
    const vx = (p.x - p.px) * WORLD.airDrag;
    const vy = (p.y - p.py) * WORLD.airDrag;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + g;
    if (b.balloon) p.y -= 0.42 * dt * dt; // lift beats gravity for balloons
  }
}

function solveSticks(world) {
  for (let i = 0; i < WORLD.iterations; i++) {
    for (const s of world.sticks) {
      if (s.broken) continue;
      const dx = s.b.x - s.a.x;
      const dy = s.b.y - s.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (dist > s.breakAt) {
        s.broken = true;
        world.stats.breaks++;
        continue;
      }
      const diff = (dist - s.rest) / dist;
      const k = s.spring ? 0.12 * s.stiffness : 0.5 * s.stiffness;
      const wa = s.a.pinned ? 0 : 1 / s.a.mass;
      const wb = s.b.pinned ? 0 : 1 / s.b.mass;
      const wsum = wa + wb || 1;
      const ox = dx * diff * k;
      const oy = dy * diff * k;
      if (!s.a.pinned) { s.a.x += ox * (wa / wsum); s.a.y += oy * (wa / wsum); }
      if (!s.b.pinned) { s.b.x -= ox * (wb / wsum); s.b.y -= oy * (wb / wsum); }
    }
  }
}

// Point-to-point collision: every point is a small circle, so stacked boxes
// rest on each other instead of sinking through, wheels roll on planks, and
// cannonballs shove parts aside. Connected points are far apart (their rest
// length) so their own sticks never trigger this.
function collidePoints(world) {
  const colliders = [];
  for (const p of world.points) colliders.push({ p, r: p.radius });
  for (const b of world.balls) colliders.push({ p: b.p, r: b.r });
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      for (let j = i + 1; j < colliders.length; j++) {
        const a = colliders[i];
        const b = colliders[j];
        const dx = b.p.x - a.p.x;
        const dy = b.p.y - a.p.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 < 0.0001) continue;
        const d = Math.sqrt(d2);
        // Soft correction: only a third of the overlap per pass. A full
        // correction shoves touching boxes 8px apart in one step — far more
        // than gravity moves them — and the stack shakes itself to pieces.
        const push = ((min - d) / d) * 0.35;
        const wa = a.p.pinned ? 0 : 1 / a.p.mass;
        const wb = b.p.pinned ? 0 : 1 / b.p.mass;
        const wsum = wa + wb || 1;
        const ox = dx * push;
        const oy = dy * push;
        // Move the previous position by the same amount: a positional push
        // must not invent velocity, or stacked piles jitter themselves apart.
        const ax = ox * (wa / wsum);
        const ay = oy * (wa / wsum);
        const bx = ox * (wb / wsum);
        const by = oy * (wb / wsum);
        a.p.x -= ax; a.p.y -= ay; a.p.px -= ax; a.p.py -= ay;
        b.p.x += bx; b.p.y += by; b.p.px += bx; b.p.py += by;
      }
    }
  }
}

function collideWorld(world) {
  const gy = WORLD.groundY;
  const gap = { x0: 560, x1: 720 }; // the river gap: no ground here, parts fall in
  for (const p of world.points) {
    if (p.pinned) continue;
    const overGap = p.x > gap.x0 && p.x < gap.x1;
    if (p.y > gy - p.radius && !overGap) {
      p.y = gy - p.radius;
      const vy = p.y - p.py;
      p.py = p.y + vy * WORLD.bounce;
      p.px += (p.x - p.px) * (1 - WORLD.groundFriction * 0.25);
    }
    if (p.x < p.radius) { p.x = p.radius; p.px = p.x + (p.x - p.px) * 0.5; }
    if (p.x > WORLD.width - p.radius) { p.x = WORLD.width - p.radius; p.px = p.x + (p.x - p.px) * 0.5; }
    if (p.y < p.radius) { p.y = p.radius; p.py = p.y; }
    if (p.y > 900) { p.y = 900; p.py = p.y; p.px = p.x; } // river bed stops the fall
  }
  for (const b of world.balls) {
    const p = b.p;
    const overGap = p.x > gap.x0 && p.x < gap.x1;
    if (p.y > gy - b.r && !overGap) {
      p.y = gy - b.r;
      const vy = p.y - p.py;
      p.py = p.y + vy * WORLD.bounce;
      p.px += (p.x - p.px) * 0.2;
    }
    if (p.x < b.r) p.x = b.r;
    if (p.x > WORLD.width - b.r) p.x = WORLD.width - b.r;
    if (p.y > 900 - b.r) { p.y = 900 - b.r; p.py = p.y; }
  }
}

export function explode(world, x, y, radius = 170, power = 14) {
  world.explosions.push({ x, y, r: radius, life: 1 });
  world.shake = Math.min(18, world.shake + 10);
  const push = (p) => {
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > radius) return;
    const f = (1 - d / radius) * power;
    p.px -= (dx / d) * f;
    p.py -= (dy / d) * f;
  };
  for (const p of world.points) push(p);
  for (const b of world.balls) push(b.p);
  for (const s of world.sticks) {
    const mx = (s.a.x + s.b.x) / 2;
    const my = (s.a.y + s.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < radius * 0.55 && s.breakAt < 900) {
      s.broken = true;
      world.stats.breaks++;
    }
  }
}

export function stepPhysics(world) {
  if (world.paused) return;
  world.time++;
  for (let s = 0; s < WORLD.substeps; s++) {
    integrate(world, 1);
    solveSticks(world);
    collideWorld(world);
    collidePoints(world);
  }
  for (const e of world.explosions) e.life -= 0.06;
  world.explosions = world.explosions.filter((e) => e.life > 0);
  world.shake *= 0.88;
  let top = WORLD.groundY;
  for (const p of world.points) top = Math.min(top, p.y);
  for (const b of world.balls) top = Math.min(top, b.p.y - b.r);
  world.stats.maxHeight = Math.min(world.stats.maxHeight, top);
}

export function worldPointCount(world) {
  return world.points.length + world.balls.length;
}

export function removeSticksOf(world, point) {
  world.sticks = world.sticks.filter((s) => s.a !== point && s.b !== point);
}
