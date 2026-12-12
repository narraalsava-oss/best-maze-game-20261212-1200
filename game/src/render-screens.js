// render-screens.js — title, garden select, pause and the finish card.
// Every overlay sits on top of the live garden (never a blank screen), so
// even the finish screenshot still shows the maze, the traced golden route,
// the minimap and the counted run behind the card.

import { MAZE_BOX, roundRect } from './render-garden.js';
import { GOLD, GARDENS } from './levels.js';
import { formatClock, wrapText } from './render-panel.js';

export function screenButtons(state) {
  if (state.screen === 'title') {
    return [
      { id: 'play', label: '▶  Enter the garden', x: 308, y: 448, w: 300, h: 56 },
      { id: 'gardens', label: 'Twelve gardens', x: 308, y: 518, w: 300, h: 48 },
    ];
  }
  if (state.screen === 'finish') {
    return [
      { id: 'next', label: state.gardenIndex < GARDENS.length - 1 ? 'Next garden  →' : 'Play again', x: 308, y: 492, w: 300, h: 52 },
      { id: 'gardens', label: 'All gardens', x: 308, y: 556, w: 300, h: 44 },
    ];
  }
  if (state.screen === 'failed') {
    return [{ id: 'retry', label: 'Try this garden again', x: 308, y: 500, w: 300, h: 54 }];
  }
  if (state.screen === 'pause') {
    return [
      { id: 'resume', label: 'Keep walking', x: 308, y: 440, w: 300, h: 52 },
      { id: 'gardens', label: 'All gardens', x: 308, y: 506, w: 300, h: 46 },
    ];
  }
  return [];
}

function card(ctx, palette, w = 560, h = 470) {
  const x = MAZE_BOX.x + (MAZE_BOX.w - w) / 2;
  const y = MAZE_BOX.y + (MAZE_BOX.h - h) / 2;
  ctx.fillStyle = 'rgba(24,38,30,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = palette.panel;
  ctx.strokeStyle = palette.hedgeDark;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill(); ctx.stroke();
  return { x, y, w, h };
}

function buttons(ctx, state, palette) {
  for (const b of screenButtons(state)) {
    ctx.fillStyle = palette.hedge;
    roundRect(ctx, b.x, b.y, b.w, b.h, 13);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 7);
  }
  ctx.textAlign = 'left';
}

export function starsFor(state) {
  let stars = 1;
  if (state.elapsed <= state.world.parSeconds) stars++;
  if (state.steps <= Math.round(state.world.parSteps * 1.25)) stars++;
  return stars;
}

