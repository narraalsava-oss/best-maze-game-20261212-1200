// main.js — SESAT, the Thread Garden: state, the run loop, and the rules
// that tie the pieces together. The courier crosses twelve procedural hedge
// mazes against the clock: fetch brass keys from dead ends, open the doors
// on the way out, throw sluice levers to trade which gates are shut, slip
// through orchid rings, chalk junctions, pull the golden thread when lost
// (it costs five seconds), and do not let a warden touch you three times.

import { GARDENS } from './levels.js';
import { hashSeed } from './random.js';
import { generateGarden } from './maze-generator.js';
import { DIRS, bfsPath, canWalk } from './pathfinding.js';
import { blockedEdgesFor, updateWardens } from './wardens.js';
import { markChalk, pullThread, throwLever } from './tools-thread-chalk.js';
import { drawGarden } from './render-garden.js';
import { drawPanel } from './render-panel.js';
import { drawScreens } from './render-screens.js';
import { attachInput } from './input.js';
import { isMuted, setMuted, sfx } from './audio-synth.js';
import { stageShot } from './shots.js';

const STEP_SECONDS = 0.115;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const state = {
  screen: 'title',
  gardenIndex: 0,
  garden: GARDENS[0],
  seed: Number(params.get('seed')) || 20261212,
  world: null,
  player: null,
  explored: new Set(),
  trail: [],
  chalk: new Set(),
  keysHeld: [],
  gemsCollected: 0,
  hearts: 3,
  steps: 0,
  elapsed: 0,
  score: 0,
  time: 0,
  sluiceTealClosed: true,
  threadPath: [],
  threadTimer: 0,
  threadCooldown: 0,
  threadPulls: 0,
  invulnerable: 0,
  flash: '',
  flashTimer: 0,
  queuedDir: null,
  walkQueue: [],
  unlocked: Number(localStorage.getItem('sesat-unlocked') || 0),
  bestTimes: JSON.parse(localStorage.getItem('sesat-best') || '{}'),
};

function exploreAround(cx, cy) {
  const { maze } = state.world;
  for (let y = Math.max(0, cy - 2); y <= Math.min(maze.rows - 1, cy + 2); y++) {
    for (let x = Math.max(0, cx - 2); x <= Math.min(maze.cols - 1, cx + 2); x++) {
      state.explored.add(x + ',' + y);
    }
  }
}

function startGarden(index, seed = state.seed) {
  state.gardenIndex = index;
  state.garden = GARDENS[index];
  state.world = generateGarden(state.garden, hashSeed(`sesat-${index}-${seed}`));
  const { start } = state.world;
  state.player = {
    cx: start.x, cy: start.y, px: start.x, py: start.y,
    fromX: start.x, fromY: start.y, t: 1, dir: null, faceX: 1, faceY: 0,
  };
  state.explored = new Set();
  state.trail = [{ x: start.x, y: start.y }];
  state.chalk = new Set();
  state.keysHeld = [];
  state.gemsCollected = 0;
  state.hearts = 3;
  state.steps = 0;
  state.elapsed = 0;
  state.score = 0;
  state.sluiceTealClosed = true;
  state.threadPath = [];
  state.threadTimer = 0;
  state.threadCooldown = 0;
  state.threadPulls = 0;
  state.invulnerable = 0;
  state.flash = '';
  state.flashTimer = 0;
  state.queuedDir = null;
  state.walkQueue = [];
  exploreAround(start.x, start.y);
  state.screen = 'play';
}

function flash(text) {
  state.flash = text;
  state.flashTimer = 2.4;
}

function tryOpenDoor(dir) {
  const door = state.world.doors.find((d) => !d.open
    && ((d.x === state.player.cx && d.y === state.player.cy && d.dir === dir)
      || (d.x + d.dir.dx === state.player.cx && d.y + d.dir.dy === state.player.cy
        && d.dir.dx === -dir.dx && d.dir.dy === -dir.dy)));
  if (!door) return false;
  if (state.keysHeld.includes(door.id)) {
    door.open = true;
    state.keysHeld = state.keysHeld.filter((id) => id !== door.id);
    flash('The brass door swings open');
    sfx.door();
    return true;
  }
  flash('Locked. The brass key sleeps in a dead end');
  sfx.bump();
  return false;
}

