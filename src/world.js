// Ship, hull and Callisto layout. Pure data and geometry: no rendering, so the simulation can run anywhere.
const R = (id, name, x0, z0, x1, z1, zone = 'ship') => ({ id, name, x0, z0, x1, z1, zone });
export const ROOMS = [
  R('bridge', 'Bridge', -5, -38, 5, -30), R('spineA', 'Forward Spine', -1.5, -30, 1.5, -14),
  R('security', 'Security', -9, -28, -1.5, -20), R('nav', 'Navigation', 1.5, -28, 9, -20),
  R('tunP', 'Port Tunnel', -9, -20, -7, 0), R('tunS', 'Starboard Tunnel', 7, -20, 9, 0),
  R('hub', 'Observation Hub', -7, -14, 7, -2), R('spineB', 'Central Spine', -1.5, -2, 1.5, 14),
  R('quarters', 'Crew Quarters', -10, 0, -1.5, 10), R('med', 'Medbay', 1.5, 0, 10, 10),
  R('engine', 'Engineering', -8, 14, 8, 26), R('tunP2', 'Port Service Way', -10, 10, -8, 32), R('tunS2', 'Starboard Service Way', 8, 10, 10, 32),
  R('spineC', 'Aft Spine', -1.5, 26, 1.5, 32), R('cargo', 'Cargo Hold', -10, 32, 10, 44),
  R('airlock', 'Airlock', 10, 35, 15, 41), R('bay', 'Escape Bay', -17, 34, -10, 42), R('craft', 'Escape Craft', -24, 35.5, -17, 40.5),
  R('hull', 'Outer Hull', 100, -18, 126, 18, 'hull'), R('callisto', 'Callisto', 200, -30, 256, 30, 'callisto'),
];
export const ROOM = Object.fromEntries(ROOMS.map(r => [r.id, r]));
const D = (id, a, b, x, z, ax) => ({ id, a, b, x, z, ax, w: 1.9 }); // ax: axis the wall runs along
export const DOORS = [
  D('d1', 'bridge', 'spineA', 0, -30, 'x'), D('d2', 'security', 'spineA', -1.5, -24, 'z'), D('d3', 'spineA', 'nav', 1.5, -24, 'z'),
  D('d4', 'spineA', 'hub', 0, -14, 'x'), D('d5', 'security', 'tunP', -8, -20, 'x'), D('d6', 'nav', 'tunS', 8, -20, 'x'),
  D('d7', 'tunP', 'quarters', -8, 0, 'x'), D('d8', 'tunS', 'med', 8, 0, 'x'), D('d9', 'tunP', 'hub', -7, -8, 'z'), D('d10', 'hub', 'tunS', 7, -8, 'z'),
  D('d11', 'hub', 'spineB', 0, -2, 'x'), D('d12', 'quarters', 'spineB', -1.5, 5, 'z'), D('d13', 'spineB', 'med', 1.5, 5, 'z'),
  D('d14', 'spineB', 'engine', 0, 14, 'x'), D('d15', 'quarters', 'tunP2', -9, 10, 'x'), D('d16', 'med', 'tunS2', 9, 10, 'x'),
  D('d17', 'tunP2', 'engine', -8, 21, 'z'), D('d18', 'engine', 'tunS2', 8, 21, 'z'), D('d19', 'engine', 'spineC', 0, 26, 'x'),
  D('d20', 'spineC', 'cargo', 0, 32, 'x'), D('d21', 'tunP2', 'cargo', -9, 32, 'x'), D('d22', 'tunS2', 'cargo', 9, 32, 'x'),
  D('d23', 'cargo', 'airlock', 10, 38, 'z'), D('d24', 'bay', 'cargo', -10, 38, 'z'), D('d25', 'craft', 'bay', -17, 38, 'z'),
];
export const DOOR = Object.fromEntries(DOORS.map(d => [d.id, d]));
const V = (id, room, x, z) => ({ id, room, x, z });
export const VENTS = [V('v1', 'security', -8.3, -27.2), V('v2', 'nav', 8.3, -27.2), V('v3', 'hub', -6.2, -13.2), V('v4', 'hub', 6.2, -2.8), V('v5', 'quarters', -9.2, 9.2),
  V('v6', 'med', 9.2, .8), V('v7', 'engine', -7.2, 14.8), V('v8', 'engine', 7.2, 25.2), V('v9', 'cargo', 9.2, 33), V('v10', 'cargo', -9.2, 43), V('v11', 'bridge', 4.3, -30.8), V('v12', 'bay', -16.2, 41.3)];
