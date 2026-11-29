// Tumbleforge input — mouse placement, dragging, keyboard shortcuts.
// Mouse coordinates are converted from page space to canvas space here, so
// the game logic never deals with DOM rectangles.
import { makePlank, makeBox, makeWheel, makeBall, makeRope, makeSpring, makeBalloon } from './parts.js';
import { addPart, detonateAt, setMessage } from './world.js';
import { removeSticksOf } from './physics.js';

export function createInput(game, canvas) {
  const input = {
    mouse: { x: 0, y: 0, down: false },
    dragPoint: null,
    dragStart: null,
    preview: { active: false, x1: 0, y1: 0, x2: 0, y2: 0 },
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function nearestPoint(x, y, maxDist = 34) {
    let best = null;
    let bestD = maxDist;
    for (const p of game.world.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    for (const b of game.world.balls) {
      const d = Math.hypot(b.p.x - x, b.p.y - y);
      if (d < bestD + b.r) { bestD = d; best = b.p; }
    }
    return best;
  }

  function eraseAt(x, y) {
    const p = nearestPoint(x, y, 40);
    if (!p) return;
    removeSticksOf(game.world, p);
    game.world.points = game.world.points.filter((q) => q !== p);
    game.world.balls = game.world.balls.filter((b) => b.p !== p);
    game.parts = game.parts.filter((part) => !part.points.includes(p));
    setMessage(game, 'Part removed.');
  }

  function placeClick(x, y) {
    const tool = game.tool;
    if (tool === 'box') addPart(game, makeBox(game.world, x, y, 46));
    else if (tool === 'wheel') addPart(game, makeWheel(game.world, x, y, 26));
    else if (tool === 'ball') addPart(game, makeBall(game.world, x, y, 18));
    else if (tool === 'balloon') addPart(game, makeBalloon(game.world, x, y));
    else if (tool === 'bomb') detonateAt(game, x, y);
    else if (tool === 'erase') eraseAt(x, y);
  }

  canvas.addEventListener('mousedown', (event) => {
    const { x, y } = toWorld(event);
    input.mouse.down = true;
    input.mouse.x = x;
    input.mouse.y = y;
    if (game.tool === 'drag') {
      input.dragPoint = nearestPoint(x, y, 44);
    } else if (['plank', 'rope', 'spring'].includes(game.tool)) {
      input.dragStart = { x, y };
      input.preview.active = true;
      input.preview.x1 = x; input.preview.y1 = y;
      input.preview.x2 = x; input.preview.y2 = y;
    } else {
      placeClick(x, y);
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toWorld(event);
    input.mouse.x = x;
    input.mouse.y = y;
    if (input.dragPoint) {
      // Dragging throws the part: the point chases the cursor with velocity.
      input.dragPoint.px = input.dragPoint.x - (x - input.dragPoint.x) * 0.12;
      input.dragPoint.py = input.dragPoint.y - (y - input.dragPoint.y) * 0.12;
      input.dragPoint.x = x;
      input.dragPoint.y = y;
    }
    if (input.preview.active && input.dragStart) {
      input.preview.x2 = x;
      input.preview.y2 = y;
    }
  });

  function endDrag() {
    if (input.preview.active && input.dragStart) {
      const { x, y } = input.mouse;
      const sx = input.dragStart.x;
      const sy = input.dragStart.y;
      const len = Math.hypot(x - sx, y - sy);
      if (len > 24) {
        if (game.tool === 'plank') addPart(game, makePlank(game.world, sx, sy, x, y));
        else if (game.tool === 'rope') addPart(game, makeRope(game.world, sx, sy, x, y));
        else if (game.tool === 'spring') addPart(game, makeSpring(game.world, sx, sy, x, y));
      }
    }
    input.dragPoint = null;
    input.dragStart = null;
    input.preview.active = false;
    input.mouse.down = false;
  }
  canvas.addEventListener('mouseup', endDrag);
  canvas.addEventListener('mouseleave', endDrag);

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (k === ' ') {
      event.preventDefault();
      game.world.paused = !game.world.paused;
      setMessage(game, game.world.paused ? 'Paused. Press Space to run.' : 'Physics running!');
    } else if (k === 'arrowleft' || k === 'a') { game.roverDrive = -1; }
    else if (k === 'arrowright' || k === 'd') { game.roverDrive = 1; }
    else if (k === 'r') { game.resetRequested = true; }
    else if (k === 'g') {
      game.world.gravity = game.world.gravity > 0.3 ? 0.12 : 0.55;
      setMessage(game, game.world.gravity < 0.3 ? 'Low gravity! Everything floats.' : 'Normal gravity restored.');
    } else if (k === 'm') { game.muted = !game.muted; }
    else {
      const tool = (window.TUMBLEFORGE_TOOLS || []).find((t) => t.key === k);
      if (tool) game.setTool(tool.id);
    }
  });
  window.addEventListener('keyup', (event) => {
    const k = event.key.toLowerCase();
    if ((k === 'arrowleft' || k === 'a') && game.roverDrive === -1) game.roverDrive = 0;
    if ((k === 'arrowright' || k === 'd') && game.roverDrive === 1) game.roverDrive = 0;
  });

  return input;
}
