// shots.js — deterministic staged scenes for the entry screenshots.
// Each scene is a real run state (same generator, same rules), walked to a
// chosen moment: mid-run with the thread pulled, deep in the dusk garden
// with sluices and wardens, the finish card over the traced route, and the
// night garden. ?shot=cover|deep|finish|night&seed=N renders one scene and
// sets window.__shotReady when it is on screen.

import { bfsPath } from './pathfinding.js';
import { blockedEdgesFor } from './wardens.js';

function exploreAround(state, cx, cy, radius = 2) {
  const { maze } = state.world;
  for (let y = Math.max(0, cy - radius); y <= Math.min(maze.rows - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(maze.cols - 1, cx + radius); x++) {
      state.explored.add(x + ',' + y);
    }
  }
}

function walkTrailTo(state, fraction) {
  const solution = state.world.solution;
  const at = Math.max(1, Math.min(solution.length - 1, Math.floor(solution.length * fraction)));
  state.trail = solution.slice(0, at + 1);
  const here = solution[at];
  state.player.cx = here.x;
  state.player.cy = here.y;
  state.player.px = here.x;
  state.player.py = here.y;
  state.player.fromX = here.x;
  state.player.fromY = here.y;
  state.player.t = 1;
  const next = solution[Math.min(at + 1, solution.length - 1)];
  state.player.faceX = Math.sign(next.x - here.x);
  state.player.faceY = Math.sign(next.y - here.y);
  for (const cell of state.trail) exploreAround(state, cell.x, cell.y, 2);
  state.steps = at + Math.round(at * 0.35);
  return at;
}

function placeWardenNear(state, solutionIndex, hunting = true) {
  const solution = state.world.solution;
  const cell = solution[Math.max(0, Math.min(solution.length - 1, solutionIndex))];
  return cell;
}

export function stageShot(state, name, startGarden) {
  if (name === 'cover') {
    startGarden(3, state.seed);
    const at = walkTrailTo(state, 0.46);
    state.world.keys.forEach((k) => { k.taken = true; });
    state.keysHeld = [0];
    state.world.gems.slice(0, 3).forEach((g) => { g.taken = true; });
    state.gemsCollected = 3;
    state.elapsed = 38;
    state.chalk = new Set([state.trail[4], state.trail[Math.floor(at / 2)]]
      .map((c) => c.x + ',' + c.y));
    const door = state.world.doors[0];
    state.threadPath = bfsPath(state.world.maze, state.player.cx, state.player.cy,
      door.x, door.y, blockedEdgesFor(state));
    state.threadTimer = 4.5;
    state.threadPulls = 1;
    const wardenCell = placeWardenNear(state, at + 9);
    if (state.world.wardens[0]) {
      Object.assign(state.world.wardens[0], {
        x: wardenCell.x, y: wardenCell.y, px: wardenCell.x, py: wardenCell.y,
        fromX: wardenCell.x, fromY: wardenCell.y, t: 1, hunting: true,
      });
      exploreAround(state, wardenCell.x, wardenCell.y, 2);
    }
    state.flash = 'Brass key in hand — the door is on the gold thread';
    state.flashTimer = 3;
  } else if (name === 'deep') {
    startGarden(7, state.seed);
    const at = walkTrailTo(state, 0.58);
    if (state.world.doors[0]) state.world.doors[0].open = true;
    if (state.world.keys[0]) state.world.keys[0].taken = true;
    state.keysHeld = [0];
    state.sluiceTealClosed = false;
    state.world.gems.slice(0, 5).forEach((g) => { g.taken = true; });
    state.gemsCollected = 5;
    state.elapsed = 64;
    state.hearts = 2;
    state.chalk = new Set([state.trail[6], state.trail[Math.floor(at / 3)],
      state.trail[Math.floor((at * 2) / 3)]].map((c) => c.x + ',' + c.y));
    state.world.wardens.forEach((warden, i) => {
      const cell = placeWardenNear(state, at + (i === 0 ? 7 : -14));
      Object.assign(warden, {
        x: cell.x, y: cell.y, px: cell.x, py: cell.y,
        fromX: cell.x, fromY: cell.y, t: 1, hunting: i === 0,
      });
      exploreAround(state, cell.x, cell.y, 2);
    });
    const key = state.world.keys.find((k) => !k.taken);
    if (key) exploreAround(state, key.x, key.y, 2);
    state.flash = 'Sluice thrown: plum gates shut, teal gates open';
    state.flashTimer = 3;
  } else if (name === 'finish') {
    startGarden(5, state.seed);
    walkTrailTo(state, 1);
    state.world.doors.forEach((d) => { d.open = true; });
    state.world.keys.forEach((k) => { k.taken = true; });
    state.world.gems.slice(0, 7).forEach((g) => { g.taken = true; });
    state.gemsCollected = 7;
    state.elapsed = Math.max(40, state.world.parSeconds - 18);
    state.steps = Math.round(state.world.parSteps * 1.12);
    state.threadPulls = 1;
    state.score = 2840;
    state.screen = 'finish';
  } else if (name === 'night') {
    startGarden(10, state.seed);
    const at = walkTrailTo(state, 0.4);
    if (state.world.doors[0]) state.world.doors[0].open = true;
    if (state.world.keys[0]) state.world.keys[0].taken = true;
    state.keysHeld = [0];
    state.world.gems.slice(0, 6).forEach((g) => { g.taken = true; });
    state.gemsCollected = 6;
    state.elapsed = 71;
    state.chalk = new Set([state.trail[5], state.trail[Math.floor(at / 2)],
      state.trail[at - 3]].map((c) => c.x + ',' + c.y));
    state.world.wardens.forEach((warden, i) => {
      const cell = placeWardenNear(state, at + [8, -11, 22][i % 3]);
      Object.assign(warden, {
        x: cell.x, y: cell.y, px: cell.x, py: cell.y,
        fromX: cell.x, fromY: cell.y, t: 1, hunting: i === 0,
      });
      exploreAround(state, cell.x, cell.y, 2);
    });
    state.flash = 'Three wardens share the night garden';
    state.flashTimer = 3;
  }
  state.screen = name === 'finish' ? 'finish' : 'play';
  window.__shotReady = true;
}
