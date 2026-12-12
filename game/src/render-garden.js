// render-garden.js — draws the maze itself: hedge walls, corridors that
// brighten as they are explored, the golden thread trail, and every actor
// and tool in the garden. Flat vector shapes with a paper-garden palette;
// walls are thick rounded hedge strokes so corridors read instantly, even
// shrunk to a thumbnail, and the exit is always the one gold thing.

import { cellHash } from './random.js';
import { GOLD, GOLD_DARK } from './levels.js';

export const VIEW = { width: 1280, height: 720 };
export const MAZE_BOX = { x: 24, y: 24, w: 868, h: 672 };
export const PANEL_BOX = { x: 912, y: 24, w: 344, h: 672 };

export function mazeGeometry(maze) {
  const cell = Math.min(MAZE_BOX.w / maze.cols, MAZE_BOX.h / maze.rows);
  const w = cell * maze.cols;
  const h = cell * maze.rows;
  return {
    cell,
    ox: MAZE_BOX.x + (MAZE_BOX.w - w) / 2,
    oy: MAZE_BOX.y + (MAZE_BOX.h - h) / 2,
    w, h,
  };
}

export const cellCentre = (geo, x, y) => ({
  px: geo.ox + (x + 0.5) * geo.cell,
  py: geo.oy + (y + 0.5) * geo.cell,
});

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawFloors(ctx, state, geo, palette) {
  const { maze } = state.world;
  ctx.fillStyle = palette.sky;
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 18);
  ctx.fill();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const explored = state.explored.has(x + ',' + y);
      ctx.fillStyle = explored ? palette.floor : palette.floorDim;
      ctx.fillRect(geo.ox + x * geo.cell, geo.oy + y * geo.cell, geo.cell + 0.5, geo.cell + 0.5);
      if (explored && cellHash(x, y, 7) > 0.86) {
        const c = cellCentre(geo, x, y);
        ctx.fillStyle = palette.leaf;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(c.px + (cellHash(x, y, 8) - 0.5) * geo.cell * 0.5,
          c.py + (cellHash(x, y, 9) - 0.5) * geo.cell * 0.5, geo.cell * 0.07, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
}

function drawHedges(ctx, state, geo, palette) {
  const { maze } = state.world;
  const thick = Math.max(5, geo.cell * 0.30);
  ctx.lineCap = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? palette.hedgeDark : palette.hedge;
    ctx.lineWidth = pass === 0 ? thick + 3 : thick;
    ctx.beginPath();
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        const walls = maze.cells[y * maze.cols + x].walls;
        const x0 = geo.ox + x * geo.cell;
        const y0 = geo.oy + y * geo.cell;
        if (walls & 1) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + geo.cell, y0); }
        if (walls & 8) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + geo.cell); }
        if (x === maze.cols - 1 && (walls & 2)) { ctx.moveTo(x0 + geo.cell, y0); ctx.lineTo(x0 + geo.cell, y0 + geo.cell); }
        if (y === maze.rows - 1 && (walls & 4)) { ctx.moveTo(x0, y0 + geo.cell); ctx.lineTo(x0 + geo.cell, y0 + geo.cell); }
      }
    }
    ctx.stroke();
  }
  // Leaf speckle along the hedge tops, placed by cell hash.
  ctx.fillStyle = palette.leaf;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (cellHash(x, y, 3) < 0.45) continue;
      const walls = maze.cells[y * maze.cols + x].walls;
      const x0 = geo.ox + x * geo.cell;
      const y0 = geo.oy + y * geo.cell;
      const t = 0.2 + cellHash(x, y, 4) * 0.6;
      ctx.globalAlpha = 0.75;
      if (walls & 1) { ctx.beginPath(); ctx.arc(x0 + geo.cell * t, y0, thick * 0.34, 0, Math.PI * 2); ctx.fill(); }
      if (walls & 8) { ctx.beginPath(); ctx.arc(x0, y0 + geo.cell * t, thick * 0.34, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
}

function drawTrailAndThread(ctx, state, geo) {
  if (state.trail.length > 1) {
    ctx.strokeStyle = GOLD;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(2.5, geo.cell * 0.11);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    state.trail.forEach((c, i) => {
      const p = cellCentre(geo, c.x, c.y);
      if (i === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py);
    });
    const p = cellCentre(geo, state.player.px, state.player.py);
    ctx.lineTo(p.px, p.py);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (state.threadTimer > 0 && state.threadPath.length > 1) {
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 6);
    ctx.strokeStyle = '#e07840';
    ctx.globalAlpha = pulse;
    ctx.setLineDash([geo.cell * 0.32, geo.cell * 0.22]);
    ctx.lineWidth = Math.max(3, geo.cell * 0.14);
    ctx.beginPath();
    state.threadPath.forEach((c, i) => {
      const p = cellCentre(geo, c.x, c.y);
      if (i === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}

function drawExitGate(ctx, state, geo, palette) {
  const { exit } = state.world;
  const c = cellCentre(geo, exit.x, exit.y);
  const s = geo.cell;
  const glow = ctx.createRadialGradient(c.px, c.py, s * 0.1, c.px, c.py, s * 1.5);
  glow.addColorStop(0, 'rgba(242,179,61,0.55)');
  glow.addColorStop(1, 'rgba(242,179,61,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.px - s * 1.5, c.py - s * 1.5, s * 3, s * 3);
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = GOLD_DARK;
  ctx.lineWidth = 2;
  roundRect(ctx, c.px - s * 0.42, c.py - s * 0.46, s * 0.84, s * 0.92, s * 0.18);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.beginPath();
  ctx.arc(c.px, c.py - s * 0.08, s * 0.24, Math.PI, 0);
  ctx.lineTo(c.px + s * 0.24, c.py + s * 0.42);
  ctx.lineTo(c.px - s * 0.24, c.py + s * 0.42);
  ctx.closePath();
  ctx.fill();
  // EXIT plaque hangs below the arch, inside the garden, never clipped.
  ctx.fillStyle = '#fff7e0';
  ctx.strokeStyle = GOLD_DARK;
  ctx.lineWidth = 1.5;
  roundRect(ctx, c.px - s * 0.52, c.py + s * 0.48, s * 1.04, s * 0.42, 4);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3205';
  ctx.font = `900 ${Math.max(10, s * 0.32)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', c.px, c.py + s * 0.80);
}

function drawDoor(ctx, geo, door, palette) {
  const a = cellCentre(geo, door.x, door.y);
  const b = cellCentre(geo, door.x + door.dir.dx, door.y + door.dir.dy);
  const mx = (a.px + b.px) / 2;
  const my = (a.py + b.py) / 2;
  const s = geo.cell;
  ctx.save();
  ctx.translate(mx, my);
  if (door.dir.dx !== 0) ctx.rotate(Math.PI / 2);
  ctx.fillStyle = door.open ? 'rgba(146,96,52,0.35)' : '#926034';
  ctx.strokeStyle = '#5f3c1e';
  ctx.lineWidth = 2;
  roundRect(ctx, -s * 0.46, -s * 0.16, s * 0.92, s * 0.32, 4);
  ctx.fill(); ctx.stroke();
  if (!door.open) {
    ctx.strokeStyle = '#5f3c1e';
    for (const t of [-0.28, 0, 0.28]) {
      ctx.beginPath();
      ctx.moveTo(s * t, -s * 0.16);
      ctx.lineTo(s * t, s * 0.16);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.arc(0, -s * 0.03, s * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.025, -s * 0.03, s * 0.05, s * 0.1);
  }
  ctx.restore();
}

function drawGate(ctx, state, geo, gate) {
  const a = cellCentre(geo, gate.x, gate.y);
  const b = cellCentre(geo, gate.x + gate.dir.dx, gate.y + gate.dir.dy);
  const mx = (a.px + b.px) / 2;
  const my = (a.py + b.py) / 2;
  const s = geo.cell;
  const closed = (gate.group === 'teal') === state.sluiceTealClosed;
  const colour = gate.group === 'teal' ? '#1f8a9c' : '#a04a7d';
  ctx.save();
  ctx.translate(mx, my);
  if (gate.dir.dx !== 0) ctx.rotate(Math.PI / 2);
  ctx.globalAlpha = closed ? 1 : 0.28;
  ctx.fillStyle = colour;
  for (let i = -2; i <= 2; i++) {
    roundRect(ctx, i * s * 0.19 - s * 0.055, -s * 0.2, s * 0.11, s * 0.4, 3);
    ctx.fill();
  }
  ctx.fillRect(-s * 0.48, -s * 0.07, s * 0.96, s * 0.14);
  ctx.restore();
}

function drawSmallThings(ctx, state, geo, palette) {
  const s = geo.cell;
  for (const gem of state.world.gems) {
    if (gem.taken) continue;
    const c = cellCentre(geo, gem.x, gem.y);
    const bob = Math.sin(state.time * 3 + gem.x) * s * 0.05;
    ctx.fillStyle = '#1f9c8a';
    ctx.strokeStyle = '#0f6b5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(c.px, c.py - s * 0.26 + bob);
    ctx.lineTo(c.px + s * 0.18, c.py + bob);
    ctx.lineTo(c.px, c.py + s * 0.26 + bob);
    ctx.lineTo(c.px - s * 0.18, c.py + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(c.px - s * 0.05, c.py - s * 0.08 + bob, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const key of state.world.keys) {
    if (key.taken) continue;
    const c = cellCentre(geo, key.x, key.y);
    ctx.save();
    ctx.translate(c.px, c.py);
    ctx.rotate(-0.6 + Math.sin(state.time * 2.4) * 0.12);
    ctx.strokeStyle = GOLD_DARK;
    ctx.fillStyle = GOLD;
    ctx.lineWidth = Math.max(2.5, s * 0.09);
    ctx.beginPath();
    ctx.arc(-s * 0.16, 0, s * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.03, 0);
    ctx.lineTo(s * 0.34, 0);
    ctx.moveTo(s * 0.22, 0);
    ctx.lineTo(s * 0.22, s * 0.14);
    ctx.moveTo(s * 0.34, 0);
    ctx.lineTo(s * 0.34, s * 0.18);
    ctx.stroke();
    ctx.restore();
  }
  for (const portal of state.world.portals) {
    for (const [x, y] of [[portal.ax, portal.ay], [portal.bx, portal.by]]) {
      const c = cellCentre(geo, x, y);
      for (let ring = 0; ring < 3; ring++) {
        ctx.strokeStyle = ring % 2 ? '#c85a7a' : '#7a4a9c';
        ctx.globalAlpha = 0.9 - ring * 0.22;
        ctx.lineWidth = Math.max(2, s * 0.07);
        ctx.beginPath();
        ctx.arc(c.px, c.py, s * (0.38 - ring * 0.1),
          state.time * (1.4 + ring * 0.5), state.time * (1.4 + ring * 0.5) + Math.PI * 1.55);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  for (const lever of state.world.levers) {
    const c = cellCentre(geo, lever.x, lever.y);
    ctx.fillStyle = '#6b4a2a';
    roundRect(ctx, c.px - s * 0.3, c.py + s * 0.18, s * 0.6, s * 0.16, 4);
    ctx.fill();
    const tilt = state.sluiceTealClosed ? -0.55 : 0.55;
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = Math.max(3, s * 0.1);
    ctx.beginPath();
    ctx.moveTo(c.px, c.py + s * 0.2);
    ctx.lineTo(c.px + Math.sin(tilt) * s * 0.42, c.py + s * 0.2 - Math.cos(tilt) * s * 0.42);
    ctx.stroke();
    ctx.fillStyle = state.sluiceTealClosed ? '#1f8a9c' : '#a04a7d';
    ctx.beginPath();
    ctx.arc(c.px + Math.sin(tilt) * s * 0.42, c.py + s * 0.2 - Math.cos(tilt) * s * 0.42, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, s * 0.09);
  ctx.lineCap = 'round';
  for (const mark of state.chalk) {
    const [x, y] = mark.split(',').map(Number);
    const c = cellCentre(geo, x, y);
    ctx.beginPath();
    ctx.moveTo(c.px - s * 0.18, c.py - s * 0.18);
    ctx.lineTo(c.px + s * 0.18, c.py + s * 0.18);
    ctx.moveTo(c.px + s * 0.18, c.py - s * 0.18);
    ctx.lineTo(c.px - s * 0.18, c.py + s * 0.18);
    ctx.stroke();
  }
  void palette;
}

function drawWarden(ctx, geo, warden, palette) {
  const c = cellCentre(geo, warden.px, warden.py);
  const s = geo.cell;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(c.px, c.py + s * 0.34, s * 0.3, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a6672';
  ctx.strokeStyle = '#39424c';
  ctx.lineWidth = 2;
  roundRect(ctx, c.px - s * 0.3, c.py - s * 0.34, s * 0.6, s * 0.68, s * 0.2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = palette.leaf;
  ctx.beginPath();
  ctx.arc(c.px - s * 0.16, c.py - s * 0.36, s * 0.15, 0, Math.PI * 2);
  ctx.arc(c.px + s * 0.12, c.py - s * 0.4, s * 0.18, 0, Math.PI * 2);
  ctx.fill();
  const eye = warden.hunting ? '#e23b2e' : '#f2b33d';
  ctx.fillStyle = eye;
  for (const dx of [-0.13, 0.13]) {
    ctx.beginPath();
    ctx.arc(c.px + s * dx, c.py - s * 0.1, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#39424c';
  ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(c.px - s * 0.14, c.py + s * 0.16);
  ctx.lineTo(c.px + s * 0.14, c.py + s * 0.16);
  ctx.stroke();
}

function drawCourier(ctx, state, geo, palette) {
  const p = cellCentre(geo, state.player.px, state.player.py);
  const s = geo.cell;
  if (state.invulnerable > 0 && Math.floor(state.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.px, p.py, s * (0.52 + 0.05 * Math.sin(state.time * 4)), 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.px, p.py, s * (0.58 + 0.05 * Math.sin(state.time * 4)), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(p.px, p.py + s * 0.36, s * 0.28, s * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  // Coat, satchel, scarf and hat: one small courier, readable at any size.
  ctx.fillStyle = palette.accent;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.px - s * 0.24, p.py - s * 0.05, s * 0.48, s * 0.42, s * 0.16);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5a2e';
  roundRect(ctx, p.px + s * 0.1, p.py + s * 0.08, s * 0.26, s * 0.24, 3);
  ctx.fill();
  ctx.fillStyle = '#f6c99b';
  ctx.beginPath();
  ctx.arc(p.px, p.py - s * 0.22, s * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.ellipse(p.px, p.py - s * 0.34, s * 0.34, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, p.px - s * 0.19, p.py - s * 0.56, s * 0.38, s * 0.24, s * 0.1);
  ctx.fill();
  ctx.fillStyle = '#263238';
  for (const dx of [-0.08, 0.08]) {
    ctx.beginPath();
    ctx.arc(p.px + s * dx + state.player.faceX * s * 0.04,
      p.py - s * 0.2 + state.player.faceY * s * 0.04, s * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawGarden(ctx, state) {
  const palette = state.garden.palette;
  const geo = mazeGeometry(state.world.maze);
  drawFloors(ctx, state, geo, palette);
  drawTrailAndThread(ctx, state, geo);
  drawSmallThings(ctx, state, geo, palette);
  for (const gate of state.world.gates) drawGate(ctx, state, geo, gate);
  for (const door of state.world.doors) drawDoor(ctx, geo, door, palette);
  drawHedges(ctx, state, geo, palette);
  drawExitGate(ctx, state, geo, palette);
  for (const warden of state.world.wardens) drawWarden(ctx, geo, warden, palette);
  drawCourier(ctx, state, geo, palette);
  return geo;
}
