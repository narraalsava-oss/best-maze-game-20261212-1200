// render-panel.js — the right-hand panel: title, objective, the timed and
// counted run (clock, steps, gems, hearts), and the minimap that fills in
// as the courier explores. Only explored corridors are inked on the map;
// the gold exit star and the courier dot are always marked, so the way out
// is worth finding and never lost. Buttons here are real mouse targets.

import { PANEL_BOX, roundRect } from './render-garden.js';
import { GOLD, GOLD_DARK, GARDENS } from './levels.js';
import { nextObjective } from './tools-thread-chalk.js';

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export function panelButtons() {
  const x = PANEL_BOX.x + 18;
  const y = PANEL_BOX.y + 512;
  return [
    { id: 'thread', label: 'Pull thread  T', x, y, w: 148, h: 40 },
    { id: 'chalk', label: 'Chalk  Space', x: x + 160, y, w: 148, h: 40 },
    { id: 'pause', label: 'Pause  P', x, y: y + 50, w: 148, h: 40 },
    { id: 'restart', label: 'Restart  R', x: x + 160, y: y + 50, w: 148, h: 40 },
  ];
}

function drawMinimap(ctx, state, palette) {
  const { maze, exit } = state.world;
  const box = { x: PANEL_BOX.x + 18, y: PANEL_BOX.y + 282, w: 308, h: 182 };
  ctx.fillStyle = '#fffdf4';
  ctx.strokeStyle = palette.hedgeDark;
  ctx.lineWidth = 2;
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill(); ctx.stroke();
  const cell = Math.min((box.w - 20) / maze.cols, (box.h - 20) / maze.rows);
  const ox = box.x + (box.w - cell * maze.cols) / 2;
  const oy = box.y + (box.h - cell * maze.rows) / 2;
  ctx.fillStyle = palette.floorDim;
  ctx.fillRect(ox, oy, cell * maze.cols, cell * maze.rows);
  // Explored corridors ink in; unexplored garden stays blank paper.
  for (const key of state.explored) {
    const [x, y] = key.split(',').map(Number);
    ctx.fillStyle = palette.leaf;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = palette.hedgeDark;
  ctx.lineWidth = Math.max(1, cell * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const key of state.explored) {
    const [x, y] = key.split(',').map(Number);
    const walls = maze.cells[y * maze.cols + x].walls;
    const x0 = ox + x * cell;
    const y0 = oy + y * cell;
    if (walls & 1) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + cell, y0); }
    if (walls & 8) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + cell); }
    if (walls & 2) { ctx.moveTo(x0 + cell, y0); ctx.lineTo(x0 + cell, y0 + cell); }
    if (walls & 4) { ctx.moveTo(x0, y0 + cell); ctx.lineTo(x0 + cell, y0 + cell); }
  }
  ctx.stroke();
  for (const key of state.world.keys) {
    if (key.taken || !state.explored.has(key.x + ',' + key.y)) continue;
    ctx.fillStyle = GOLD_DARK;
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(3, cell * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }
  // Exit star, always marked.
  const ex = ox + (exit.x + 0.5) * cell;
  const ey = oy + (exit.y + 0.5) * cell;
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = GOLD_DARK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? cell * 0.34 : cell * 0.72;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = ex + Math.cos(a) * r;
    const py = ey + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Courier dot with a white ring.
  const px = ox + (state.player.px + 0.5) * cell;
  const py = oy + (state.player.py + 0.5) * cell;
  ctx.fillStyle = palette.accent;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(4.5, cell * 0.42), 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const pct = Math.round((state.explored.size / (maze.cols * maze.rows)) * 100);
  ctx.fillText(`MAP ${pct}% EXPLORED`, box.x + 2, box.y - 8);
}

export function drawPanel(ctx, state) {
  const palette = state.garden.palette;
  ctx.fillStyle = palette.panel;
  ctx.strokeStyle = palette.hedgeDark;
  ctx.lineWidth = 2.5;
  roundRect(ctx, PANEL_BOX.x, PANEL_BOX.y, PANEL_BOX.w, PANEL_BOX.h, 18);
  ctx.fill(); ctx.stroke();
  const x = PANEL_BOX.x + 20;
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.ink;
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('SESAT', x, PANEL_BOX.y + 52);
  ctx.fillStyle = palette.accent;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('THE THREAD GARDEN', x + 2, PANEL_BOX.y + 76);
  ctx.fillStyle = palette.ink;
  ctx.font = '800 16.5px system-ui, sans-serif';
  ctx.fillText(`Garden ${state.gardenIndex + 1}/${GARDENS.length} — ${state.garden.name}`, x, PANEL_BOX.y + 108);
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.globalAlpha = 0.82;
  wrapText(ctx, state.garden.note, x, PANEL_BOX.y + 130, 304, 18, 2);
  ctx.globalAlpha = 1;

  // Objective banner.
  ctx.fillStyle = GOLD;
  roundRect(ctx, x, PANEL_BOX.y + 168, 304, 34, 9);
  ctx.fill();
  ctx.fillStyle = '#4a3205';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('★ ' + nextObjective(state).label, x + 12, PANEL_BOX.y + 190);

  // The timed, counted run.
  ctx.fillStyle = palette.ink;
  ctx.font = '900 40px ui-monospace, monospace';
  ctx.fillText(formatClock(state.elapsed), x, PANEL_BOX.y + 242);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`par ${formatClock(state.world.parSeconds)}`, x + 128, PANEL_BOX.y + 242);
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(`${state.steps} steps`, x + 208, PANEL_BOX.y + 242);

  drawMinimap(ctx, state, palette);

  // Gems, keys, hearts.
  const rowY = PANEL_BOX.y + 492;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#0f6b5e';
  ctx.fillText(`◆ ${state.gemsCollected}/${state.world.gems.length}`, x, rowY);
  ctx.fillStyle = GOLD_DARK;
  const keyText = state.keysHeld.length
    ? 'Key: ' + state.keysHeld.map(() => 'brass').join(' + ')
    : 'Key: none';
  ctx.fillText(keyText, x + 92, rowY);
  ctx.fillStyle = '#c0392b';
  ctx.textAlign = 'right';
  ctx.fillText('♥'.repeat(Math.max(0, state.hearts)) + '♡'.repeat(Math.max(0, 3 - state.hearts)),
    PANEL_BOX.x + PANEL_BOX.w - 20, rowY);
  ctx.textAlign = 'left';

  for (const button of panelButtons()) {
    const cooling = button.id === 'thread' && state.threadCooldown > 0;
    ctx.fillStyle = cooling ? '#e8e2d2' : palette.hedge;
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.fillStyle = cooling ? '#8a8272' : '#ffffff';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cooling ? `Thread ${Math.ceil(state.threadCooldown)}s` : button.label,
      button.x + button.w / 2, button.y + 26);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = palette.ink;
  ctx.globalAlpha = 0.75;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · click a corridor to walk', x, PANEL_BOX.y + 636);
  ctx.fillText('E lever · M mute · Esc gardens', x, PANEL_BOX.y + 656);
  ctx.globalAlpha = 1;

  if (state.flashTimer > 0) {
    ctx.fillStyle = 'rgba(35,50,40,0.92)';
    const w = Math.min(820, 24 + state.flash.length * 8.4);
    roundRect(ctx, 24 + (868 - w) / 2, 648, w, 40, 12);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.flash, 24 + 868 / 2, 674);
    ctx.textAlign = 'left';
  }
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}
