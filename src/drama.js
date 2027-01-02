// What makes two missions different: crew votes, faults, sightings, copies that walk along, and the roll call that catches them.
import { ROLES, VOTES, ECHO, INFO, CHATS, INCIDENTS } from './story.js';
import { ROOM, DOORS, VENTS, roomAt, zoneOf, slide, sight, findPath, walk } from './world.js';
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
    const said = crew.filter(o => o.human && v.v[o.r] != null), pull = said.length ? said.reduce((n, o) => n + 1 - v.v[o.r], 0) / said.length : s.mode === 'joe' ? .5 : q.lean[p.r];
    v.v[p.r] = S.rnd() < (s.mode === 'joe' ? .5 : q.lean[p.r]) * .6 + pull * .4 ? 0 : 1;
  }
  const all = crew.every(p => v.v[p.r] != null); if (all) v.until = Math.min(v.until, s.t + 1.2); if (s.t < v.until) return;
  const n = [0, 1].map(i => Object.values(v.v).filter(x => x === i).length), human = crew.find(p => p.human && v.v[p.r] != null);
  const i = n[0] === n[1] ? human ? v.v[human.r] : S.rnd() < .5 ? 0 : 1 : n[0] > n[1] ? 0 : 1; s.pick[v.id] = i; s.vote = null; if (v.id === 'plate' && i === 0) for (const q of ['v3', 'v5', 'v8', 'v9']) s.vents[q] = 1e9; S.emit('voted', { id: v.id, i, n });
}

// ---- faults: a short job for whoever is closest
export function trouble(S, F) { const s = S.s; if (!F || s.fault) return false; s.faulted = s.ph; s.fault = { ...F, after: [], t0: s.t, until: s.t + 42 }; if (F.dark) s.dark = F.dark; S.emit('fault', { on: 1, text: F.call }); return true; }
function faults(S) {
  const s = S.s, F = S.plan.faults[S.phase.id], f = s.fault;
  if (!f) { if (F && s.faulted !== s.ph && !s.vote && s.pt > s.faultAt && !S.phase.tasks.some(t => t.after[0] === '*' && s.done[t.id])) trouble(S, F); return; }
  if (s.t > f.until) { s.fault = null; if (f.dark) s.dark = S.hot ? .45 : S.phase.dark || 0; if (f.fail.pick) s.pick[f.fail.pick[0]] = f.fail.pick[1]; S.emit('fault', { text: f.fail.text }); }
}
export function fixed(S, p) { const s = S.s; s.fault = null; s.dark = S.hot ? (s.ph === 6 ? [.06, .5][s.pick.battery] ?? .35 : 0) : S.phase.dark || 0; if (p) S.stat(p.r, 'tasks'); S.emit('fault', { ok: 1, by: p?.r, text: 'Fixed' }); }

// ---- incidents: something goes wrong with the ship itself, and passes
function incidents(S, dt) {
  const s = S.s, E = S.plan.events.filter(e => e.ph === s.ph), e = E[s.incN]; let c = s.inc;
  if (!c) { if (e && s.pt > e.at && !s.vote) { s.incN++; incident(S, e.k, e.room); } if (S.tw('locks') && s.t > (s.lockT ||= s.t + 20)) { s.lockT = s.t + 18 + S.rnd() * 16; shutDoors(S, 1, 9); } return; }
  if (s.t > c.until) { s.inc = null; if (c.k === 'surge') s.dark = c.was; S.emit('incident', { off: 1, i: c.k }); return; }
  if (c.k === 'fire') { const put = S.alive().filter(p => p.st === 'ok' && roomAt(p.x, p.z)?.id === c.room); for (const p of put) { if (Math.hypot(p.x - c.x, p.z - c.z) < 1.7 && S.rnd() < dt * 1.1) S.hurt(p, 5); } for (const k of s.k) if (Math.hypot(k.x - c.x, k.z - c.z) < 1.9) k.hp -= dt * 9; }
  if (c.k === 'surge') s.dark = Math.sin(s.t * 9) * Math.sin(s.t * 3.7) > .1 ? .9 : .15;
}
function shutDoors(S, n, t) { const s = S.s, L = DOORS.filter(d => d.id !== 'd25' && !(s.doors[d.id] > s.t) && ![...S.alive(), ...s.k].some(q => dist(q, d) < 1.3)); for (let i = 0; i < n && L.length; i++) { const d = L.splice(Math.floor(S.rnd() * L.length), 1)[0]; s.doors[d.id] = s.t + t; S.emit('lock', { d: d.id }); } }
export function incident(S, k, room = 'cargo') {
  const s = S.s, R = ROOM[room]; if (s.inc || !R) return false; let x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; for (let i = 0; i < 30; i++) { const a = R.x0 + 1.4 + S.rnd() * (R.x1 - R.x0 - 2.8), b = R.z0 + 1.4 + S.rnd() * (R.z1 - R.z0 - 2.8); if (walk(a, b, .5)) { x = a; z = b; break; } }
  s.inc = { k, room, x: +x.toFixed(1), z: +z.toFixed(1), t: s.t, until: s.t + { fire: 34, gravity: 15, lockdown: 12, static: 26, surge: 9 }[k], was: s.dark }; if (k === 'lockdown') shutDoors(S, 4, 12); S.emit('incident', { i: k, x, z, text: INCIDENTS[k].replace('{r}', R.name) }); return true;
}

