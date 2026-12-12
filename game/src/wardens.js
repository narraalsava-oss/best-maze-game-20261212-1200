// wardens.js — the hedge guardians that give a wrong turn its price.
// A warden patrols between dead ends until the courier comes within nine
// steps, then it hunts by breadth-first search — it always knows the
// shortest corridor, but it walks slower than the courier runs, so a clean
// route outruns it and a panicked dead end does not. Sluice gates and
// locked doors block wardens exactly as they block the player; orchid
// rings are beneath their dignity and they never use them.

import { bfsDistances, bfsPath, openNeighbours } from './pathfinding.js';

export const WARDEN_SENSE = 9;
const STEP_SECONDS = 0.30;

export function blockedEdgesFor(state) {
  const blocked = new Set();
  for (const door of state.world.doors) if (!door.open) blocked.add(door.edge);
  for (const gate of state.world.gates) {
    const closed = (gate.group === 'teal') === state.sluiceTealClosed;
    if (closed) blocked.add(gate.edge);
  }
  return blocked;
}

function chooseTarget(state, warden) {
  const { maze } = state.world;
  const blocked = blockedEdgesFor(state);
  const dist = bfsDistances(maze, warden.x, warden.y, blocked);
  const toPlayer = dist[state.player.cy * maze.cols + state.player.cx];
  warden.hunting = toPlayer >= 0 && toPlayer <= WARDEN_SENSE;
  if (warden.hunting) {
    const path = bfsPath(maze, warden.x, warden.y, state.player.cx, state.player.cy, blocked);
    return path.length > 1 ? path[1] : null;
  }
  if (!warden.patrol || (warden.x === warden.patrol.x && warden.y === warden.patrol.y)) {
    const options = [];
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        if (openNeighbours(maze, x, y).length === 1 && dist[y * maze.cols + x] > 6) {
          options.push({ x, y });
        }
      }
    }
    warden.patrol = options.length
      ? options[Math.floor(Math.random() * options.length)]
      : { x: warden.x, y: warden.y };
  }
  const path = bfsPath(maze, warden.x, warden.y, warden.patrol.x, warden.patrol.y, blocked);
  return path.length > 1 ? path[1] : null;
}

export function updateWardens(state, dt, onCatch) {
  for (const warden of state.world.wardens) {
    if (warden.t < 1) {
      warden.t = Math.min(1, warden.t + dt / STEP_SECONDS);
      warden.px = warden.fromX + (warden.x - warden.fromX) * warden.t;
      warden.py = warden.fromY + (warden.y - warden.fromY) * warden.t;
    } else {
      warden.wait -= dt;
      if (warden.wait <= 0) {
        const next = chooseTarget(state, warden);
        if (next) {
          warden.fromX = warden.x;
          warden.fromY = warden.y;
          warden.x = next.x;
          warden.y = next.y;
          warden.t = 0;
        }
        warden.wait = warden.hunting ? 0.02 : 0.16;
      }
    }
    const dx = warden.px - state.player.px;
    const dy = warden.py - state.player.py;
    if (state.invulnerable <= 0 && dx * dx + dy * dy < 0.22) onCatch(warden);
  }
}
