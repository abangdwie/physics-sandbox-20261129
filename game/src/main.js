// Tumbleforge bootstrap — wires the canvas, toolbar, challenge list, HUD and
// game loop together. Runs as an ES module from index.html, offline, with no
// build step and no network request.
import { TOOLS, PRESETS, PALETTE } from './config.js';
import { createGame, addPreset, clearWorld, setMessage, tick, gameStats } from './world.js';
import { drawWorld } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot, shotFromQuery } from './shots.js';

window.TUMBLEFORGE_TOOLS = TOOLS;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const game = createGame();
const audio = createAudio();
const input = createInput(game, canvas);
let lastBreaks = 0;
let lastScore = 0;

game.setTool = (toolId) => {
  game.tool = toolId;
  document.querySelectorAll('#toolbar button[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === toolId);
  });
  const tool = TOOLS.find((t) => t.id === toolId);
  if (tool) setMessage(game, `${tool.label}: ${tool.hint}`);
  audio.play('click');
};

function buildToolbar() {
  const bar = document.getElementById('toolbar');
  for (const tool of TOOLS) {
    const b = document.createElement('button');
    b.dataset.tool = tool.id;
    b.title = `${tool.label} [${tool.key}] — ${tool.hint}`;
    b.innerHTML = `<span class="swatch" style="background:${tool.color}"></span>${tool.label}<kbd>${tool.key}</kbd>`;
    b.addEventListener('click', () => game.setTool(tool.id));
    bar.appendChild(b);
  }
  const play = document.createElement('button');
  play.id = 'play-btn';
  play.textContent = '⏸ Pause';
  play.addEventListener('click', () => {
    game.world.paused = !game.world.paused;
    play.textContent = game.world.paused ? '▶ Play' : '⏸ Pause';
  });
  bar.appendChild(play);
}

function buildPresets() {
  const bar = document.getElementById('presets');
  for (const preset of PRESETS) {
    const b = document.createElement('button');
    b.textContent = `+ ${preset.label}`;
    b.title = preset.hint;
    b.addEventListener('click', () => {
      addPreset(game, preset.id);
      audio.play('pop');
      setMessage(game, `${preset.label} spawned — now break it or build on it!`);
    });
    bar.appendChild(b);
  }
  const clear = document.createElement('button');
  clear.textContent = '🗑 Clear';
  clear.addEventListener('click', () => clearWorld(game));
  bar.appendChild(clear);
}

function renderChallenges() {
  const list = document.getElementById('challenge-list');
  list.innerHTML = '';
  for (const c of game.challenges) {
    const li = document.createElement('li');
    li.className = c.done ? 'done' : '';
    li.innerHTML = `<strong>${c.done ? '★' : '☆'} ${c.title}</strong><span>${c.text}</span>`;
    list.appendChild(li);
  }
}

function renderHud() {
  const s = gameStats(game);
  document.getElementById('stat-parts').textContent = String(s.parts);
  document.getElementById('stat-score').textContent = String(s.score);
  document.getElementById('stat-stars').textContent = `${s.stars}/3 ★`;
  document.getElementById('stat-broken').textContent = String(s.broken);
  document.getElementById('stat-time').textContent = `${Math.floor(s.time / 60)}:${String(s.time % 60).padStart(2, '0')}`;
  const msg = document.getElementById('message');
  if (Date.now() < game.messageUntil) {
    msg.textContent = game.message;
    msg.style.opacity = '1';
  } else {
    msg.style.opacity = '0.55';
  }
  document.getElementById('challenge-list').querySelectorAll('li').forEach((li, i) => {
    li.classList.toggle('done', !!game.challenges[i].done);
  });
}

function loop() {
  if (game.resetRequested) {
    game.resetRequested = false;
    clearWorld(game);
    addPreset(game, 'tower');
    addPreset(game, 'rover');
  }
  tick(game);
  drawWorld(ctx, game, input.preview);
  renderHud();
  const breaks = game.world.stats.breaks;
  if (breaks > lastBreaks) { audio.play('snap'); lastBreaks = breaks; }
  if (game.score > lastScore) { audio.play('fanfare'); lastScore = game.score; }
  requestAnimationFrame(loop);
}

buildToolbar();
buildPresets();
renderChallenges();
game.setTool('drag');

// Screenshot mode: ?shot=cover|flight|bridge|demolish stages a fixed scene
// from the game's own parts and freezes it, so screenshots are real renders.
// The staged scene is the ONLY content in shot mode: the fresh-player boot
// presets below must not run here, or two towers would spawn on the same
// spot and shove each other apart.
const shot = shotFromQuery();
if (shot) {
  document.body.classList.add('shot-mode');
  stageShot(game, shot);
  drawWorld(ctx, game, null);
  renderHud();
  document.title = `Tumbleforge — ${shot}`;
} else {
  // A fresh player starts with something to break: a tower and a rover.
  addPreset(game, 'tower');
  addPreset(game, 'rover');
  setMessage(game, 'Welcome to Tumbleforge! Drag planks, spawn a rover, press Space to pause.');
  requestAnimationFrame(loop);
}
