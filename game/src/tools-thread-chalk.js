// tools-thread-chalk.js — the courier's kit, and what each tool costs.
// The golden thread (T) pulls the true shortest route to the next locked
// door's key or the exit into view for a few seconds, at +5 seconds on the
// clock: help that is never free. Chalk (Space) marks a junction so a
// explored dead end stays known. The sluice lever (E, or walk onto it)
// trades which colour of gate is shut, changing the shortest road.

import { bfsPath } from './pathfinding.js';
import { blockedEdgesFor } from './wardens.js';
import { sfx } from './audio-synth.js';

export function nextObjective(state) {
  const locked = state.world.doors.find((d) => !d.open);
  if (locked) {
    const key = state.world.keys.find((k) => k.id === locked.id && !k.taken);
    if (key && !state.keysHeld.includes(locked.id)) {
      return { x: key.x, y: key.y, label: 'Find the brass key' };
    }
    return { x: locked.x, y: locked.y, label: 'Open the brass door' };
  }
  return { x: state.world.exit.x, y: state.world.exit.y, label: 'Reach the gold gate' };
}

export function pullThread(state) {
  if (state.screen !== 'play' || state.threadCooldown > 0) return false;
  const goal = nextObjective(state);
  const path = bfsPath(
    state.world.maze, state.player.cx, state.player.cy, goal.x, goal.y,
    blockedEdgesFor(state),
  );
  if (path.length < 2) return false;
  state.threadPath = path;
  state.threadTimer = 4.5;
  state.threadCooldown = 8;
  state.elapsed += 5;
  state.threadPulls += 1;
  state.flash = 'Thread pulled: +5s on the clock';
  state.flashTimer = 2.2;
  sfx.thread();
  return true;
}

export function markChalk(state) {
  if (state.screen !== 'play') return false;
  const key = state.player.cx + ',' + state.player.cy;
  if (state.chalk.has(key)) {
    state.chalk.delete(key);
  } else {
    if (state.chalk.size >= 24) {
      state.flash = 'Chalk pouch empty — rub a mark out first';
      state.flashTimer = 2;
      return false;
    }
    state.chalk.add(key);
  }
  sfx.chalk();
  return true;
}

export function throwLever(state) {
  state.sluiceTealClosed = !state.sluiceTealClosed;
  state.flash = state.sluiceTealClosed
    ? 'Sluice thrown: teal gates shut, plum gates open'
    : 'Sluice thrown: plum gates shut, teal gates open';
  state.flashTimer = 2.4;
  sfx.lever();
}