export const VENT = Object.fromEntries(VENTS.map(v => [v.id, v]));
// x, z, half width, half depth, height, look
const P = (x, z, w, d, h, k, ry = 0) => ({ x, z, w, d, h, k, ry });
export const PROPS = [
  P(0, -37.5, 3.2, .4, 1, 'console'), P(4.6, -34, .4, 1.4, 1, 'console', 1), P(-1.4, -35.6, .35, .35, 1.1, 'seat'), P(1.4, -35.6, .35, .35, 1.1, 'seat'), P(-4.6, -34, .4, 1.4, 2, 'rack', 1),
  P(-8.6, -24, .4, 2.2, 1.1, 'screens', 1), P(-5, -27.6, 2, .4, 2.2, 'rack'), P(-5.2, -20.4, 1.3, .4, 1, 'console'), P(-5.4, -24, .35, .35, 1.1, 'seat'),
  P(8.6, -24, .4, 2.2, 1.1, 'screens', 1), P(5, -27.6, 2, .4, 1, 'console'), P(5, -23.6, 1, 1, 1, 'holo'), P(4.5, -20.4, 1.4, .4, 2.2, 'rack'),
  P(-3.4, -8, 1.1, .7, .9, 'table'), P(3.4, -8, 1.1, .7, .9, 'table'), P(-4.6, -2.5, 1.6, .4, 2.2, 'rack'), P(4, -13.5, 1.8, .4, 1, 'counter'), P(-3.6, -13.5, 1.2, .4, 2.2, 'locker'),
  P(-9.5, 3, .45, 2.4, 2.2, 'locker', 1), P(-5.5, .9, 1.1, .6, 1.8, 'bunk'), P(-5.5, 9.2, 1.1, .6, 1.8, 'bunk'), P(-3.2, .9, .9, .6, 1.8, 'bunk'), P(-5.6, 5, .8, .6, .9, 'table'),
  P(5.4, 3, .5, 1.1, .95, 'bed', 1), P(5.4, 7.4, .5, 1.1, .95, 'bed', 1), P(9.55, 5, .4, 2, 2.2, 'locker', 1), P(3.4, .5, 1, .4, 1, 'counter'), P(6.4, 9.55, 1.4, .4, 2, 'tanks'),
  P(0, 20, 1.7, 1.7, 3, 'reactor'), P(-7.5, 17.6, .4, 1.4, 1.2, 'pump', 1), P(7.5, 17.4, .4, 1.4, 1.2, 'console', 1), P(4.6, 25.5, 1.8, .4, 2.2, 'rack'), P(-4.6, 14.5, 1.8, .4, 1.4, 'pump'), P(-4.6, 25.5, 1.6, .4, 2, 'tanks'), P(4.6, 14.5, 1.4, .4, 1, 'console'),
  P(-4, 43.5, 1.2, .4, 2, 'gunrack'), P(3.6, 43.5, 1.2, .4, 1, 'counter'), P(9.5, 42.4, .4, 1.1, 2, 'tanks', 1), P(-4.5, 36, 1.1, 1.1, 2, 'crate'), P(4.6, 36.6, 1.2, .9, 1.2, 'crate'), P(5.2, 40.4, .8, .8, 2, 'crate'), P(-5.4, 40, .8, .8, 1.2, 'crate'), P(-.6, 39.8, .7, .7, 1.1, 'crate'),
  P(14.6, 38, .35, 1.6, 2.2, 'locker', 1), P(-13.4, 34.45, .7, .4, 1.4, 'lever'), P(-13.4, 41.55, 1.2, .4, 1.2, 'console'),
  P(-23.4, 38, .5, 1.2, 1, 'console', 1), P(-21.2, 36.2, .4, .4, 1.1, 'seat'), P(-21.2, 39.8, .4, .4, 1.1, 'seat'), P(-19.6, 36.2, .4, .4, 1.1, 'seat'), P(-19.6, 39.8, .4, .4, 1.1, 'seat'),
  P(113, -13, 1.4, 1.4, 4, 'dish'), P(119, 4, 1.6, .8, 1, 'panel'), P(106, 7, .8, 1.6, 1, 'panel'), P(120, -8, 1, 1, 1.6, 'crate'), P(108, -5, .5, 3, .8, 'pipe'), P(116, 12, 3, .5, .8, 'pipe'),
  P(204, 0, 2.6, 2.6, 4, 'lander'), P(216, -9, 1.6, 1.3, 3, 'ice'), P(221, 8, 2, 1.6, 4, 'ice'), P(229, -14, 2.2, 2, 5, 'ice'), P(232, 3, 1.4, 1.4, 3, 'ice'), P(238, 15, 2.4, 2, 5, 'ice'), P(212, 19, 2.2, 1.8, 4, 'ice'), P(212, -22, 2, 2.4, 5, 'ice'), P(240, -6, 1.5, 1.8, 4, 'ice'), P(226, 22, 1.8, 2, 4, 'ice'), P(252, 0, 1.6, 4, 9, 'gate'),
  P(241, -22.5, 2.3, 2, 2.6, 'wreck'), P(222, -26, 1.9, 1.9, 1, 'vent'), P(104, -15.6, .5, .5, 4, 'mast'), P(122, 15.4, 1.5, 1.2, .5, 'hatch'), P(112, 9.3, 1.1, .8, .7, 'grille'),
];
const S = (id, x, z, label) => ({ id, x, z, label });
export const STATIONS = [
  S('pilot', 0, -36.6, 'Flight console'), S('radio', 3.7, -34, 'Radio desk'), S('cams', -7.7, -24, 'Camera desk'), S('ventctl', -5.2, -21.3, 'Vent control'),
  S('navcomp', 7.7, -24, 'Navigation computer'), S('uplink', 5, -26.7, 'Uplink'), S('tripod', 0, -4.5, 'Tripod'), S('window', 0, -36.2, 'Jupiter window'), S('hubpanel', 4, -12.6, 'Galley panel'),
  S('locker', -8.6, 3.9, "Mateo's locker"), S('bunk', -4.2, 2.2, 'Bunk'), S('medcab', 8.7, 5, 'Medical cabinet'), S('o2a', 6.4, 8.6, 'Oxygen canister A'),
  S('fuel', -6.6, 17.6, 'Fuel pump'), S('relay', 6.6, 17.4, 'Release relay'), S('breaker', 4.6, 24.6, 'Breaker wall'), S('coolant', -4.6, 15.5, 'Coolant valve'), S('reactor', 0, 22.4, 'Reactor'),
  S('gun', -4, 42.6, 'Gatling rack'), S('sample', 3.6, 42.6, 'Specimen cases'), S('o2b', 8.6, 42.4, 'Oxygen canister B'), S('winch', 2.9, 35.3, 'Cargo winch'),
  S('airlock', 13.7, 38, 'Airlock cycle'), S('lever', -13.4, 35.4, 'Manual clamp lever'), S('clamps', -13.4, 40.6, 'Clamp authorisation'), S('load', -16.2, 36.2, 'Oxygen intake'), S('stow', -18, 40, 'Stowage hatch'), S('launch', -22.3, 38, 'Craft controls'),
  S('h_dish', 113, -10.9, 'Antenna dish'), S('h_panel', 119, 2.5, 'Solar coupling'), S('h_pipe', 107.5, 7, 'Coolant line'), S('h_crate', 118.4, -8, 'Drifting crate'), S('h_edge', 124, 0, 'Hull edge'), S('h_lock', 101.5, 0, 'Airlock'),
  S('e_lander', 208, 0, 'Lander'), S('e_drill', 218, -3, 'Core drill'), S('e_beacon', 228, 12, 'Beacon'), S('e_scan', 226, -8, 'Ground radar'), S('e_ridge', 236, 6, 'Ridge'), S('e_gate', 249.2, 0, 'The lock'),
  S('holo', 5, -22, 'Chart table'), S('bed', 5.4, 5.2, 'Beds'), S('table', -3.4, -6.7, 'Hub table'), S('crates', -.6, 38.6, 'Crates'), S('tanks', -4.6, 24.6, 'Pressure tanks'),
  S('h_mast', 104, -14.4, 'Antenna mast'), S('h_hatch', 122, 13.5, 'Outer hatch'), S('h_vent', 112, 7.8, 'Heat vent'),
  S('e_wreck', 241, -19.8, 'Old capsule'), S('e_vent', 222, -23.3, 'Ice vent'), S('e_flag', 214, 12, 'Safety line'), S('e_crater', 245, 13, 'Crater'),
];
// The row of lockers in Crew Quarters, left to right. The ones without a name stay shut
export const ROW = [null, 'case', 'mateo', 'joe', 'speed', 'kreek', null, null], LOCKERS = Object.fromEntries(ROW.map((r, i) => [r, { x: -8.6, z: 5.1 - i * .6 }]).filter(q => q[0]));
export const STATION = Object.fromEntries(STATIONS.map(s => [s.id, s]));
// The surface is not flat. Height is only for the eyes: walking stays on the plane. Around things that stand there the ground is level
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += nz(x, y) * a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; };
const bowl = (d, r, k) => { const t = d / r; return t > 1.9 ? 0 : t < 1 ? (t * t - .78) * k : k * .22 * (1 - (t - 1) / .9) ** 2; }; // crater: floor, rim, skirt
export const CRATERS = [[245, 19.5, 5.2, .55], [213, -13.5, 2.6, .3], [234, -3.4, 1.9, .22], [224, 2.5, 1.5, .2], [219, 17, 2, .26], [233, 24, 3, .34], [249, -12, 2.8, .3], [206, 12, 1.7, .2], [229, -20, 1.4, .18], [240, 4.5, 1.2, .16]];
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, FLAT = PROPS.filter(p => p.x > 160 && p.k !== 'ice');
export function terrain(x, z) {
  let h = (fbm(x * .11, z * .11) - .47) * 1.05 + (fbm(x * .6, z * .6, 2) - .37) * .1; for (const [a, b, r, k] of CRATERS) h += bowl(Math.hypot(x - a, z - b), r, k);
  const o = Math.max(0, Math.abs(x - 228) - 31, Math.abs(z) - 32); if (o) { const r = 1 - Math.abs(fbm(x * .021 + 4, z * .021, 5) * 2 - 1); h += sm(0, 46, o) * (r ** 3 * 17 - 3) + sm(4, 20, o) * fbm(x * .09, z * .09) * 2.2 - sm(150, 300, o) * 14; }
  let flat = 1; if (!o) for (const p of FLAT) { const d = Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d)); if (d < 2.6) flat = Math.min(flat, (d / 2.6) ** 2); } return h * flat;
}
export const ground = (x, z) => x < 160 || x > 390 ? 0 : terrain(x, z);
export const CAMS = [['bridge', 4.5, -30.6], ['spineA', 1.1, -14.6], ['hub', 6.5, -13.4], ['quarters', -2, 9.5], ['med', 2, 9.5], ['engine', 7.5, 25.5], ['cargo', 9.5, 32.6], ['bay', -10.5, 41.5]].map(([room, x, z]) => ({ room, x, z }));

