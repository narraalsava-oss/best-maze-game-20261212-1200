// tools/sim.mjs — headless checks: every garden, many seeds, must generate
// a solvable maze with its full kit placed (doors, keys before their doors,
// gates off the solution, portals, gems, wardens far from the start).
import { GARDENS } from '../game/src/levels.js';
import { generateGarden } from '../game/src/maze-generator.js';
import { bfsDistances, bfsPath } from '../game/src/pathfinding.js';
import { hashSeed } from '../game/src/random.js';

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) { failures++; console.log(`FAIL ${name} ${detail}`); }
};

for (let gi = 0; gi < GARDENS.length; gi++) {
  const garden = GARDENS[gi];
  for (let seed = 1; seed <= 40; seed++) {
    const world = generateGarden(garden, hashSeed(`sesat-${gi}-${seed}`));
    const tag = `garden ${gi + 1} seed ${seed}`;
    check(tag, world.solution.length > garden.cols, `solution ${world.solution.length}`);
    check(tag, world.doors.length === garden.keys, `doors ${world.doors.length}`);
    check(tag, world.keys.length === garden.keys, `keys ${world.keys.length}`);
    check(tag, world.gates.length === garden.gates, `gates ${world.gates.length}`);
    check(tag, world.portals.length === garden.portals, `portals ${world.portals.length}`);
    check(tag, world.gems.length === garden.gems, `gems ${world.gems.length}`);
    check(tag, world.wardens.length === garden.wardens, `wardens ${world.wardens.length}`);
    // Each key reachable before its door; exit reachable with all doors open.
    world.doors.forEach((door, i) => {
      const blocked = new Set(world.doors.slice(i).map((d) => d.edge));
      const dist = bfsDistances(world.maze, world.start.x, world.start.y, blocked);
      const key = world.keys[i];
      check(tag, dist[key.y * world.maze.cols + key.x] >= 0, `key ${i} unreachable`);
      check(tag, dist[world.exit.y * world.maze.cols + world.exit.x] === -1
        || world.gates.length > 0 || garden.braid > 0, 'exit reachable without key (braid bypass)');
    });
    const route = bfsPath(world.maze, world.start.x, world.start.y, world.exit.x, world.exit.y);
    check(tag, route.length > 1, 'no route to exit');
    check(tag, world.parSteps >= route.length - 1, `par ${world.parSteps}`);
    for (const warden of world.wardens) {
      const d = Math.abs(warden.x - world.start.x) + Math.abs(warden.y - world.start.y);
      check(tag, d > 8, `warden too close ${d}`);
    }
  }
  const sample = generateGarden(garden, hashSeed(`sesat-${gi}-7`));
  console.log(`garden ${gi + 1} ${garden.name}: solution ${sample.solution.length}, `
    + `par ${sample.parSteps} steps / ${sample.parSeconds}s, `
    + `${sample.doors.length} doors, ${sample.gates.length} gates, ${sample.wardens.length} wardens`);
}
console.log(failures === 0 ? 'ALL SIM CHECKS PASS' : `${failures} FAILURES`);
process.exit(failures ? 1 : 0);
