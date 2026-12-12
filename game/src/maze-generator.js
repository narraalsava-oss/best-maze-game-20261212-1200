// maze-generator.js — grows one garden from (garden, seed).
// Recursive backtracker carves long winding corridors with deep dead ends;
// braiding then knocks a share of dead-end walls out to make loops. Shallow
// gardens braid heavily (many ways around), deep ones barely at all, so a
// wrong turn costs a longer walk back the deeper you go. Everything placed
// afterwards — doors on the solution, keys in dead ends reachable before
// their door, sluice gates on shortcuts, portals, gems, wardens — is
// checked against BFS distances, so a generated garden is always solvable
// in the order its tools are meant to be found.

import { mulberry32, shuffle } from './random.js';
import { DIRS, bfsDistances, bfsPath, deadEnds, edgeKey, openNeighbours } from './pathfinding.js';

function carvePerfectMaze(cols, rows, rng) {
  const cells = Array.from({ length: cols * rows }, () => ({ walls: 15 }));
  const visited = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  visited[(rows - 1) * cols] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny * cols + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[Math.floor(rng() * options.length)];
    const nx = cur.x + dir.dx;
    const ny = cur.y + dir.dy;
    cells[cur.y * cols + cur.x].walls &= ~dir.wall;
    cells[ny * cols + nx].walls &= ~dir.opposite;
    visited[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  return cells;
}

function braidDeadEnds(maze, share, rng) {
  if (share <= 0) return;
  for (const end of shuffle(rng, deadEnds(maze))) {
    if (rng() > share) continue;
    const closed = DIRS.filter((dir) => {
      const nx = end.x + dir.dx;
      const ny = end.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows
        && (maze.cells[end.y * maze.cols + end.x].walls & dir.wall);
    });
    if (!closed.length) continue;
    const dir = closed[Math.floor(rng() * closed.length)];
    maze.cells[end.y * maze.cols + end.x].walls &= ~dir.wall;
    maze.cells[(end.y + dir.dy) * maze.cols + end.x + dir.dx].walls &= ~dir.opposite;
  }
}

function farthestDeadEnd(maze, dist, taken, onSolution) {
  let best = null;
  let bestScore = -1;
  for (const end of deadEnds(maze)) {
    const key = end.x + ',' + end.y;
    if (taken.has(key) || onSolution.has(key)) continue;
    const d = dist[end.y * maze.cols + end.x];
    if (d > bestScore) { bestScore = d; best = end; }
  }
  return best;
}

// A key detour should be a real detour, not a second maze: pick the dead
// end whose walk from the start lands nearest a target distance, and fall
// back to any reachable cell rather than ever placing an unreachable key.
function keySpot(maze, dist, taken, onSolution, target) {
  let best = null;
  let bestGap = Infinity;
  for (const end of deadEnds(maze)) {
    const key = end.x + ',' + end.y;
    if (taken.has(key) || onSolution.has(key)) continue;
    const d = dist[end.y * maze.cols + end.x];
    if (d < 4) continue;
    const gap = Math.abs(d - target);
    if (gap < bestGap) { bestGap = gap; best = end; }
  }
  if (best) return best;
  let fallback = null;
  let fallbackDist = -1;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (taken.has(x + ',' + y)) continue;
      const d = dist[y * maze.cols + x];
      if (d > fallbackDist) { fallbackDist = d; fallback = { x, y }; }
    }
  }
  return fallback;
}

