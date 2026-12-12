// input.js — keyboard and mouse, translated into game actions.
// Movement keys are buffered: a turn pressed a little early still happens
// at the next junction, which is what makes corridor movement feel like it
// answers at once. Clicking a corridor asks for the BFS route there.

import { DIRS } from './pathfinding.js';
import { MAZE_BOX, mazeGeometry } from './render-garden.js';
import { panelButtons } from './render-panel.js';
import { gardenCardAt, screenButtons } from './render-screens.js';

const KEY_DIRS = {
  ArrowNorth: 0, KeyW: 0, ArrowUp: 0,
  ArrowEast: 1, KeyD: 1, ArrowRight: 1,
  ArrowSouth: 2, KeyS: 2, ArrowDown: 2,
  ArrowWest: 3, KeyA: 3, ArrowLeft: 3,
};

export function attachInput(canvas, state, actions) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code in KEY_DIRS) {
      actions.queueDirection(DIRS[KEY_DIRS[event.code]]);
      return;
    }
    switch (event.code) {
      case 'KeyT': actions.thread(); break;
      case 'Space': actions.chalk(); break;
      case 'KeyE': actions.lever(); break;
      case 'KeyP': actions.pause(); break;
      case 'KeyR': actions.restart(); break;
      case 'KeyM': actions.mute(); break;
      case 'Enter': actions.confirm(); break;
      case 'Escape': actions.back(); break;
      default: break;
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((event.clientX - rect.left) / rect.width) * 1280;
    const my = ((event.clientY - rect.top) / rect.height) * 720;
    for (const button of [...screenButtons(state), ...panelButtons()]) {
      if (mx >= button.x && mx <= button.x + button.w
        && my >= button.y && my <= button.y + button.h) {
        actions.button(button.id);
        return;
      }
    }
    const garden = gardenCardAt(state, mx, my);
    if (garden >= 0) { actions.chooseGarden(garden); return; }
    if (state.screen === 'play'
      && mx >= MAZE_BOX.x && mx <= MAZE_BOX.x + MAZE_BOX.w
      && my >= MAZE_BOX.y && my <= MAZE_BOX.y + MAZE_BOX.h) {
      const geo = mazeGeometry(state.world.maze);
      const cx = Math.floor((mx - geo.ox) / geo.cell);
      const cy = Math.floor((my - geo.oy) / geo.cell);
      if (cx >= 0 && cy >= 0 && cx < state.world.maze.cols && cy < state.world.maze.rows) {
        actions.walkTo(cx, cy);
      }
    }
  });
}