function beginStep(dir) {
  const p = state.player;
  if (!canWalk(state.world.maze, p.cx, p.cy, dir, blockedEdgesFor(state))) {
    if (tryOpenDoor(dir) && canWalk(state.world.maze, p.cx, p.cy, dir, blockedEdgesFor(state))) {
      // fall through and walk through the opened door
    } else {
      sfx.bump();
      return false;
    }
  }
  p.fromX = p.cx;
  p.fromY = p.cy;
  p.cx += dir.dx;
  p.cy += dir.dy;
  p.dir = dir;
  p.faceX = dir.dx;
  p.faceY = dir.dy;
  p.t = 0;
  state.steps++;
  return true;
}

function arrive() {
  const p = state.player;
  p.px = p.cx;
  p.py = p.cy;
  exploreAround(p.cx, p.cy);
  const last = state.trail[state.trail.length - 1];
  if (!last || last.x !== p.cx || last.y !== p.cy) state.trail.push({ x: p.cx, y: p.cy });
  if (state.trail.length > 900) state.trail.splice(0, state.trail.length - 900);
  sfx.step();

  for (const gem of state.world.gems) {
    if (!gem.taken && gem.x === p.cx && gem.y === p.cy) {
      gem.taken = true;
      state.gemsCollected++;
      flash(`Gem ${state.gemsCollected} of ${state.world.gems.length} — dead ends pay`);
      sfx.gem();
    }
  }
  for (const key of state.world.keys) {
    if (!key.taken && key.x === p.cx && key.y === p.cy) {
      key.taken = true;
      state.keysHeld.push(key.id);
      flash('Brass key in hand — back to the locked door');
      sfx.key();
    }
  }
  for (const portal of state.world.portals) {
    const here = (portal.ax === p.cx && portal.ay === p.cy)
      ? { x: portal.bx, y: portal.by }
      : (portal.bx === p.cx && portal.by === p.cy) ? { x: portal.ax, y: portal.ay } : null;
    if (here && !state.portalCooldown) {
      p.cx = here.x; p.cy = here.y; p.px = here.x; p.py = here.y;
      p.fromX = here.x; p.fromY = here.y;
      state.portalCooldown = 1.2;
      state.walkQueue = [];
      exploreAround(here.x, here.y);
      state.trail.push({ x: here.x, y: here.y });
      flash('The orchid rings trade places');
      sfx.portal();
    }
  }
  for (const lever of state.world.levers) {
    if (lever.x === p.cx && lever.y === p.cy && !state.leverCooldown) {
      state.leverCooldown = 1.5;
      throwLever(state);
    }
  }
  if (p.cx === state.world.exit.x && p.cy === state.world.exit.y) finishRun();
}

function finishRun() {
  const timeBonus = Math.max(0, Math.round((state.world.parSeconds - state.elapsed) * 12));
  state.score = 1000 + state.gemsCollected * 150 + timeBonus
    + state.hearts * 200 - state.threadPulls * 100;
  state.screen = 'finish';
  state.unlocked = Math.max(state.unlocked, Math.min(GARDENS.length - 1, state.gardenIndex + 1));
  const best = state.bestTimes[state.gardenIndex];
  if (!best || state.elapsed < best) state.bestTimes[state.gardenIndex] = Math.round(state.elapsed);
  localStorage.setItem('sesat-unlocked', String(state.unlocked));
  localStorage.setItem('sesat-best', JSON.stringify(state.bestTimes));
  sfx.win();
}

function caught() {
  state.hearts--;
  sfx.caught();
  if (state.hearts <= 0) {
    state.screen = 'failed';
    return;
  }
  const { start } = state.world;
  Object.assign(state.player, {
    cx: start.x, cy: start.y, px: start.x, py: start.y,
    fromX: start.x, fromY: start.y, t: 1, dir: null,
  });
  state.walkQueue = [];
  state.invulnerable = 2.5;
  state.elapsed += 10;
  flash(`Caught! Back to the gate, +10s — ${state.hearts} hearts left`);
}

