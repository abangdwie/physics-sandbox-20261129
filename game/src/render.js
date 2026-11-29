// Tumbleforge renderer — draws the whole scene on one 2D canvas: sky, hills,
// river gap, ground, every part, explosions, flags and the placement preview.
// Nothing here loads a network resource; all art is drawn with canvas paths.
import { WORLD, PALETTE } from './config.js';

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Sun with a soft halo.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(1080, 110, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath(); ctx.arc(1080, 110, 70, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 4; i++) {
    const cx = ((time * 0.12 + i * 340) % 1500) - 110;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cloud line for the Sky Launch challenge.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(WORLD.width, 180); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SKY LINE — launch a part above this line', 24, 172);
}

function drawHills(ctx) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(320, 560, 640, WORLD.groundY);
  ctx.quadraticCurveTo(960, 600, 1280, WORLD.groundY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(220, 640, 520, WORLD.groundY);
  ctx.quadraticCurveTo(900, 655, 1280, WORLD.groundY);
  ctx.closePath(); ctx.fill();
}

function drawGround(ctx) {
  // Dirt body with a grass cap; the river gap (x 560-720) is open water.
  ctx.fillStyle = PALETTE.groundDirt;
  ctx.fillRect(0, WORLD.groundY, 560, WORLD.height - WORLD.groundY);
  ctx.fillRect(720, WORLD.groundY, WORLD.width - 720, WORLD.height - WORLD.groundY);
  ctx.fillStyle = '#3f7fd0';
  ctx.fillRect(560, WORLD.groundY, 160, WORLD.height - WORLD.groundY);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(560, WORLD.groundY + 18, 160, 4);
  ctx.fillRect(560, WORLD.groundY + 44, 160, 3);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, WORLD.groundY - 6, 560, 10);
  ctx.fillRect(720, WORLD.groundY - 6, WORLD.width - 720, 10);
  ctx.fillStyle = PALETTE.groundDark;
  ctx.fillRect(0, WORLD.groundY + 34, 560, 6);
  ctx.fillRect(720, WORLD.groundY + 34, WORLD.width - 720, 6);
  // Red line for the Demolish challenge.
  ctx.strokeStyle = 'rgba(239,83,80,0.8)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(880, 620); ctx.lineTo(WORLD.width, 620); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(239,83,80,0.95)';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('DEMOLISH LINE', 890, 612);
}

function drawFlag(ctx, x, y, label) {
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 64); ctx.stroke();
  ctx.fillStyle = PALETTE.flag;
  ctx.beginPath(); ctx.moveTo(x, y - 64); ctx.lineTo(x + 44, y - 50); ctx.lineTo(x, y - 36); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(label, x - 8, y + 18);
}

function drawStick(ctx, s) {
  if (s.broken) return;
  const { a, b } = s;
  ctx.lineCap = 'round';
  if (s.kind === 'beam') {
    ctx.strokeStyle = PALETTE.wood;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = PALETTE.woodLight;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 2); ctx.lineTo(b.x, b.y - 2); ctx.stroke();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath(); ctx.arc(a.x, a.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
  } else if (s.kind === 'brace') {
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  } else if (s.kind === 'rope') {
    ctx.strokeStyle = PALETTE.rope;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  } else if (s.kind === 'spring') {
    ctx.strokeStyle = PALETTE.balloonBlue;
    ctx.lineWidth = 4;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 10;
    const ny = (dx / len) * 10;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x + dx * 0.25 + nx, a.y + dy * 0.25 + ny);
    ctx.lineTo(a.x + dx * 0.5 - nx, a.y + dy * 0.5 - ny);
    ctx.lineTo(a.x + dx * 0.75 + nx, a.y + dy * 0.75 + ny);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  } else if (s.kind === 'spoke' || s.kind === 'rim' || s.kind === 'axle') {
    ctx.strokeStyle = s.kind === 'axle' ? '#37474f' : PALETTE.metalDark;
    ctx.lineWidth = s.kind === 'axle' ? 6 : 4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  const { p, r } = ball;
  const grad = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.2, p.x, p.y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, ball.color);
  grad.addColorStop(1, '#1a1a1a');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (ball.balloon) {
    ctx.strokeStyle = PALETTE.rope;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + r); ctx.lineTo(p.x, p.y + r + 26); ctx.stroke();
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(p.x - 6, p.y + r + 26, 12, 10);
  }
}

function drawBox(ctx, part) {
  const pts = part.points;
  if (pts.length < 4) return;
  ctx.fillStyle = part.color || '#ffb300';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y); ctx.stroke();
}

function drawWheel(ctx, part) {
  if (!part.hub) return;
  ctx.fillStyle = PALETTE.rubber;
  ctx.beginPath(); ctx.arc(part.hub.x, part.hub.y, part.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.metal;
  ctx.beginPath(); ctx.arc(part.hub.x, part.hub.y, part.r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.arc(part.hub.x, part.hub.y, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawWorld(ctx, game, preview) {
  const w = game.world;
  const sx = (Math.random() - 0.5) * w.shake;
  const sy = (Math.random() - 0.5) * w.shake;
  ctx.save();
  ctx.translate(sx, sy);
  drawSky(ctx, w.time);
  drawHills(ctx);
  drawGround(ctx);
  drawFlag(ctx, 1130, WORLD.groundY, 'FLAG');
  drawFlag(ctx, 60, WORLD.groundY, 'START');
  for (const s of w.sticks) drawStick(ctx, s);
  for (const part of game.parts) {
    if (part.kind === 'box') drawBox(ctx, part);
    if (part.kind === 'wheel') drawWheel(ctx, part);
  }
  for (const b of w.balls) drawBall(ctx, b);
  // Explosion flashes.
  for (const e of w.explosions) {
    ctx.fillStyle = `rgba(255, 160, 0, ${e.life * 0.7})`;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (1.2 - e.life * 0.4), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255, 240, 120, ${e.life})`;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.5 * e.life + 8, 0, Math.PI * 2); ctx.fill();
  }
  // Placement preview: a dashed line for plank/rope/spring drags.
  if (preview && preview.active) {
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(preview.x1, preview.y1); ctx.lineTo(preview.x2, preview.y2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(preview.x1, preview.y1, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(preview.x2, preview.y2, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
