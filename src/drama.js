// What makes two missions different: crew votes, faults, sightings, copies that walk along, and the roll call that catches them.
import { ROLES, VOTES, FAULTS, LINES, ECHO } from './story.js';
import { ROOM, roomAt, zoneOf, slide, sight, findPath, walk } from './world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ang = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const place = (S, p) => roomAt(p.x, p.z)?.name || 'Outside';

// ---- votes
export function ask(S, id) {
  const s = S.s; if (s.pick[id] != null || s.vote) return; const at = {}; for (const p of S.alive()) at[p.r] = s.t + 2.5 + S.rnd() * 6;
  s.vote = { id, until: s.t + 14, v: {}, at }; S.emit('ask', { id });
}
export function cast(S, r, i) { const v = S.s.vote; if (!v || (i !== 0 && i !== 1)) return false; v.v[r] = i; return true; }
function count(S) {
  const s = S.s, v = s.vote, q = VOTES[v.id], crew = S.alive();
  for (const p of crew) if (!p.human && v.v[p.r] == null && s.t > v.at[p.r]) { // a bot has its own view, and listens a little to people who already chose
    const said = crew.filter(o => o.human && v.v[o.r] != null), pull = said.length ? said.reduce((n, o) => n + 1 - v.v[o.r], 0) / said.length : q.lean[p.r];
    v.v[p.r] = S.rnd() < q.lean[p.r] * .6 + pull * .4 ? 0 : 1;
  }
  const all = crew.every(p => v.v[p.r] != null); if (all) v.until = Math.min(v.until, s.t + 1.2); if (s.t < v.until) return;
  const n = [0, 1].map(i => Object.values(v.v).filter(x => x === i).length), human = crew.find(p => p.human && v.v[p.r] != null);
  const i = n[0] === n[1] ? human ? v.v[human.r] : S.rnd() < .5 ? 0 : 1 : n[0] > n[1] ? 0 : 1; s.pick[v.id] = i; s.vote = null; S.emit('voted', { id: v.id, i, n });
}

// ---- faults: a short job for whoever is closest
function faults(S) {
  const s = S.s, F = FAULTS[S.phase.id], f = s.fault;
  if (!f) { if (!F || s.faulted === s.ph || s.vote || s.pt < s.faultAt || S.phase.tasks.some(t => t.after[0] === '*' && s.done[t.id])) return; s.faulted = s.ph; s.fault = { ...F, after: [], t0: s.t, until: s.t + 45 }; if (F.dark) s.dark = F.dark; S.emit('fault', { on: 1, text: F.call }); return; }
  if (s.t > f.until) { s.fault = null; s.dark = 0; if (f.fail.pick) s.pick[f.fail.pick[0]] = f.fail.pick[1]; S.emit('fault', { text: f.fail.text }); }
}
export function fixed(S, p) { const s = S.s; s.fault = null; s.dark = 0; if (p) S.stat(p.r, 'tasks'); S.emit('fault', { ok: 1, by: p?.r, text: 'Fixed' }); }

// ---- sightings: something stands there, and is gone when you look again
function sightings(S, dt) {
  const s = S.s, id = S.phase.id; if (s.omened === s.ph || s.pt < s.omenAt || s.vote) return;
  if (id === 'launch') { s.omened = s.ph; s.dark = .85; s.flick = s.t + 1.1; S.emit('flick'); return; }
  if (!['hull', 'europa', 'breach'].includes(id) || s.k.length) return;
  if (id === 'breach' && s.omenPart !== 1 && s.pt > 45) { // first the voice, later the shape
    s.omenPart = 1; s.omenAt = s.pt + 22 + S.rnd() * 20; const r = S.pick(S.alive().filter(p => !p.human).map(p => p.r)); if (!r) return; s.q.push({ t: s.t, from: r, text: S.pick(ECHO) }, { t: s.t + 3.4, from: r, text: 'That was not me.' }); return;
  }
  const seers = S.alive().filter(p => p.human), p = S.pick(seers.length ? seers : S.alive());
  for (let i = 0; i < 14; i++) { const a = p.yaw + (S.rnd() - .5) * 1.5, d = 9 + S.rnd() * 8, x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (zoneOf(x) !== zoneOf(p.x) || !walk(x, z, .4) || !sight(p.x, p.z, x, z, S.shut()) || S.alive().some(q => dist(q, { x, z }) < 7.5)) continue; const k = S.spawnAt(x, z, Math.floor(S.rnd() * 3)); k.st = 'omen'; k.yaw = ang(k, p); k.until = s.t + 10; k.seen = 0; s.omened = s.ph; return; }
  s.omenAt = s.pt + .5; if (s.pt > 110) s.omened = s.ph;
}
export function omen(S, k, dt) {
  const s = S.s; if (S.alive().some(p => off(p.yaw, ang(p, k)) < .3 && sight(p.x, p.z, k.x, k.z, S.shut()) && p.human)) k.seen += dt;
  if (k.seen > 1.1 || s.t > k.until || S.alive().some(p => dist(p, k) < 6.5)) { k.st = 'dead'; S.emit('omen', { x: k.x, z: k.z, seen: k.seen > .2 }); const b = S.alive().find(p => !p.human && dist(p, k) < 20); if (b && S.rnd() < .6) S.say(b.r, 'noise'); }
}