// ---- small talk between people who stand together and have nothing better to do
function chats(S) {
  const s = S.s; if (S.hot || s.ph === 3 || s.vote || s.q.length || s.pt > S.phase.max - 12 || S.phase.tasks.every(t => s.done[t.id] || t.opt) || s.t < (s.chatT ||= s.t + 9 + S.rnd() * 8) || S.phase.tasks.some(t => ['gather', 'group'].includes(t.kind) && S.open(t))) return; s.chatT = s.t + 3;
  const told = s.told ||= [], L = CHATS.map((c, i) => i).filter(i => !told.includes(i) && CHATS[i].every(([r]) => { const p = s.p[r], a = s.p[CHATS[i][0][0]]; return p.st === 'ok' && !p.human && dist(p, a) < 6.5 && roomAt(p.x, p.z) === roomAt(a.x, a.z); })); if (!L.length) return;
  const i = S.pick(L); told.push(i); s.chatT = s.t + 20 + S.rnd() * 16; let t = 0; for (const [r, text] of CHATS[i]) { S.tell(r, text, t, { chat: 1 }); t += 1.3 + text.length * .05; } const A = s.p[CHATS[i][0][0]], Z = s.p[CHATS[i][1][0]]; for (const [p, q] of [[A, Z], [Z, A]]) if (p.ai) p.ai.face = { r: q.r, t: s.t + t };
}

// ---- who is Joe? More than half of the crew has to point at the same person
export function bond(p, r, n) { if (p.ai) p.ai.trust[r] = Math.max(0, Math.min(1, (p.ai.trust[r] ?? .7) + n)); }
export function accuse(S, r, x) {
  const s = S.s, p = s.p[x]; if (s.mode !== 'joe' || !p || r === x || !S.hot || s.cleared[x] || s.joeTurned) return false; s.blame[r] = x; S.emit('blame', { r, x });
  const crew = S.alive().filter(q => q.r !== x), n = crew.filter(q => s.blame[q.r] === x).length; if (n <= crew.length / 2) return true;
  s.blame = {}; s.cleared[x] = 1; if (p.j === 'joe') { s.joeTurned = true; s.found = 1; S.emit('caught', { r: x }); S.say(x, 'turned'); } else { S.emit('wrong', { r: x }); for (const q of crew) bond(q, x, .35); } return true;
}