function drawTitle(ctx, state, palette) {
  const c = card(ctx, palette, 620, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.ink;
  ctx.font = '900 84px Georgia, serif';
  ctx.fillText('SESAT', 458, c.y + 104);
  ctx.fillStyle = palette.accent;
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('T H E   T H R E A D   G A R D E N', 458, c.y + 140);
  ctx.fillStyle = palette.ink;
  ctx.font = '500 18px system-ui, sans-serif';
  wrapText(ctx, 'You are the courier of the golden thread. Cross twelve hedge mazes, '
    + 'fetch brass keys from dead ends, throw sluice levers, slip through orchid rings '
    + 'and outrun the wardens — to the gold gate, against the clock.',
  458 - 250, c.y + 182, 500, 25, 4);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows or click to walk · T thread (+5s) · Space chalk', 458, c.y + 316);
  ctx.fillText('Every wrong turn costs time. Dead ends pay in gems.', 458, c.y + 342);
  ctx.textAlign = 'left';
  buttons(ctx, state, palette);
}

function drawGardens(ctx, state, palette) {
  const c = card(ctx, palette, 760, 560);
  ctx.fillStyle = palette.ink;
  ctx.font = '900 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Twelve gardens, morning to night', 458, c.y + 56);
  ctx.textAlign = 'left';
  GARDENS.forEach((garden, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = c.x + 36 + col * 236;
    const y = c.y + 84 + row * 112;
    const unlocked = i <= state.unlocked;
    ctx.fillStyle = unlocked ? garden.palette.floor : '#e3ded2';
    ctx.strokeStyle = i === state.gardenIndex ? GOLD : palette.hedgeDark;
    ctx.lineWidth = i === state.gardenIndex ? 4 : 2;
    roundRect(ctx, x, y, 220, 98, 13);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = garden.palette.hedge;
    roundRect(ctx, x + 12, y + 12, 34, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 29, y + 36);
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.ink;
    ctx.font = '800 15px system-ui, sans-serif';
    wrapText(ctx, unlocked ? garden.name : 'Locked garden', x + 56, y + 28, 156, 18, 2);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.globalAlpha = 0.8;
    const best = state.bestTimes[i];
    ctx.fillText(unlocked
      ? `${garden.cols}×${garden.rows} · ${garden.wardens} wardens${best ? ' · best ' + formatClock(best) : ''}`
      : 'Finish the garden before', x + 14, y + 80);
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = palette.ink;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a garden, or press Esc to go back', 458, c.y + 544);
  ctx.textAlign = 'left';
}

export function gardenCardAt(state, mx, my) {
  if (state.screen !== 'gardens') return -1;
  const w = 760;
  const h = 560;
  const cx = MAZE_BOX.x + (MAZE_BOX.w - w) / 2;
  const cy = MAZE_BOX.y + (MAZE_BOX.h - h) / 2;
  for (let i = 0; i < GARDENS.length; i++) {
    const x = cx + 36 + (i % 3) * 236;
    const y = cy + 84 + Math.floor(i / 3) * 112;
    if (mx >= x && mx <= x + 220 && my >= y && my <= y + 98 && i <= state.unlocked) return i;
  }
  return -1;
}

function drawFinish(ctx, state, palette) {
  const c = card(ctx, palette, 560, 520);
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.ink;
  ctx.font = '900 42px Georgia, serif';
  ctx.fillText('Through the gold gate!', 458, c.y + 68);
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText(`${state.garden.name} · garden ${state.gardenIndex + 1} of ${GARDENS.length}`, 458, c.y + 98);
  const stars = starsFor(state);
  ctx.font = '64px system-ui, sans-serif';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < stars ? GOLD : '#d8d2c2';
    ctx.fillText('★', 458 + (i - 1) * 76, c.y + 176);
  }
  ctx.fillStyle = palette.ink;
  ctx.font = '800 21px ui-monospace, monospace';
  const rows = [
    ['Time', `${formatClock(state.elapsed)}  (par ${formatClock(state.world.parSeconds)})`],
    ['Steps', `${state.steps}  (par ${state.world.parSteps})`],
    ['Gems', `${state.gemsCollected} of ${state.world.gems.length}`],
    ['Thread pulls', String(state.threadPulls)],
    ['Map explored', `${Math.round((state.explored.size / (state.world.maze.cols * state.world.maze.rows)) * 100)}%`],
    ['Score', String(state.score)],
  ];
  rows.forEach(([label, value], i) => {
    ctx.textAlign = 'left';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.globalAlpha = 0.75;
    ctx.fillText(label, c.x + 90, c.y + 218 + i * 31);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'right';
    ctx.font = '800 19px ui-monospace, monospace';
    ctx.fillText(value, c.x + c.w - 90, c.y + 218 + i * 31);
  });
  ctx.textAlign = 'left';
  buttons(ctx, state, palette);
}

function drawSimple(ctx, state, palette, title, lines) {
  const c = card(ctx, palette, 560, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.ink;
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText(title, 458, c.y + 92);
  ctx.font = '500 18px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 458, c.y + 142 + i * 28));
  ctx.textAlign = 'left';
  buttons(ctx, state, palette);
}

export function drawScreens(ctx, state) {
  const palette = state.garden.palette;
  if (state.screen === 'title') drawTitle(ctx, state, palette);
  else if (state.screen === 'gardens') drawGardens(ctx, state, palette);
  else if (state.screen === 'finish') drawFinish(ctx, state, palette);
  else if (state.screen === 'pause') {
    drawSimple(ctx, state, palette, 'Paused in the hedge', [
      `${state.garden.name} · ${formatClock(state.elapsed)} · ${state.steps} steps`,
      'The wardens wait with you. The clock does not run.',
    ]);
  } else if (state.screen === 'failed') {
    drawSimple(ctx, state, palette, 'The wardens keep the thread', [
      'Three catches, and the garden closes for today.',
      `${formatClock(state.elapsed)} · ${state.steps} steps · ${state.gemsCollected} gems`,
      'Chalk the junctions. Pull the thread sooner.',
    ]);
  }
}