export const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
export const zoneOf = x => x < 60 ? 'ship' : x < 160 ? 'hull' : 'callisto';
const doorSpan = (d, x, z, r) => d.ax === 'x' ? Math.abs(x - d.x) <= d.w / 2 - r && Math.abs(z - d.z) <= r + .12 : Math.abs(z - d.z) <= d.w / 2 - r && Math.abs(x - d.x) <= r + .12;
// How far two bodies stay apart; in a doorway they squeeze past each other
export const girth = o => DOORS.some(d => Math.hypot(d.x - o.x, d.z - o.z) < 1.2) ? .62 : .8;
// shut: optional set of door ids that block movement. fly: low furniture is no obstacle
export function walk(x, z, r = .34, shut, fly) {
  let ok = false;
  for (const q of ROOMS) if (x >= q.x0 + r && x <= q.x1 - r && z >= q.z0 + r && z <= q.z1 - r) { ok = true; break; }
  if (!ok) for (const d of DOORS) if (doorSpan(d, x, z, r)) { if (shut && shut.has(d.id)) return false; ok = true; break; }
  if (!ok) return false;
  for (const p of PROPS) if (!(fly && p.h <= 1.5) && Math.abs(x - p.x) < p.w + r && Math.abs(z - p.z) < p.d + r) return false;
  return true;
}
export function slide(o, dx, dz, r, shut, fly) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .15)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) { if (walk(o.x + dx, o.z, r, shut, fly)) o.x += dx; if (walk(o.x, o.z + dz, r, shut, fly)) o.z += dz; }
}
export function sight(ax, az, bx, bz, shut) {
  const L = Math.hypot(bx - ax, bz - az); if (L > 60) return false;
  const n = Math.ceil(L / .3); let last = null;
  for (let i = 1; i < n; i++) {
    const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
    if (last && x > last.x0 + .1 && x < last.x1 - .1 && z > last.z0 + .1 && z < last.z1 - .1) { } else {
      const q = ROOMS.find(q => x > q.x0 + .1 && x < q.x1 - .1 && z > q.z0 + .1 && z < q.z1 - .1);
      if (q) last = q; else { const d = DOORS.find(d => doorSpan(d, x, z, 0) || (d.ax === 'x' ? Math.abs(x - d.x) < d.w / 2 && Math.abs(z - d.z) < .2 : Math.abs(z - d.z) < d.w / 2 && Math.abs(x - d.x) < .2)); if (!d || (shut && shut.has(d.id))) return false; }
    }
    for (const p of PROPS) if (p.h > 1.5 && Math.abs(x - p.x) < p.w && Math.abs(z - p.z) < p.d) return false;
  }
  return true;
}
// Navigation: one half metre grid per zone, built once
const C = .5, grids = {};
function grid(zone) {
  if (grids[zone]) return grids[zone];
  const rs = ROOMS.filter(r => r.zone === zone), x0 = Math.min(...rs.map(r => r.x0)), z0 = Math.min(...rs.map(r => r.z0)), W = Math.ceil((Math.max(...rs.map(r => r.x1)) - x0) / C), H = Math.ceil((Math.max(...rs.map(r => r.z1)) - z0) / C);
  const ok = new Uint8Array(W * H), door = new Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C; if (walk(x, z, .38)) { ok[j * W + i] = 1; door[j * W + i] = DOORS.find(d => Math.hypot(d.x - x, d.z - z) < .8)?.id; } }
  return grids[zone] = { x0, z0, W, H, ok, door, g: new Float32Array(W * H), from: new Int32Array(W * H), mark: new Int32Array(W * H), run: 0 };
}
function near(G, x, z) {
  const i = Math.floor((x - G.x0) / C), j = Math.floor((z - G.z0) / C); let best = -1, bd = 1e9;
  for (let r = 0; r < 7; r++) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= G.W || v >= G.H || !G.ok[v * G.W + u]) continue; const d = (G.x0 + (u + .5) * C - x) ** 2 + (G.z0 + (v + .5) * C - z) ** 2; if (d < bd) { bd = d; best = v * G.W + u; } } if (best >= 0) return best; }
  return best;
}
// cost(x, z) lets each mind price danger differently; blocked doors cost extra or are impassable
export function findPath(ax, az, bx, bz, { shut, doorCost = Infinity, cost } = {}) {
  const zone = zoneOf(ax); if (zoneOf(bx) !== zone) return null;
  const G = grid(zone), s = near(G, ax, az), t = near(G, bx, bz); if (s < 0 || t < 0) return null;
  const run = ++G.run, { W, g, from, mark, ok, door } = G, tx = t % W, tz = (t / W) | 0, heap = [], hk = [];
  const push = (n, k) => { let i = heap.length; heap.push(n); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; heap[i] = heap[p]; hk[i] = hk[p]; i = p; } heap[i] = n; hk[i] = k; };
  const pop = () => { const r = heap[0], n = heap.pop(), k = hk.pop(), L = heap.length; if (L) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; heap[i] = heap[c]; hk[i] = hk[c]; i = c; } heap[i] = n; hk[i] = k; } return r; };
  const h = n => { const dx = Math.abs(n % W - tx), dz = Math.abs(((n / W) | 0) - tz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  mark[s] = run; g[s] = 0; from[s] = -1; push(s, h(s)); let found = false, it = 0;
  while (heap.length && it++ < 20000) {
    const n = pop(); if (n === t) { found = true; break; }
    const x = n % W, z = (n / W) | 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      if (!a && !b) continue; const u = x + a, v = z + b; if (u < 0 || v < 0 || u >= W || v >= G.H) continue; const m = v * W + u; if (!ok[m]) continue;
      if (a && b && !(ok[z * W + u] && ok[v * W + x])) continue;
      let c = a && b ? 1.414 : 1; if (shut && door[m] && shut.has(door[m])) { if (doorCost === Infinity) continue; c += doorCost; }
      if (cost) c += cost(G.x0 + (u + .5) * C, G.z0 + (v + .5) * C);
      const k = g[n] + c; if (mark[m] !== run || k < g[m] - 1e-4) { mark[m] = run; g[m] = k; from[m] = n; push(m, k + h(m)); }
    }
  }
  if (!found) return null;
  const pts = []; for (let n = t; n >= 0; n = from[n]) pts.push([G.x0 + (n % W + .5) * C, G.z0 + (((n / W) | 0) + .5) * C]); pts.reverse();
  const out = []; let i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + (cost ? 6 : 16)); while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
  if (walk(bx, bz, .34)) out.push([bx, bz]); return out.length ? out : [[bx, bz]];
}
function clear(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .25); for (let i = 1; i < n; i++) if (!walk(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .37)) return false; return true; }
