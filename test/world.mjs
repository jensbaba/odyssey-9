import { STATIONS, VENTS, ROOMS, walk, findPath, zoneOf } from '../src/world.js';
let bad = 0; const start = { ship: [0, -10], hull: [101.5, 0], callisto: [208, 0] };
for (const s of [...STATIONS, ...VENTS]) { const a = start[zoneOf(s.x)], w = walk(s.x, s.z), p = findPath(a[0], a[1], s.x, s.z), e = p && p.at(-1), d = e ? Math.hypot(e[0] - s.x, e[1] - s.z) : 99; if (!w || d > .8) { bad++; console.log('unreachable', s.id, w, d); } }
const t = performance.now(); for (let i = 0; i < 100; i++) findPath(0, -36, -20, 38); console.log('longest path ms', ((performance.now() - t) / 100).toFixed(2)); if (bad) process.exit(1); console.log('world ok');
