// pathfinding.js — breadth-first search over the maze graph.
// One BFS powers everything that needs to know the way: the golden thread
// hint, mouse click-to-walk, the wardens' chase, par time/steps, and the
// generator's own placement checks. Doors and sluice gates are edge
// blockers: a search takes the set of edges it may not cross.

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 1, opposite: 4 },
  { name: 'east', dx: 1, dy: 0, wall: 2, opposite: 8 },
  { name: 'south', dx: 0, dy: 1, wall: 4, opposite: 1 },
  { name: 'west', dx: -1, dy: 0, wall: 8, opposite: 2 },
];

export const cellKey = (x, y) => x + ',' + y;

// An edge between two neighbouring cells, named once whichever side asks.
export function edgeKey(x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  return x < nx || (x === nx && y < ny)
    ? x + ',' + y + '|' + nx + ',' + ny
    : nx + ',' + ny + '|' + x + ',' + y;
}

export function openNeighbours(maze, x, y, blockedEdges = null) {
  const cell = maze.cells[y * maze.cols + x];
  const out = [];
  for (const dir of DIRS) {
    if (cell.walls & dir.wall) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
    if (blockedEdges && blockedEdges.has(edgeKey(x, y, dir))) continue;
    out.push({ x: nx, y: ny, dir });
  }
  return out;
}

export function canWalk(maze, x, y, dir, blockedEdges = null) {
  const cell = maze.cells[y * maze.cols + x];
  if (cell.walls & dir.wall) return false;
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return false;
  return !(blockedEdges && blockedEdges.has(edgeKey(x, y, dir)));
}

// Distances from one cell to everywhere reachable; -1 where unreachable.
export function bfsDistances(maze, sx, sy, blockedEdges = null) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [sx, sy];
  dist[sy * maze.cols + sx] = 0;
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head];
    const y = queue[head + 1];
    const d = dist[y * maze.cols + x];
    for (const n of openNeighbours(maze, x, y, blockedEdges)) {
      if (dist[n.y * maze.cols + n.x] === -1) {
        dist[n.y * maze.cols + n.x] = d + 1;
        queue.push(n.x, n.y);
      }
    }
  }
  return dist;
}

// The shortest route as a list of cells, start first, goal last; [] if none.
export function bfsPath(maze, sx, sy, gx, gy, blockedEdges = null) {
  if (sx === gx && sy === gy) return [{ x: sx, y: sy }];
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [sx, sy];
  prev[sy * maze.cols + sx] = -1;
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head];
    const y = queue[head + 1];
    for (const n of openNeighbours(maze, x, y, blockedEdges)) {
      const idx = n.y * maze.cols + n.x;
      if (prev[idx] !== -2) continue;
      prev[idx] = y * maze.cols + x;
      if (n.x === gx && n.y === gy) {
        const path = [];
        let cur = idx;
        while (cur !== -1) {
          path.push({ x: cur % maze.cols, y: Math.floor(cur / maze.cols) });
          cur = prev[cur];
        }
        return path.reverse();
      }
      queue.push(n.x, n.y);
    }
  }
  return [];
}

export function deadEnds(maze) {
  const out = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (openNeighbours(maze, x, y).length === 1) out.push({ x, y });
    }
  }
  return out;
}