function update(dt) {
  state.time += dt;
  if (state.flashTimer > 0) state.flashTimer -= dt;
  if (state.screen !== 'play') return;
  state.elapsed += dt;
  state.threadCooldown = Math.max(0, state.threadCooldown - dt);
  state.threadTimer = Math.max(0, state.threadTimer - dt);
  state.invulnerable = Math.max(0, state.invulnerable - dt);
  state.portalCooldown = Math.max(0, (state.portalCooldown || 0) - dt);
  state.leverCooldown = Math.max(0, (state.leverCooldown || 0) - dt);

  const p = state.player;
  if (p.t < 1) {
    p.t = Math.min(1, p.t + dt / STEP_SECONDS);
    const ease = p.t;
    p.px = p.fromX + (p.cx - p.fromX) * ease;
    p.py = p.fromY + (p.cy - p.fromY) * ease;
    if (p.t >= 1) arrive();
  }
  if (state.screen === 'play' && p.t >= 1) {
    let moved = false;
    if (state.queuedDir) {
      moved = beginStep(state.queuedDir);
      if (moved) state.walkQueue = [];
      state.queuedDir = null;
    }
    if (!moved && state.walkQueue.length) {
      const next = state.walkQueue[0];
      const dir = DIRS.find((d) => p.cx + d.dx === next.x && p.cy + d.dy === next.y);
      if (dir && beginStep(dir)) state.walkQueue.shift();
      else state.walkQueue = [];
    }
    if (!moved && !state.walkQueue.length && p.dir) {
      // Keep gliding while a direction is held by re-queueing from keys:
      // beginStep only continues if the player is still holding it.
      if (state.heldDir === p.dir) beginStep(p.dir);
    }
  }
  updateWardens(state, dt, caught);
}

function render() {
  ctx.fillStyle = '#20382c';
  ctx.fillRect(0, 0, 1280, 720);
  drawGarden(ctx, state);
  drawPanel(ctx, state);
  drawScreens(ctx, state);
}

const actions = {
  queueDirection(dir) {
    if (state.screen !== 'play') return;
    state.heldDir = dir;
    state.queuedDir = dir;
    clearTimeout(actions._heldTimer);
    actions._heldTimer = setTimeout(() => { state.heldDir = null; }, 450);
  },
  thread() { pullThread(state); },
  chalk() { markChalk(state); },
  lever() {
    if (state.screen !== 'play') return;
    const near = state.world.levers.some((l) =>
      Math.abs(l.x - state.player.cx) + Math.abs(l.y - state.player.cy) <= 1);
    if (near) throwLever(state);
    else flash('No sluice lever within reach');
  },
  pause() {
    if (state.screen === 'play') state.screen = 'pause';
    else if (state.screen === 'pause') state.screen = 'play';
  },
  restart() { if (state.screen !== 'title') startGarden(state.gardenIndex); },
  mute() {
    setMuted(!isMuted());
    flash(isMuted() ? 'Sound off' : 'Sound on');
  },
  confirm() {
    if (state.screen === 'title') startGarden(state.gardenIndex);
    else if (state.screen === 'finish') actions.button('next');
    else if (state.screen === 'failed') startGarden(state.gardenIndex);
    else if (state.screen === 'pause') state.screen = 'play';
  },
  back() {
    if (state.screen === 'play' || state.screen === 'pause') state.screen = 'gardens';
    else if (state.screen === 'gardens') state.screen = 'title';
  },
  walkTo(cx, cy) {
    const path = bfsPath(state.world.maze, state.player.cx, state.player.cy, cx, cy,
      blockedEdgesFor(state));
    if (path.length > 1) {
      state.walkQueue = path.slice(1);
      sfx.click();
    } else flash('No open road there — a door or gate is shut');
  },
  chooseGarden(index) { startGarden(index); },
  button(id) {
    sfx.click();
    if (id === 'play') startGarden(state.gardenIndex);
    else if (id === 'gardens') state.screen = 'gardens';
    else if (id === 'next') {
      startGarden(state.gardenIndex < GARDENS.length - 1 ? state.gardenIndex + 1 : 0);
    } else if (id === 'retry') startGarden(state.gardenIndex);
    else if (id === 'resume') state.screen = 'play';
    else if (id === 'thread') pullThread(state);
    else if (id === 'chalk') markChalk(state);
    else if (id === 'pause') actions.pause();
    else if (id === 'restart') actions.restart();
  },
};

attachInput(canvas, state, actions);
startGarden(0);
state.screen = 'title';
if (params.get('shot')) stageShot(state, params.get('shot'), startGarden);

window.__game = { state, startGarden, actions };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