// ---- a copy that keeps calm: it follows, talks, waits for someone who is alone, and wants a seat
export function calm(S, k, dt, prey) {
  const s = S.s, near = [...prey].sort((a, b) => dist(k, a) - dist(k, b))[0]; if (!near) return; const d = dist(k, near), lone = !S.alive().some(q => q !== near && dist(q, near) < 8);
  if (d < 3 && lone) { k.nerve = (k.nerve || 0) + dt; if (k.nerve > 4) { k.calm = false; S.expose(k); k.st = 'chase'; k.tgt = near.r; k.last = { x: near.x, z: near.z, t: s.t }; return; } } else k.nerve = 0;
  if (s.t > (k.sayT ||= s.t + 8 + S.rnd() * 14)) { k.sayT = s.t + 26 + S.rnd() * 24; s.q.push({ t: s.t, from: k.mimic, text: S.pick(LINES.copy[s.p[k.mimic].st === 'dead' ? 'dead' : 'live']) }); }
  const board = s.pt > 110 || S.aboard().length > 0, seat = { x: -19.2 - (k.id % 3) * .8, z: 38.9 - (k.id % 2) * 1.8 }, g = board ? seat : near, keep = board ? .4 : 2.4;
  k.re -= dt; if (k.re <= 0) { k.re = .9; if (dist(k, g) > keep) S.goto(k, g.x, g.z); else k.path = null; }
  const w = k.path?.[0]; if (!w) { const t = ang(k, near) - k.yaw; k.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 3); return; }
  const dx = w[0] - k.x, dz = w[1] - k.z, L = Math.hypot(dx, dz), sp = dist(k, g) > 8 ? 4 : board ? 3 : 2.3; if (L < .25) { k.path.shift(); return; } k.yaw = Math.atan2(-dx, -dz); slide(k, dx / L * sp * dt, dz / L * sp * dt, .28, S.shut());
}

// ---- roll call: everybody names a room. Two answers for one name means one of them is not a person
export function roll(S, p) {
  const s = S.s; if (s.t < s.rollT || p.st !== 'ok') return false; s.rollT = s.t + 20; s.rolled = s.t;
  const L = S.alive().map(q => ({ from: q.r, text: (q.st === 'down' ? 'Down. ' : '') + (q.r === 'joe' && S.hot && (q.carry === 'case' || q.carry === 'keycase') ? ROOM[S.pick(['engine', 'med', 'nav', 'quarters'])].name : place(S, q)) }));
  for (const k of s.k) if (k.mimic) L.push({ from: k.mimic, text: place(S, k) });
  const twice = s.k.some(k => k.mimic); for (const q of S.alive()) if (q.ai && twice) q.ai.wary = s.t + 45;
  s.q.push({ t: s.t, from: p.r, text: 'Count off.', roll: 1 }); let t = s.t; while (L.length) s.q.push({ t: t += .8, ...L.splice(Math.floor(S.rnd() * L.length), 1)[0], roll: 1 }); return true;
}
export const extra = S => S.s.k.find(k => k.mimic && k.st !== 'dead' && roomAt(k.x, k.z)?.id === 'craft');

export function drama(S, dt) {
  const s = S.s; if (s.q.length) { const now = s.q.filter(m => m.t <= s.t); if (now.length) { s.q = s.q.filter(m => m.t > s.t); for (const { from, text, roll, to } of now) S.emit('line', { from, text, roll, to }); } }
  if (s.flick && s.t > s.flick) { s.flick = 0; s.dark = 0; } if (s.vote) count(S); faults(S); sightings(S, dt);
}