// ---- sightings: something stands there, and is gone when you look again
function sightings(S, dt) {
  const s = S.s, id = S.phase.id; if (s.omened === s.ph || s.pt < s.omenAt || s.vote) return;
  if (id === 'launch') { s.omened = s.ph; s.dark = .85; s.flick = s.t + 1.1; S.emit('flick'); return; }
  if (!['hull', 'watch', 'callisto', 'breach'].includes(id) || s.k.length) return;
  if (id === 'breach' && s.omenPart !== 1 && s.pt > 45) { // first the voice, later the shape
    s.omenPart = 1; s.omenAt = s.pt + 22 + S.rnd() * 20; const r = S.pick(S.alive().filter(p => !p.human).map(p => p.r)); if (!r) return; s.q.push({ t: s.t, from: r, text: S.pick(ECHO) }, { t: s.t + 3.4, from: r, text: S.pick(['That wasn\'t me.', 'Who said that?', 'I didn\'t say that.']) }); return;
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
  if (s.t > (k.sayT ||= s.t + 8 + S.rnd() * 14)) { k.sayT = s.t + 26 + S.rnd() * 24; s.q.push({ t: s.t, from: k.mimic, text: copyLine(S, k), copy: 1 }); }
  const board = s.pt > 110 || S.aboard().length > 0, seat = { x: -19.2 - (k.id % 3) * .8, z: 38.9 - (k.id % 2) * 1.8 }, g = board ? seat : near, keep = board ? .4 : 2.4;
  k.re -= dt; if (k.re <= 0) { k.re = .9; if (dist(k, g) > keep) S.goto(k, g.x, g.z); else k.path = null; }
  const w = k.path?.[0]; if (!w) { const t = ang(k, near) - k.yaw; k.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 3); return; }
  const dx = w[0] - k.x, dz = w[1] - k.z, L = Math.hypot(dx, dz), sp = dist(k, g) > 8 ? 4 : board ? 3 : 2.3; if (L < .25) { k.path.shift(); return; } k.yaw = Math.atan2(-dx, -dz); slide(k, dx / L * sp * dt, dz / L * sp * dt, .28, S.shut());
}

function copyLine(S, k) { const key = S.s.p[k.mimic].st === 'dead' ? 'dead' : 'live'; return S.line(key, 'copy'); }

// ---- roll call: everybody names a room. Two answers for one name means one of them is not a person
export function roll(S, p) {
  const s = S.s; if (s.t < s.rollT || p.st !== 'ok') return false; s.rollT = s.t + 20; s.rolled = s.t;
  const L = S.alive().map(q => ({ from: q.r, text: (q.st === 'down' ? 'Down. ' : '') + (q.j === 'joe' && S.hot && (q.carry === 'case' || q.carry === 'keycase') ? ROOM[S.pick(['engine', 'med', 'nav', 'quarters'])].name : place(S, q)) }));
  for (const k of s.k) if (k.mimic) L.push({ from: k.mimic, text: place(S, k), copy: 1 });
  const twice = s.k.some(k => k.mimic); for (const q of S.alive()) if (q.ai && twice) { q.ai.wary = s.t + 45; }
  s.q.push({ t: s.t, from: p.r, text: 'Count off.', roll: 1 }); let t = s.t; while (L.length) s.q.push({ t: t += .8, ...L.splice(Math.floor(S.rnd() * L.length), 1)[0], roll: 1 }); return true;
}
export const extra = S => S.s.k.find(k => k.mimic && k.st !== 'dead' && roomAt(k.x, k.z)?.id === 'craft');

export function drama(S, dt) {
  const s = S.s; if (s.q.length && s.ph !== 5) for (const m of s.q.filter(m => m.t <= s.t).sort((a, b) => (b.pri || 1) - (a.pri || 1))) { // whoever is most urgent goes first
    if (!s.q.includes(m)) continue; const { from, text, roll, to, chat, copy, call, pri = 1, max = S.hot ? 6 : 14 } = m, p = s.p[from], gone = !copy && !call?.fake && ['dead', 'gone'].includes(p?.st); if (chat && (p?.st !== 'ok' || S.hot)) { s.q = s.q.filter(m => !m.chat); continue; }
    const wait = !to && !roll && (!S.free(pri) || (!chat && pri < 2 && S.chatting)); if (wait && (chat || s.t - m.t < max) && !gone) continue; s.q = s.q.filter(q => q !== m); if (wait || gone) continue;
    if (call) { S.air(call, pri); continue; } const l = { from, text, roll, to, copy }; if (to) S.emit('line', l); else S.speak('line', l); if (p?.ai && !p.busy && !roll) p.ge = [S.pick(['talk', 'talk', 'nod', 'shrug', 'point']), +s.t.toFixed(2), S.rnd() < .5 ? 1 : -1];
  }
  if (s.flick && s.t > s.flick) { s.flick = 0; s.dark = S.phase.dark || 0; } if (s.vote) count(S); faults(S); incidents(S, dt); chats(S); sightings(S, dt);
}