export function generateGarden(garden, seed) {
  const rng = mulberry32(seed);
  const { cols, rows } = garden;
  const maze = { cols, rows, cells: carvePerfectMaze(cols, rows, rng) };
  braidDeadEnds(maze, garden.braid, rng);

  const start = { x: 0, y: rows - 1 };
  const exit = { x: cols - 1, y: 0 };
  const solution = bfsPath(maze, start.x, start.y, exit.x, exit.y);
  const onSolution = new Set(solution.map((c) => c.x + ',' + c.y));
  const taken = new Set([start.x + ',' + start.y, exit.x + ',' + exit.y]);

  // Brass doors stand on the solution itself, spread along it, so the way
  // out is genuinely locked until each key is fetched.
  const doors = [];
  for (let i = 0; i < garden.keys; i++) {
    const at = Math.floor(solution.length * (0.38 + 0.55 * (garden.keys === 1 ? 0.35 : i / (garden.keys - 1 || 1))));
    const a = solution[Math.min(at, solution.length - 2)];
    const b = solution[Math.min(at, solution.length - 2) + 1];
    const dir = DIRS.find((d) => a.x + d.dx === b.x && a.y + d.dy === b.y);
    doors.push({ x: a.x, y: a.y, dir, edge: edgeKey(a.x, a.y, dir), open: false, id: i });
  }

  // Each key hides in the farthest dead end reachable before its door
  // (earlier doors already open), so the fetch order always works.
  const keys = [];
  doors.forEach((door, i) => {
    const blocked = new Set(doors.slice(i).map((d) => d.edge));
    const dist = bfsDistances(maze, start.x, start.y, blocked);
    const spot = keySpot(maze, dist, taken, onSolution, solution.length * 0.45)
      || { x: 1, y: rows - 1 };
    taken.add(spot.x + ',' + spot.y);
    keys.push({ x: spot.x, y: spot.y, id: i, taken: false });
  });

  // Sluice gates sit on shortcut edges off the solution: closing one never
  // seals the garden, it only changes which road is shortest. Two colours
  // trade places when a lever is thrown.
  const shortcutEdges = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      for (const n of openNeighbours(maze, x, y)) {
        if (n.dir.name !== 'east' && n.dir.name !== 'south') continue;
        if (onSolution.has(x + ',' + y) && onSolution.has(n.x + ',' + n.y)) continue;
        shortcutEdges.push({ x, y, dir: n.dir, edge: edgeKey(x, y, n.dir) });
      }
    }
  }
  const gates = shuffle(rng, shortcutEdges).slice(0, garden.gates)
    .map((g, i) => ({ ...g, group: i % 2 === 0 ? 'teal' : 'plum', id: i }));
  const levers = [];
  if (gates.length) {
    const dist = bfsDistances(maze, start.x, start.y);
    const spot = farthestDeadEnd(maze, dist, taken, onSolution);
    if (spot) { taken.add(spot.x + ',' + spot.y); levers.push({ x: spot.x, y: spot.y }); }
    const mid = solution[Math.floor(solution.length * 0.3)];
    if (mid && !taken.has(mid.x + ',' + mid.y)) levers.push({ x: mid.x, y: mid.y });
  }

  // Orchid ring pairs: two far-apart cells that trade places.
  const portals = [];
  const distFromStart = bfsDistances(maze, start.x, start.y);
  for (let i = 0; i < garden.portals; i++) {
    const ends = shuffle(rng, deadEnds(maze)).filter((c) => !taken.has(c.x + ',' + c.y));
    if (ends.length < 2) break;
    const a = ends[0];
    const b = ends.reduce((best, c) => {
      const d = Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
      return d > best.d ? { c, d } : best;
    }, { c: ends[1], d: -1 }).c;
    taken.add(a.x + ',' + a.y);
    taken.add(b.x + ',' + b.y);
    portals.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, id: i });
  }

  // Gems pay for dead-end detours; the rest scatter along quiet corridors.
  const gems = [];
  const gemSpots = shuffle(rng, deadEnds(maze)).filter((c) => !taken.has(c.x + ',' + c.y));
  for (const spot of gemSpots) {
    if (gems.length >= garden.gems) break;
    taken.add(spot.x + ',' + spot.y);
    gems.push({ x: spot.x, y: spot.y, taken: false });
  }
  while (gems.length < garden.gems) {
    const x = Math.floor(rng() * cols);
    const y = Math.floor(rng() * rows);
    if (taken.has(x + ',' + y) || onSolution.has(x + ',' + y)) continue;
    taken.add(x + ',' + y);
    gems.push({ x, y, taken: false });
  }

  // Wardens start far from the courier, spread across the garden.
  const wardens = [];
  const wardenSpots = shuffle(rng, deadEnds(maze))
    .filter((c) => distFromStart[c.y * cols + c.x] > (cols + rows) * 0.55
      && Math.abs(c.x - start.x) + Math.abs(c.y - start.y) > 8);
  for (const spot of wardenSpots) {
    if (wardens.length >= garden.wardens) break;
    if (wardens.some((w) => Math.abs(w.x - spot.x) + Math.abs(w.y - spot.y) < 7)) continue;
    wardens.push({ x: spot.x, y: spot.y, px: spot.x, py: spot.y, tx: spot.x, ty: spot.y, t: 1, wait: rng() * 0.6, path: [] });
  }

  // Par counts the honest route: start, each key in order, then the gate.
  let parSteps = 0;
  let cursor = start;
  for (const key of keys) {
    parSteps += Math.max(0, bfsPath(maze, cursor.x, cursor.y, key.x, key.y).length - 1);
    cursor = key;
  }
  parSteps += Math.max(0, bfsPath(maze, cursor.x, cursor.y, exit.x, exit.y).length - 1);

  return {
    maze, start, exit, solution, doors, keys, gates, levers, portals, gems, wardens,
    parSteps, parSeconds: Math.round(parSteps * 0.24 + 12),
  };
}
