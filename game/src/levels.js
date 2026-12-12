// levels.js — the twelve gardens of SESAT, shallow to deep.
// Each garden is harder for a stated reason: a bigger maze, less braiding
// (fewer loops to escape through), then keys, sluice gates, portals and
// wardens arrive one at a time so the player learns each tool before the
// garden starts combining them. Palettes walk from morning to night garden
// while keeping the exit gold and findable in every light.

export const GARDENS = [
  { name: 'Jasmine Court', cols: 15, rows: 11, braid: 0.55, wardens: 0, keys: 0, gates: 0, portals: 0, gems: 4,
    note: 'Learn the thread. Follow the gold gate.',
    palette: { sky: '#f7ecd2', floor: '#fdf6df', floorDim: '#e9dfc4', hedge: '#2e7d4f', hedgeDark: '#1d5c39', leaf: '#57a86b', ink: '#23402e', panel: '#fffaf0', accent: '#e07840' } },
  { name: 'Frangipani Walk', cols: 17, rows: 13, braid: 0.45, wardens: 0, keys: 1, gates: 0, portals: 0, gems: 5,
    note: 'A brass key sleeps in a dead end. The door is on your way out.',
    palette: { sky: '#f6e8c8', floor: '#fdf3d8', floorDim: '#e7dab6', hedge: '#2a7a5c', hedgeDark: '#18573f', leaf: '#4fae7d', ink: '#1e4034', panel: '#fffaf0', accent: '#dd6b35' } },
  { name: 'Banyan Shade', cols: 19, rows: 13, braid: 0.4, wardens: 1, keys: 1, gates: 0, portals: 0, gems: 6,
    note: 'The first warden patrols. It hears you nine steps away.',
    palette: { sky: '#eef0cd', floor: '#f8f3d4', floorDim: '#dde0b8', hedge: '#33704a', hedgeDark: '#1f5233', leaf: '#5da469', ink: '#223d2a', panel: '#fdfbe9', accent: '#d95f33' } },
  { name: 'Terracotta Rows', cols: 21, rows: 15, braid: 0.35, wardens: 1, keys: 1, gates: 1, portals: 0, gems: 7,
    note: 'Throw the sluice lever: one gate shuts, another road opens.',
    palette: { sky: '#f9e3c2', floor: '#fdeeda', floorDim: '#ecd3ae', hedge: '#1f7a6d', hedgeDark: '#12574d', leaf: '#3fa58f', ink: '#173f38', panel: '#fff8ec', accent: '#e07840' } },
  { name: 'Orchid Arcade', cols: 23, rows: 15, braid: 0.32, wardens: 1, keys: 1, gates: 1, portals: 1, gems: 8,
    note: 'Twin orchid rings trade places. Wardens cannot follow through.',
    palette: { sky: '#f3e4cf', floor: '#faf0dc', floorDim: '#e3d2b4', hedge: '#2c6e63', hedgeDark: '#1a4f46', leaf: '#4b9a86', ink: '#1d3d36', panel: '#fffaf1', accent: '#c85a7a' } },
  { name: 'Riverstone Maze', cols: 25, rows: 17, braid: 0.28, wardens: 2, keys: 1, gates: 2, portals: 1, gems: 9,
    note: 'Two wardens, two sluices. Chalk your junctions.',
    palette: { sky: '#e8ecd2', floor: '#f4f2da', floorDim: '#d8dcba', hedge: '#2e6b57', hedgeDark: '#1c4a3a', leaf: '#52977a', ink: '#1e3a30', panel: '#fbfbee', accent: '#d97742' } },
  { name: 'Marigold Dusk', cols: 25, rows: 17, braid: 0.24, wardens: 2, keys: 2, gates: 2, portals: 1, gems: 10,
    note: 'Two brass doors. Every key is a detour worth pricing.',
    palette: { sky: '#f6d9b8', floor: '#fbe8cd', floorDim: '#e8c69c', hedge: '#4a6b3a', hedgeDark: '#324c26', leaf: '#77994f', ink: '#33401f', panel: '#fff6e8', accent: '#e07840' } },
  { name: 'Plum Twilight', cols: 27, rows: 19, braid: 0.2, wardens: 2, keys: 2, gates: 2, portals: 1, gems: 11,
    note: 'The hedges close in. The thread costs five seconds a pull.',
    palette: { sky: '#e9d3c0', floor: '#f6e3d2', floorDim: '#dcbda6', hedge: '#3d5c50', hedgeDark: '#274036', leaf: '#5d8571', ink: '#263b33', panel: '#fdf3ea', accent: '#c85a7a' } },
  { name: 'Cempaka Nightfall', cols: 29, rows: 19, braid: 0.16, wardens: 3, keys: 2, gates: 3, portals: 1, gems: 12,
    note: 'Three wardens share the dark. Dead ends pay in gems.',
    palette: { sky: '#d9d4c8', floor: '#ece5d4', floorDim: '#c9c0aa', hedge: '#2c5548', hedgeDark: '#1b3a30', leaf: '#47806a', ink: '#20382f', panel: '#f7f2e6', accent: '#d97742' } },
  { name: 'Moonlit Topiary', cols: 31, rows: 21, braid: 0.13, wardens: 3, keys: 2, gates: 3, portals: 2, gems: 13,
    note: 'Two ring pairs. Learn which road each one really shortens.',
    palette: { sky: '#cfd6d8', floor: '#e6e9dd', floorDim: '#bcc4b4', hedge: '#26584e', hedgeDark: '#163d35', leaf: '#3f8574', ink: '#1b3833', panel: '#f2f5ee', accent: '#c85a7a' } },
  { name: 'The Deep Garden', cols: 33, rows: 21, braid: 0.1, wardens: 3, keys: 3, gates: 3, portals: 2, gems: 14,
    note: 'Almost no loops left. Every wrong turn is a walk back.',
    palette: { sky: '#c3ced6', floor: '#dde4da', floorDim: '#aebba9', hedge: '#1f4f47', hedgeDark: '#12332d', leaf: '#35756a', ink: '#17322d', panel: '#eef3ee', accent: '#e07840' } },
  { name: 'Gate of a Thousand Leaves', cols: 35, rows: 23, braid: 0.07, wardens: 4, keys: 3, gates: 4, portals: 2, gems: 16,
    note: 'The last garden. Bring chalk, thread, and nerve.',
    palette: { sky: '#b9c6d4', floor: '#d8e0d8', floorDim: '#a3b3a6', hedge: '#1b4a44', hedgeDark: '#0f2f2b', leaf: '#2f6f63', ink: '#142e2a', panel: '#eaf0ea', accent: '#d95f33' } },
];

export const GOLD = '#f2b33d';
export const GOLD_DARK = '#c47f16';
