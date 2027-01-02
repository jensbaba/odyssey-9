// Authoritative simulation. All state lives in this.s as plain data, so it can be saved, sent and resumed on another device.
import { PHASES, ROLES, LINES, URGENT, INFO, TAPE, FAULTS, LOOKS } from './story.js'; import { plan, deal } from './plan.js';
import { STATION, LOCKERS, DOORS, DOOR, VENTS, VENT, ROOM, ROOMS, roomAt, zoneOf, slide, sight, findPath, walk, girth } from './world.js';
import { think } from './ai.js'; import { drama, ask, cast, fixed, trouble, omen, calm, roll, extra, accuse, bond } from './drama.js';
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
export const angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const TAPES = [[-8.2, -21.4], [2.6, -21.2], [-6.2, -5], [6.2, -12.8], [-8.2, 1.4], [-2.2, 9.2], [2.3, 9.2], [7.2, 15.6], [-7.2, 24.8], [-9.2, 38.5], [9, 34.6], [-8, -10], [8, -3.5], [-9, 27], [9, 28], [4, -31]]; // floor spots away from the work
const HATCH = { id: 'hatch', room: 'airlock', x: 12, z: 38 }; // where they come in
// Where to point a camera: a place, or a direction far away. 'crew' is whoever stands closest
export const AIM = { earth: [0, 9, -60], jupiter: [-60, 160, -420, 1], europa: [260, 90, -330, 1], scratches: [107.4, .6, 6.7], dish: [113, 3.2, -13], ridge: [262, 5, 4], tracks: [234, .3, 20], lock: [251, 5, 0], wreck: [241, 1.3, -22.5], vent: [222, 2, -26], reactor: [0, 1.6, 20], screen: [-8.6, 1.4, -24] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SPAWN = { hub: [0, -10.5], bridge: [0, -33], hull: [103, 0], callisto: [209.5, 0], quarters: [-4.5, 7] };

const LATCH = .3; // how often he is allowed to reach it
// {in} in a line becomes the place where it happens
const PLAIN = { security: 1, nav: 1, quarters: 1, med: 1, engine: 1 }, SPOT = { bridge: 'on the bridge', hub: 'in the hub', cargo: 'in Cargo', airlock: 'in the airlock', bay: 'in the bay', craft: 'in the pod', hull: 'on the hull', callisto: 'out here' };
export const where = (text, at) => { const r = roomAt(at.x, at.z), w = !r ? 'over here' : SPOT[r.id] || `in ${PLAIN[r.id] ? '' : 'the '}${r.name}`; return text.replace(/(^|[.!?] )?\{in\}/g, (_, a) => a == null ? w : a + w[0].toUpperCase() + w.slice(1)); };
export class Sim {
  constructor(opt = {}, saved) {
    if (saved) { this.s = saved; this.ev = []; return; }
    const { seed = Date.now() % 1e9, humans = [], diff = 1, mode = 'classic', force = '' } = opt, jobs = deal(seed, mode), who = Object.fromEntries(ROLES.map(r => [jobs[r], r]));
    this.ev = [];
    this.s = { seed, mode, force, who, said: {}, rs: seed | 0, t: 0, pt: 0, ph: 0, diff, p: {}, k: [], kid: 0, done: {}, prog: {}, doors: {}, vents: {}, loop: 0, entrance: null, noises: [], decoy: null, radio: null, sys: { o2: 0, relay: false }, stowed: null, launch: 0, lever: null, joeTurned: false, end: null, wait: 0, first: false, stats: {}, photos: [], cam: who.mateo, nextSpawn: 0, dark: 0, yell: null, item: { o2a: 1, o2b: 1 }, pick: {}, vote: null, fault: null, faultAt: 0, omenAt: 0, q: [], rollT: 0, tapes: [], looked: {}, incN: 0, inc: null, hurry: 0, blame: {}, cleared: {}, snap: null, know: {}, lk: {} };
    for (const r of ROLES) this.s.know[r] = { t: 0, st: 'ok' };
    const at = [...TAPES]; for (let i = 0; i < 2; i++) { const [x, z] = at.splice(Math.floor(this.rnd() * at.length), 1)[0]; this.s.tapes.push({ x, z, got: 0 }); }
    for (const r of ROLES) this.s.p[r] = { r, j: jobs[r], human: humans.includes(r), x: 0, z: 0, yaw: 0, pitch: 0, mv: 0, hp: 100, st: 'ok', bleed: 0, grab: 0, mash: 0, stam: 1, carry: null, gun: false, ammo: 288, mag: 96, warm: 0, rl: 0, shot: false, film: 30, fire: false, cd: [0, 0, 0, 0, 0], light: true, crouch: false, busy: null, seen: 0, aboard: false, bash: 0, ai: null };
    const late = this.rnd(); this.s.fate = late < LATCH ? 999 : late < .94 ? 18 + this.rnd() * 38 : 0; this.enter(0);
  }
  rnd() { let t = this.s.rs = (this.s.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  emit(k, o = {}) { if (k === 'radio' || k === 'line') this.heard(o.from, o.copy || o.fake); const { copy, fake, ...x } = o; this.ev.push({ k, ...x }); }
  locker(r, on) { const s = this.s; if (!!s.lk[r] === !!on) return; if (on) s.lk[r] = 1; else delete s.lk[r]; this.emit('door', { x: LOCKERS[r].x, z: LOCKERS[r].z, on }); }
  // A locker shuts when its owner walks away. The crew looks into its own while there is nothing to fear
  lockers() {
    for (const r in LOCKERS) { const p = this.s.p[r], d = p.st === 'ok' ? dist(p, LOCKERS[r]) : 99, work = r === 'mateo' && ROLES.some(q => this.s.p[q].busy?.id === 'locker'); if (work || (!p.human && d < .7 && !p.busy && !this.hot)) this.locker(r, 1); else if (d > 1.9 || (!p.human && (this.hot || d > 1.2))) this.locker(r, 0); }
  }
  // What the crew knows about each other: when somebody was last heard, and whether a body was found. A copy or a fake call counts as a sign of life
  heard(r, lie) { const q = this.s.know[r]; if (!q || q.st === 'dead') return; q.t = this.s.t; if (lie && this.s.p[r].st === 'dead') q.st = 'ok'; }
  aware() {
    const s = this.s; for (const r of ROLES) {
      const p = s.p[r], q = s.know[r]; if (p.st === 'ok') { if (q.st !== 'ok') Object.assign(q, { t: s.t, st: 'ok' }); continue; } if (p.st === 'down') { q.st = 'down'; continue; } if (p.st !== 'dead' || q.st === 'dead' || s.ph === 5) continue;
      const by = this.alive().find(o => o.st === 'ok' && zoneOf(o.x) === zoneOf(p.x) && dist(o, p) < 8 && angDiff(o.yaw, angTo(o, p)) < .9 && sight(o.x, o.z, p.x, p.z, this.shut())); if (!by) continue;
      q.st = 'dead'; this.emit('found', { r, by: by.r }); if (!by.human && by.j !== 'joe') this.say(by.r, 'lost', { n: r });
    }
  }
  get plan() { const s = this.s; return plan(s.seed, s.mode, s.force); }
  get phase() { return this.plan.P[this.s.ph]; }
  J(job) { return this.s.p[this.s.who[job]]; }
  // O Algo rarely makes it. When nobody plays him, eight missions out of ten are against him. In some of those (fate 999) they let him get as far as the latch
  doomed(p) { return p.r === 'mateo' && !p.human && !!this.s.fate && this.s.ph === 6; }
  tw(k) { return this.hot && this.plan.tw.has(k); }
  get chatting() { return this.s.q.some(m => m.chat); }
  get hot() { return this.s.ph >= 4 && !this.s.end; }
  alive() { return ROLES.map(r => this.s.p[r]).filter(p => p.st === 'ok' || p.st === 'down'); }
  shut() { const o = new Set(); for (const d in this.s.doors) if (this.s.doors[d] > this.s.t) o.add(d); return o; }
  clock() { const c = this.phase.clock; return c ? c[0] + this.s.pt * c[1] : 0; }
  line(r, key, vars = {}) { // no line comes back before the others had their turn
    const L = LINES[key][r], k = key + r, used = this.s.said[k] ||= []; if (used.length >= L.length) used.splice(0, L.length - 1); const i = this.pick(L.map((_, i) => i).filter(i => !used.includes(i))) ?? 0; used.push(i);
    return where(L[i], vars.at || this.s.p[r] || {}).replaceAll('{n}', vars.n ? INFO[vars.n].short : 'them');
  }
  say(r, key, vars) { if (key === 'mimic' && vars.n === r) key = 'self'; // spoken line plus radio: every living crewmate hears it
    const p = this.s.p[r]; this.radio({ from: r, text: this.line(r, key, vars), x: p.x, z: p.z, room: roomAt(p.x, p.z)?.id, key, n: vars?.n, fake: false });
  }
  tell(r, text, t = 0, x = {}) { this.s.q.push({ t: this.s.t + t, from: r, text, ...x }); }
  // One voice at a time. What is urgent cuts in, the rest waits in s.q or is not said at all. A player is never held back
  free(pri) { const m = this.s.mic; return !m || this.s.t >= m.t || pri > m.p; }
  speak(k, m, pri = 1) { this.s.mic = { t: this.s.t + .9 + m.text.length * .045, p: pri }; this.emit(k, m); }
  air(m, pri) { this.s.radio = m; this.speak('radio', { from: m.from, text: m.text, clip: m.clip, fake: m.fake }, pri); }
  radio(m) {
    if (this.s.ph === 5) return; /* the cockpit recording has its own text */ m.t = this.s.t; const pri = m.clip || m.said ? 3 : URGENT[m.key] || 0, now = pri === 3 || this.free(pri); if (!now && !pri) return;
    if (now) this.air(m, pri); else this.s.q.push({ t: m.t, from: m.from, text: m.text, pri, call: m }); for (const q of this.alive()) if (q.ai && q.r !== m.from) (q.ai.inbox ||= []).push(m);
  }
  noise(x, z, r, by) { this.s.noises.push({ x, z, r, by, t: this.s.t }); }

  enter(i) {
    const s = this.s; s.q = []; s.lk = {}; s.ph = i; s.pt = 0; s.done = {}; s.prog = {}; s.wait = 0; s.fault = null; s.vote = null; s.faultAt = 22 + this.rnd() * 24; s.omenAt = 30 + this.rnd() * 30; s.k = i >= 5 ? s.k : []; s.snap = s.inc = null; s.incN = 0; s.hurry = 0; s.act = 0; const ph = this.phase; if (i < 5) s.dark = ph.dark || 0; if (i === 4) for (const r of ROLES) s.know[r].t = s.t;
    if (ph.spawn) { const at = this.places(ph); for (const r of ROLES) { const p = s.p[r]; if (p.carry === 'box') p.carry = null; Object.assign(p, { ...at[r], pitch: 0, hp: 100, st: 'ok', grab: 0, busy: null, bleed: 0 }); if (p.ai) p.ai.plan = null; } }
    if (ph.id === 'tape') { s.dark = 1; while (s.k.length < 5) this.spawn(); this.emit('tape'); }
    if (ph.id === 'evac') {
      s.dark = this.tw('dark') ? .75 : [.06, .5][s.pick.battery] ?? .35; if (s.pick.signal === 0) { s.done.x2 = 1; this.tell('jynxzi', 'Odyssey 9, your course came through. Go.', 4); }
      const up = r => s.p[s.who[r]].st !== 'dead' && s.who[r]; if (up('kreek')) this.tell(up('kreek'), this.pick(['The first pod is gone. The engine blew on start. One left.', 'Pod one is burning. Everyone to pod two.', 'We had two pods. Now we have one.']), 2); const w = this.pick(ROLES.filter(r => s.p[r].st !== 'dead')); if (w) this.tell(w, this.pick(['If somebody looks wrong, call a roll. Then shove them.', 'They copy the voice first and the face later. Count often.', 'Two people with one name? Shove both.']), 11);
      s.nextSpawn = s.t + 18; for (const p of this.alive()) { if (p.st === 'down') { p.st = 'ok'; p.grab = 0; } p.hp = Math.max(p.hp, 60); } const near = k => Math.min(99, ...this.alive().map(p => dist(p, k))), keep = [...s.k].sort((a, b) => near(a) - near(b)).slice(0, 3); s.k = s.k.filter(k => keep.includes(k)); for (const k of s.k) this.stun(k, 4); this.emit('evac');
    }
    this.emit('phase', { i }); if (ph.id === 'launch') this.say(this.pick(ROLES), 'start');
  }
  // Everybody starts at their own work, looking at it, with room to look past the others. On Callisto they walk out of the lander side by side
  places(ph) {
    const s = this.s, out = {}, [cx, cz] = SPAWN[ph.spawn], free = (x, z, r) => walk(x, z) && Object.entries(out).every(([o, q]) => Math.hypot(q.x - x, q.z - z) > (s.p[o].human || s.p[r].human ? 2.6 : 1.5));
    for (const r of [...ROLES].sort((a, b) => s.p[b].human - s.p[a].human)) {
      const n = ROLES.indexOf(r), p = s.p[r], spin = this.rnd() * 6.283, ring = (q, R, fit) => { for (const d of R) for (let i = 0; i < 16; i++) { const x = q.x + Math.cos(spin + i * .3927) * d, z = q.z + Math.sin(spin + i * .3927) * d; if (free(x, z, r) && fit(x, z)) return { x, z }; } };
      if (ph.spawn === 'callisto') { out[r] = { x: cx + 1.4 - Math.abs(n - 2) * .5, z: cz + (n - 2) * 1.9, yaw: -Math.PI / 2 }; continue; }
      const t = this.phase.tasks.find(t => t.who === p.j && !t.after.length && !t.hunt && !t.secret && !t.from), q = t && STATION[t.st], a = q && ring(q, p.human ? [2.6, 2, 3.2, 1.5] : [1.2, 1.7, 2.3], (x, z) => sight(x, z, q.x, q.z));
      if (a) { out[r] = { ...a, yaw: angTo(a, q) }; continue; } const c = { x: cx, z: cz }, b = ring(c, [1.6, 2.4, 3.4, 4.5], () => true) || c; out[r] = { ...b, yaw: angTo(c, { x: b.x + .01, z: b.z }) };
    }
    return out;
  }
  next() { const i = this.s.ph + 1; if (i < PHASES.length) this.enter(i); }

  // ---- tasks -------------------------------------------------------------
  open(t) {
    const d = this.s.done; if (d[t.id] || (t.from && this.s.pt < t.from)) return false;
    return t.after.every(a => a === '*' ? this.phase.tasks.every(q => q.id === t.id || q.after.includes('*') || this.phase.tasks.indexOf(q) > this.phase.tasks.indexOf(t) || d[q.id]) : d[a]);
  }
  tasksFor(r) { return [...(this.s.fault ? [this.s.fault] : []), ...this.phase.tasks.filter(t => this.open(t) && (!t.who || t.who === this.s.p[r].j))]; }
  taskAt(r, st) { return this.tasksFor(r).find(t => t.st === st && !['gather', 'group'].includes(t.kind)); }
  // Everything a player could start right now at arm's length
  options(p) {
    const s = this.s, o = []; if (p.st !== 'ok' || p.grab) return o;
    for (const q of this.alive()) if (q !== p && q.st === 'down' && dist(p, q) < 1.7) o.push({ id: 'p:' + q.r, text: 'Revive ' + INFO[q.r].short, dur: 4, kind: 'hold', d: 0 });
    if (p.human) LOOKS.forEach(([x, z], i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < 1.5 && !s.looked[p.r + i]) o.push({ id: 'n:' + i, text: 'Look', dur: .5, kind: 'hold', d: d + .6 }); });
    s.tapes.forEach((q, i) => { const d = dist(p, q); if (!q.got && p.human && d < 1.5) o.push({ id: 'f:' + i, text: 'Take the recording', dur: 1, kind: 'hold', d: d + .3 }); });
    if (p.human && !this.hot && dist(p, LOCKERS[p.r]) < 1) o.push({ id: 'own', text: s.lk[p.r] ? 'Close your locker' : 'Open your locker', dur: .1, kind: 'hold', d: dist(p, LOCKERS[p.r]) + .5 });
    if (s.inc?.k === 'fire' && dist(p, s.inc) < 2.7) o.push({ id: 'fire', text: 'Put out the fire', dur: 2.5, kind: 'hold', d: .1 });
    for (const id in STATION) {
      const st = STATION[id], d = dist(p, st); if (d > 1.7) continue; const t = this.taskAt(p.r, id);
      if (t) { if (t.kind === 'launch' && !this.canLaunch(p)) { o.push({ id, text: this.launchBlock(), no: 1, d }); continue; } if ((t.take && p.carry) || (t.kind === 'carry' && (p.carry || !s.item[t.item]))) continue; o.push({ id, text: t.text, dur: t.dur * (t.best && t.best === p.j ? .6 : 1) * (t.id === 'x3' && s.pick.plate === 1 ? .35 : 1) * (!p.human && s.hurry ? .55 : 1), kind: p.human && t.kind !== 'carry' && t.kind !== 'launch' ? t.kind : 'hold', task: t.id, d }); continue; }
      if (!this.hot) continue;
      if (id === 'load' && (p.carry === 'o2a' || p.carry === 'o2b')) o.push({ id, text: 'Load oxygen', dur: 2, kind: 'hold', d });
      else if (id === 'stow' && p.carry === 'keycase') o.push({ id, text: 'Hide the case', dur: 2, kind: 'hold', d });
      else if (id === 'stow' && s.stowed && (p.j !== 'joe' || s.joeTurned)) o.push({ id, text: p.j === 'joe' ? 'Let the Key out' : 'Search the hatch', dur: 3, kind: 'hold', d });
      else if (id === 'gun' && p.j === 'case' && !p.gun && s.pt + (s.ph > 4 ? 999 : 0) > 105) o.push({ id, text: 'Take the gun', dur: 2, kind: 'hold', d });
      else if (id === 'sample' && p.j === 'joe' && !p.carry && !s.stowed) o.push({ id, text: 'Take a case', dur: 2, kind: 'hold', d });
      else if (id === 'medcab' && p.hp < 95) o.push({ id, text: 'Heal', dur: s.pick.battery === 1 ? 1.5 : 3, kind: 'hold', d });
      else if (id === 'breaker' && p.j === 'joe' && !s.fault && s.t > (s.cutT || 0) && !s.joeTurned) o.push({ id, text: 'Cut the lights', dur: 2.5, kind: 'hold', d });
      else if (id === 'cams' && p.j !== 'speed') o.push({ id, text: 'Watch cameras', dur: .1, kind: 'cams', d });
      else if (id === 'lever' && s.launch > 0 && !s.sys.relay) o.push({ id, text: s.lever ? 'Take over the latch' : 'Hold the latch (you stay behind)', dur: 1, kind: 'hold', d });
    }
    return o.sort((a, b) => a.d - b.d);
  }
  seats() { return 3 + this.s.sys.o2; }
  aboard() { return this.alive().filter(p => roomAt(p.x, p.z)?.id === 'craft'); }
  canLaunch() { return this.phase.id === 'evac' && !this.s.launch && this.aboard().length <= this.seats(); }
  launchBlock() { return this.s.launch ? 'Launching' : `${this.aboard().length} aboard, oxygen for ${this.seats()}`; }
  finish(p, id) {
    const s = this.s, opt = this.options(p).find(o => o.id === id && !o.no); if (!opt) return;
    if (id.startsWith('p:')) { const q = s.p[id.slice(2)]; q.st = 'ok'; q.hp = 45; q.bleed = 0; this.stat(p.r, 'revives'); this.emit('revive', { r: q.r, by: p.r }); if (q.ai) { bond(q, p.r, .3); this.tell(q.r, this.line(q.r, 'thanks'), .8); } return; }
    if (id.startsWith('n:')) { const i = +id.slice(2); s.looked[p.r + i] = 1; this.emit('look', { to: p.r, text: LOOKS[i][2][(s.seed + i) % LOOKS[i][2].length] }); return; }
    if (id.startsWith('f:')) { s.tapes[+id.slice(2)].got = p.r; this.stat(p.r, 'tapes'); this.emit('file', { by: p.r }); return; }
    if (id === 'fire') { s.inc.until = 0; this.stat(p.r, 'tasks'); return; }
    if (opt.task === 'fault') return fixed(this, p);
    if (opt.task) return this.complete(this.phase.tasks.find(t => t.id === opt.task), p);
    if (id === 'load') { p.carry = null; s.sys.o2++; this.emit('note', { text: `Oxygen for ${this.seats()}` }); }
    else if (id === 'stow' && p.carry === 'keycase') { p.carry = null; s.stowed = { t: s.t }; this.emit('stow', { to: p.r }); }
    else if (id === 'stow' && p.j === 'joe') { s.stowed = null; s.redeemed = 1; this.emit('note', { text: `${INFO[p.r].short} let the Key out into space` }); }
    else if (id === 'stow') { s.stowed = null; this.stat(p.r, 'found'); this.emit('note', { text: `${INFO[p.r].short} found a Key in the hatch and ejected it` }); const j = this.J('joe'); if (s.mode !== 'joe') for (const q of this.alive()) if (q.ai && q !== j) q.ai.trust[j.r] = 0; if (j.ai) j.ai.caught = true; }
    else if (id === 'gun') this.fx('gun', p); else if (id === 'sample') this.fx('case', p);
    else if (id === 'breaker') { s.cutT = s.t + 75; trouble(this, FAULTS.cut); }
    else if (id === 'medcab') p.hp = 100;
    else if (id === 'lever') { s.lever = p.r; this.say(p.r, 'stay'); if (p.j === 'mateo') this.giveCamera(true); }
  }
  complete(t, p) {
    const s = this.s; if (s.done[t.id]) return; s.done[t.id] = p ? p.r : 1; if (p) this.stat(p.r, 'tasks');
    if (t.kind === 'photo' || t.kind === 'group') this.photo(t.shot, p); if (t.kind === 'group') s.leave = -3.8; // time to look at it before the next chapter
    if (t.kind === 'carry' && p) { p.carry = t.item; s.item[t.item] = 0; }
    if (p && t.take) p.carry = 'box'; if (p && t.drop && p.carry === 'box') p.carry = null; if (p && t.say && p.st === 'ok') this.tell(p.r, t.say, .5); if (t.fx) this.fx(t.fx, p); if (t.vote) { if (s.ph === 3) s.k = []; ask(this, t.vote); }
    if (t.id === 'x4') { s.sys.relay = true; this.emit('note', { text: 'Clamp relay fixed. Nobody has to stay' }); }
    if (t.id === 'x7') { s.launch = 14; this.emit('launching'); this.emit('note', { text: s.sys.relay ? 'Launch in 14' : 'Launch in 14. Someone has to hold the latch outside' }); }
    this.emit('task', { id: t.id, by: p?.r, secret: t.secret });
  }
  fx(k, p) {
    const s = this.s;
    if (k === 'gun') { const c = this.J('case'); c.gun = true; this.emit('note', { text: 'You have the gun', to: c.r }); }
    if (k === 'name') { const r = s.who.joe; for (const t of [.6, 2.4, 4.1]) this.tell('signal', INFO[r].short + '.', t, { to: r }); }
    if (k === 'case' && p) p.carry = 'case';
    if (k === 'locker' || k === 'knock') this.emit(k);
    if (k === 'entrance') this.openEntrance();
    if (k === 'wake') { this.emit('wake'); const n = 3 + Math.round(this.rnd() * 2); for (let i = 0; i < n; i++) this.spawnAt(250 + this.rnd() * 3, (i - (n - 1) / 2) * 4.4, i % 2 ? 1 : 0); }
  }
  openEntrance() { const s = this.s; if (s.entrance) return; s.entrance = 'hatch'; s.nextSpawn = s.t + 30; this.emit('entrance', { to: s.who.joe }); this.emit('bang', HATCH); }
  aimAt(p, shot) { // yaw and pitch from a person to the thing in the photograph
    let q = AIM[shot]; if (shot === 'crew') { const o = this.alive().filter(q => q !== p && zoneOf(q.x) === zoneOf(p.x)).sort((a, b) => dist(a, p) - dist(b, p)).find(q => dist(q, p) > 1); q = o && [o.x, 1.25, o.z]; } if (!q) return null; if (shot === 'jupiter' && zoneOf(p.x) === 'hull') q = [330, 60, 70, 1];
    const dx = q[0] - (q[3] ? 0 : p.x), dy = q[1] - (q[3] ? 0 : 1.62), dz = q[2] - (q[3] ? 0 : p.z); return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)) * (shot === 'jupiter' ? .85 : 1)];
  }
  photo(shot, by, quiet) { // who stands where, exactly as it is at this moment. Quiet: kept for the end, nobody gets to see it now
    const s = this.s, crew = this.alive().map(p => ({ r: p.r, x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: p.yaw, st: p.st, c: p.crouch ? 1 : 0, g: p.gun ? 1 : 0, mv: p.mv })), date = this.phase.date, seen = s.k.filter(k => k.st !== 'dead' && zoneOf(k.x) === zoneOf((by || this.J('mateo')).x)).map(k => ({ id: k.id, x: k.x, z: k.z }));
    if (shot === 'group' || shot === 'four') {
      const who = crew.filter(c => shot === 'group' || c.r !== by?.r), snap = shot === 'group' && s.snap || this.pose(who.map(c => c.r));
      for (const c of who) { const [x, z, low] = snap.at[c.r] || [0, -7.4], real = shot === 'group' && Math.abs(c.x) < 3.1 && c.z > -11.5 && c.z < -5.4; if (!real) { c.x = x; c.z = z; } c.c = c.c || (low && !s.p[c.r].human) ? 1 : 0; const to = angTo(c, { x: 0, z: -3.2 }); c.yaw = real && s.p[c.r].human ? c.yaw : to + (this.rnd() - .5) * .25; c.mv = 0; c.a = snap.act[c.r]; c.look = this.rnd() < .16 ? 1 : 0; c.blink = this.rnd() < .08 ? 1 : 0; } if (who.length > 1) for (let n = 0; n < 6; n++) for (const a of who) for (const b of who) { const d = dist(a, b); if (a !== b && d < .8) { const f = (.8 - d) / 2, ux = d > .01 ? (a.x - b.x) / d : 1; a.x += ux * f + .01; b.x -= ux * f; } }
      s.photos.push({ shot, date, ph: s.ph, dk: s.dark, cam: [0, 1.45, -3.2, 0, -.05], crew: who, odd: shot === 'group' && this.rnd() < .22 ? 1 + Math.floor(this.rnd() * 2) : 0 });
    } else if (by) { const a = by.human ? null : this.aimAt(by, shot); if (a) { by.yaw = a[0]; by.pitch = a[1]; } s.photos.push({ shot, date, ph: s.ph, dk: s.dark, by: by.r, cam: [+by.x.toFixed(2), 1.62, +by.z.toFixed(2), by.yaw, by.pitch], crew: crew.filter(c => c.r !== by.r), k: seen }); }
    else return; this.emit('photo', { i: s.photos.length - 1, by: by?.r, quiet });
  }
  pose(who) { // a loose arrangement in front of the tripod, never the same one
    const L = [...who].sort(() => this.rnd() - .5), n = L.length, kind = Math.floor(this.rnd() * 4), at = {}, act = {}; L.forEach((r, i) => { const u = i - (n - 1) / 2; at[r] = kind === 0 ? [u * .98, -7.3 - Math.abs(u) * .2] : kind === 1 ? [u * .9, -7.7 + Math.abs(u) * .32] : kind === 2 ? (i < 2 ? [(i - .5) * 1.25, -6.5, 1] : [(i - 2 - (n - 3) / 2) * 1.05, -7.7]) : [u * .82 + (this.rnd() - .5) * .25, -7.2 - (i % 2) * .75]; act[r] = this.pick({ mateo: ['thumbs', 'cheese', 'hips', 'salute'], case: ['cross', 'hips', 'thumbs', 'flex'], joe: ['cross', 'behind', 'none', 'hips'], speed: ['jump', 'flex', 'cheese', 'wave'], kreek: ['salute', 'thumbs', 'cross', 'none'] }[r]); }); return { at, act };
  }
  stat(r, k) { const o = this.s.stats[r] ||= {}; o[k] = (o[k] || 0) + 1; }
  giveCamera(force) { const s = this.s, m = this.J('mateo'), c = this.J('case'); if (s.cam === m.r && c.st === 'ok' && (force || dist(m, c) < 2.6)) { s.cam = c.r; this.emit('camera'); return true; } }

  // ---- player input ------------------------------------------------------
  input(r, i) { // position is reported by the owner of the character and checked for sanity
    const p = this.s.p[r]; if (!p || !p.human || i.ep !== this.s.ph) return; p.yaw = +i.yaw || 0; p.pitch = clamp(+i.pitch || 0, -1.5, 1.5); p.light = !!i.light; p.crouch = !!i.crouch; p.fire = !!i.fire && p.gun;
    if (p.st !== 'ok' || p.grab || p.pull || this.s.lever === r) { p.mv = 0; return; }
    const d = Math.hypot(i.x - p.x, i.z - p.z); if (d < 3.5 && walk(i.x, i.z, .28)) { p.x = +i.x; p.z = +i.z; } p.mv = clamp(+i.mv || 0, 0, 2);
  }
  act(r, a, x) {
    const s = this.s, p = s.p[r]; if (!p || p.st === 'dead' || p.st === 'gone') return false;
    if (a === 'use') { const o = this.options(p).find(o => o.id === x && !o.no); if (o?.id === 'own') this.locker(r, !s.lk[r]); else if (o) p.busy = { id: x, t: 0, dur: o.dur, mini: o.kind !== 'hold' }; return !!o; }
    if (a === 'stop') { p.busy = null; return; }
    if (a === 'done') { if (p.busy?.mini && p.busy.id === x) { p.busy = null; this.finish(p, x); } return; }
    if (a === 'mash') { if (p.grab && ++p.mash >= 9) { const k = s.k.find(k => k.id === p.grab); if (k) this.stun(k, 1.6); p.grab = 0; } return; }
    if (a === 'jump') return;
    if (p.st !== 'ok') return false;
    if (a === 'bash') { if (p.bash > s.t || p.grab) return; p.bash = s.t + 1.6; this.emit('bash', { r }); for (const k of s.k) if (dist(p, k) < 2 && angDiff(p.yaw, angTo(p, k)) < 1.1) { if (k.mimic) { this.stat(r, 'unmasked'); this.expose(k); } this.stun(k, 1.1); k.hp -= 12; } for (const q of this.alive()) if (q.grab && dist(p, q) < 2.2) { const k = s.k.find(k => k.id === q.grab); if (k) this.stun(k, 1.5); q.grab = 0; } for (const q of this.alive()) if (q !== p && q.st === 'ok' && dist(p, q) < 1.7 && angDiff(p.yaw, angTo(p, q)) < .8) this.emit('bump', { r: q.r }); return true; }
    if (a === 'vote') return cast(this, r, x); if (a === 'blame') return accuse(this, r, x); if (a === 'pose') { if (s.snap && typeof x === 'string') { s.snap.act[r] = x; p.ge = [x, +s.t.toFixed(2), 1]; } return true; } if (a === 'roll') return roll(this, p);
    if (a === 'reload') return this.reload(p);
    if (a === 'ping') { this.radio({ from: r, text: ({ help: where('I need help {in}.', p), key: where('One {in}.', p), go: 'Get to the bay.', ok: 'Clear here.', follow: 'Stay with me.', split: 'Split up and work.' })[x] || 'Clear here.', said: 1, x: p.x, z: p.z, room: roomAt(p.x, p.z)?.id, key: x === 'help' ? 'help' : x === 'key' ? 'sight' : x === 'go' ? 'go' : x === 'follow' ? 'follow' : x === 'split' ? 'split' : 'ok', fake: false }); return true; }
    if (a === 'ab') return this.ability(p, x.i, x.arg);
    return false;
  }
  ability(p, i, arg) {
    const s = this.s; if (p.grab || p.cd[i] > s.t) return false; const cd = n => { p.cd[i] = s.t + n; return true; }, tell = text => { this.emit('note', { text, to: p.r }); return false; };
    if (p.j === 'mateo') {
      if (i === 1) return this.giveCamera() || tell(`${INFO[s.who.case].short} is too far away`);
      if (s.cam !== p.r || p.film <= 0) return tell('No film left'); p.film--; this.emit('flash', { r: p.r, x: p.x, z: p.z, yaw: p.yaw });
      for (const k of s.k) if (dist(p, k) < 10 && angDiff(p.yaw, angTo(p, k)) < .7 && sight(p.x, p.z, k.x, k.z, this.shut())) { if (k.mimic) this.expose(k, p.r); k.hidden = false; this.stun(k, 3.4); this.stat(p.r, 'flashed'); } return cd(s.pick.locker === 0 ? 2.5 : 5);
    }
    if (p.j === 'case' && i === 0) {
      let best = null, bs = .5; for (const q of [...this.alive().filter(q => q !== p), ...s.k]) { const d = dist(p, q); if (d > 15 || d < 1.6) continue; const a = angDiff(p.yaw, angTo(p, q)); if (a < bs && sight(p.x, p.z, q.x, q.z, this.shut())) { bs = a; best = q; } }
      if (arg && s.p[arg]) best = s.p[arg]; if (!best) return tell('No target'); if (best.r) { if (best.grab) { const k = s.k.find(k => k.id === best.grab); if (k) this.stun(k, 2); best.grab = 0; } best.busy = null; this.stat(p.r, 'winched'); } else this.stun(best, 1.4);
      const d = dist(p, best), f = 1.2 / d; best.pull = { x: p.x + (best.x - p.x) * f, z: p.z + (best.z - p.z) * f, t: .5 }; this.emit('winch', { a: p.r, x: best.x, z: best.z }); return cd(11);
    }
    if (p.j === 'joe') {
      if (!this.hot || s.ph === 5) return tell('Not yet');
      if (i === 0) { s.loop = s.t + 35; this.emit('note', { text: 'Cameras looped, 35 s', to: p.r }); return cd(40); }
      if (i === 1) { const R = ROOM[arg]; if (!R) return false; let n = 0; for (const k of s.k) if (!['chase', 'latched', 'stunned'].includes(k.st)) { this.goto(k, (R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2); k.st = 'lured'; n++; } this.emit('note', { text: n ? `${n} Keys to ${R.name}` : 'No Keys around', to: p.r }); return cd(25); }
      if (i === 2) { const [r, room] = arg || []; if (!s.p[r] || !ROOM[room]) return false; const R = ROOM[room]; this.radio({ from: r, text: where(this.pick(LINES.fake[r]), { x: (R.x0 + R.x1) / 2, z: (R.z0 + R.z1) / 2 }), x: (R.x0 + R.x1) / 2, z: (R.z0 + R.z1) / 2, room, key: 'help', fake: true }); return cd(30); }
      if (i === 3) { if (p.carry !== 'case') return tell('You need a case from Cargo'); const k = s.k.filter(k => dist(k, p) < 2.6 && !k.mimic).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!k) return tell('Get closer to a Key'); this.noise(p.x, p.z, 14, p.r); if (k.st !== 'stunned' && this.rnd() < .3) { this.stun(k, 1.2); p.cd[3] = s.t + 7; this.emit('bang', { x: k.x, z: k.z }); return tell('It got out. Stun it first'); } s.k = s.k.filter(q => q !== k); for (const q of ROLES) if (s.p[q].grab === k.id) s.p[q].grab = 0; p.carry = 'keycase'; this.emit('note', { text: 'Hide the case in the craft', to: p.r }); return cd(6); }
    }
    if (p.j === 'speed') {
      if (i === 1 && VENT[arg]) { s.vents[arg] = s.t + 45; this.emit('seal', { v: arg }); return cd(9); }
      if (i === 2 && DOOR[arg]) { if (this.alive().some(q => dist(q, DOOR[arg]) < 1)) return tell('Someone is in the doorway'); s.doors[arg] = s.t + (s.pick.locker === 1 ? 40 : 20); this.emit('lock', { d: arg }); return cd(9); }
    }
    if (p.j === 'kreek') {
      if (i === 0) { const m = s.radio; if (!m || s.t - m.t > 40) return tell('No recent radio call'); this.emit('note', { text: m.fake ? `Fake. That was not ${INFO[m.from].short}` : `Real. That was ${INFO[m.from].short}` }); for (const q of this.alive()) if (q.ai && m.fake) q.ai.fakeTold = m.t; if (m.fake) this.stat(p.r, 'fakes'); return cd(10); }
      if (i === 1) { const o = { x: p.x, z: p.z }; slide(o, -Math.sin(p.yaw) * 7, -Math.cos(p.yaw) * 7, .3, this.shut()); s.decoy = { x: o.x, z: o.z, t: s.t + 11 }; this.emit('decoy', s.decoy); return cd(18); }
    }
    return false;
  }

  // ---- Keys --------------------------------------------------------------
  spawnAt(x, z, kind, hidden = false) { const s = this.s; s.k.push({ id: ++s.kid, kind, fly: kind < 2 && s.diff >= 1 && this.rnd() < (s.diff > 1 ? .5 : .3), x, z, yaw: 0, hp: 100, st: 'roam', path: null, tgt: null, last: null, hidden, mimic: null, until: 0, bite: 0, re: 0, vent: null, tm: ['rusher', 'stalker', 'ambusher'][Math.floor(this.rnd() * 3)], g: this.rnd() * 9, wait: 0 }); return s.k.at(-1); }
  spawn() {
    const s = this.s, open = VENTS.filter(v => !(s.vents[v.id] > s.t)), far = open.filter(v => !this.alive().some(p => dist(p, v) < 7 && sight(p.x, p.z, v.x, v.z))), v = s.ph === 4 && s.entrance && s.k.length < 2 ? HATCH : this.pick(far.length ? far : open.length ? open : VENTS);
    const kind = this.tw('faces') && this.rnd() < .4 ? 2 : Math.floor(this.rnd() * 3), k = this.spawnAt(v.x, v.z, kind, this.rnd() < .4);
    if (kind === 2 && s.ph >= 4) { const c = ROLES.filter(r => r !== 'mateo' || this.rnd() < .5); k.mimic = this.pick(c); k.hidden = false; k.calm = s.ph === 6 && !s.k.some(q => q.calm && q.mimic) && this.rnd() < .3; }
    if (this.tw('hunter') && !s.big && !k.mimic && s.k.length > 1) { s.big = k.id; k.big = 1; k.fly = false; k.hp = 280; k.tm = 'rusher'; k.hidden = false; } else if (this.tw('swarm')) k.hp = 50; this.emit('ventnoise', { x: v.x, z: v.z }); return k;
  }
  stun(k, t) { if (k.st === 'dead') return; if (k.st === 'omen') { k.st = 'dead'; return; } k.st = 'stunned'; k.until = Math.max(k.until, this.s.t + t); k.path = null; for (const r of ROLES) if (this.s.p[r].grab === k.id) this.s.p[r].grab = 0; this.emit('stun', { id: k.id }); }
  expose(k, by) { const r = k.mimic; this.emit('expose', { r: k.mimic, x: k.x, z: k.z }); k.mimic = null; if (by && this.s.p[by].ai) this.say(by, 'mimic', { n: r }); }
  goto(k, x, z) { k.path = findPath(k.x, k.z, x, z, { shut: this.shut(), doorCost: 14 }); }
  // The first trigger pull spins the barrel up while Case shouts, then the shots land on the beat of the recording
  gun(p, dt) {
    const s = this.s; if (p.rl && s.t >= p.rl) { p.rl = 0; p.mag = Math.min(96, p.ammo); } const on = p.fire && p.ammo > 0 && !p.grab && !p.rl; if (on && !p.warm) { p.warm = s.t + (p.r === 'case' ? 1.3 : .7); this.voice(p, 'gun'); }
    if (p.mag <= 0 && p.ammo > 0 && !p.rl) this.reload(p); p.shot = on && s.t >= p.warm && p.mag > 0 && !p.rl;
  }
  reload(p) { if (!p.gun || p.rl || p.mag >= 95 || p.ammo <= p.mag) return false; p.rl = this.s.t + 2; p.shot = false; this.voice(p, 'reload'); this.noise(p.x, p.z, 9, p.r); return true; }
  voice(p, c) { this.emit('voice', { r: p.r, c }); }
  // Speed screams when something gets hold of him, but not every time and never twice in a row
  scream(p, chance) { const s = this.s; if (p.r !== 'speed' || s.t < (p.quiet || 0) || this.rnd() > chance) return; p.quiet = s.t + 28 + this.rnd() * 45; p.sc = p.sc === 1 ? 2 : p.sc === 2 ? 1 : 1 + Math.round(this.rnd()); this.voice(p, 'scream' + p.sc); }
  hurt(p, n, k) {
    if (p.st !== 'ok') return; p.hp -= n * (this.s.diff || 1) * (this.doomed(p) ? 1.9 : 1); p.busy = null; this.emit('hurt', { r: p.r }); if (p.hp > 0) this.scream(p, .5);
    if (p.hp <= 0) { p.hp = 0; p.st = 'down'; p.grab = 0; p.fire = p.shot = false; p.bleed = this.doomed(p) ? 15 : this.s.pick.battery === 1 ? 75 : 50; if (p.carry === 'box') p.carry = null; if (p.r === 'speed') this.voice(p, 'die'); this.stat(p.r, 'downs'); if (p.carry === 'o2a' || p.carry === 'o2b') { this.s.item[p.carry] = 1; delete this.s.done[p.carry === 'o2a' ? 'x5' : 'x6']; p.carry = null; } this.say(p.r, 'down'); if (k) { k.st = 'roam'; k.tgt = null; } }
  }
  die(p) { p.st = 'dead'; p.busy = null; if (p.carry === 'keycase') { this.spawnAt(p.x, p.z, 0); p.carry = null; } this.emit('dead', { r: p.r }); }
  kill(p) { if (p.st !== 'ok' && p.st !== 'down') return; this.hurt(p, 1e5); this.die(p); }
  // Bodies are solid. A player's position belongs to the player, so everybody else makes room and slips around
  apart(dt) {
    const s = this.s, shut = this.shut(), still = o => o.human || o.busy || o.pull || o.grab || (o.r && s.lever === o.r), L = [...ROLES.map(r => s.p[r]).filter(p => p.st === 'ok'), ...s.k.filter(k => k.st !== 'latched' && k.st !== 'omen')];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], d = dist(a, b); if (d > .8) continue; const R = girth(a), A = still(a), B = still(b); if (d >= R || (A && B)) continue;
      const u = d > .01 ? (b.x - a.x) / d : 1, v = d > .01 ? (b.z - a.z) / d : 0, m = Math.min(R - d, dt * 6) * (A || B ? 1 : .5), x = (u - v * .5) * m, z = (v + u * .5) * m; if (!B) slide(b, x, z, .28, shut, b.fly); if (!A) slide(a, -x, -z, .28, shut, a.fly);
    }
  }
  key(k, dt) {
    const s = this.s, shut = this.shut(), ear = this.tw('sound'); k.bite -= dt; if (k.st === 'omen') return omen(this, k, dt);
    if (k.pull) return;
    if (k.hp <= 0) { this.emit('kill', { x: k.x, z: k.z }); k.st = 'dead'; if ((s.fallen ||= []).push({ x: +k.x.toFixed(1), z: +k.z.toFixed(1), kind: k.kind }) > 10) s.fallen.shift(); for (const r of ROLES) if (s.p[r].grab === k.id) s.p[r].grab = 0; return; }
    if (k.st === 'stunned') { if (s.t > k.until) k.st = k.tgt ? 'chase' : 'roam'; else return; }
    const prey = this.alive().filter(p => p.st === 'ok' && zoneOf(p.x) === zoneOf(k.x) && (p.j !== 'joe' || s.joeTurned || s.ph === 3) && s.lever !== p.r);
    if (k.st === 'latched') { const p = s.p[k.tgt]; if (!p || p.grab !== k.id || p.st !== 'ok') { k.st = 'roam'; k.tgt = null; } else { k.x = p.x - Math.sin(p.yaw) * .55; k.z = p.z - Math.cos(p.yaw) * .55; k.yaw = p.yaw + Math.PI; if (k.bite <= 0) { k.bite = .8; this.hurt(p, 4, k); } } return; }
    if (k.mimic && k.calm) return calm(this, k, dt, prey);
    // senses: sight depends on light and posture, hearing on noise
    k.re -= dt; if (k.hp < 32 && !k.ran && !k.mimic && !k.big && s.ph !== 3) { const v = VENTS.filter(v => !(s.vents[v.id] > s.t)).sort((a, b) => dist(a, k) - dist(b, k))[0]; k.ran = 1; if (v) { k.home = v.id; k.st = 'lured'; k.tgt = null; this.goto(k, v.x, v.z); } } // hurt ones crawl away and come back whole
    if (k.home) { const v = VENT[k.home]; if (dist(k, v) < .9 || !k.path?.length) { k.home = null; if (dist(k, v) < 1.3) { const w = this.pick(VENTS.filter(w => w !== v && !(s.vents[w.id] > s.t))) || v; k.x = w.x; k.z = w.z; k.hp = Math.max(k.hp, 75); k.wait = s.t + 6; k.st = 'roam'; this.emit('ventnoise', { x: w.x, z: w.z }); } } }
    if (k.re <= 0 && !k.home) {
      k.re = .25 + this.rnd() * .15; let best = null, bv = 0;
      for (const p of prey) { const d = dist(k, p), R = (p.crouch ? 6 : 12) + (p.light ? 4 : 0) - (s.dark > .5 ? 2 : 0) - (ear ? 5 : 0); if (d > R || (angDiff(k.yaw, angTo(k, p)) > 1.35 && d > 2.2) || !sight(k.x, k.z, p.x, p.z, shut)) continue; let v = 2 - d / R; if (this.doomed(p)) v += 1.1; if (k.tgt === p.r) v += .5; if (v > bv) { bv = v; best = p; } }
      const aware = best && (angDiff(best.yaw, angTo(best, k)) < 1.1 || dist(k, best) < 3.4); if (best && k.tm === 'stalker' && !k.mimic && s.ph !== 3 && !aware && k.st !== 'chase' && s.t < (k.sneak ||= s.t + 9 + this.rnd() * 6)) { k.st = 'stalk'; k.last = { x: best.x, z: best.z, t: s.t }; this.goto(k, best.x, best.z); return; }
      if (best) { k.sneak = 0; k.wait = 0; if (k.st !== 'chase' && !k.mimic) { this.emit('hunt', { r: best.r, x: k.x, z: k.z }); if (dist(k, best) < 7) this.scream(best, .55); } k.st = 'chase'; k.tgt = best.r; k.last = { x: best.x, z: best.z, t: s.t }; k.hidden = false; }
      else if (k.st === 'chase' && s.t - (k.last?.t || 0) > (k.kind === 0 ? 5 : 3)) { k.st = 'search'; k.until = s.t + 6; k.tgt = null; k.path = null; }
      if (k.st !== 'chase') {
        const d = s.decoy && s.decoy.t > s.t && dist(k, s.decoy) < 24 ? s.decoy : null, n = d || s.noises.filter(n => dist(k, n) < n.r * (k.kind === 1 ? 1.7 : 1) * (ear ? 1.8 : 1) && (n.by !== s.who.joe || s.joeTurned)).at(-1);
        if (n && (k.st !== 'invest' || d)) { k.st = 'invest'; this.goto(k, n.x, n.z); }
      }
      if (k.st === 'chase') { const p = s.p[k.tgt]; if (!p || p.st !== 'ok') { k.st = 'roam'; k.tgt = null; } else { // the second one goes around and comes from the other side
        const o = s.k.find(o => o !== k && o.id < k.id && o.tgt === k.tgt && o.st === 'chase'), d = dist(k, k.last), a = o && d > 4.5 ? angTo(o, k.last) + (k.id % 2 ? .7 : -.7) : 0, f = a && { x: k.last.x - Math.sin(a) * 3.6, z: k.last.z - Math.cos(a) * 3.6 }; f && walk(f.x, f.z) ? this.goto(k, f.x, f.z) : this.goto(k, k.last.x, k.last.z); } }
      else if (!k.path?.length) {
        if (k.st === 'invest' || k.st === 'lured') { k.st = 'search'; k.until = s.t + 5; }
        if (k.st === 'search' && s.t < k.until) { const a = this.rnd() * 6.28, r = 2 + this.rnd() * 4, x = k.x + Math.cos(a) * r, z = k.z + Math.sin(a) * r; if (walk(x, z)) this.goto(k, x, z); }
        else { // the pack drifts toward pressure that is too low and away from crew who already suffered
          k.st = 'roam'; if (k.tm === 'ambusher' && !k.mimic && s.ph !== 3 && s.t > (k.rest || 0) && this.rnd() < .5) { k.wait = s.t + 5 + this.rnd() * 8; k.rest = k.wait + 14; if (this.rnd() < .6 && !prey.some(p => dist(p, k) < 12)) k.hidden = true; return; } const pr = [...prey].sort((a, b) => (b.hp + (s.t - b.seen)) - (a.hp + (s.t - a.seen)))[0], v = VENTS.find(v => dist(k, v) < 1.2);
          if (zoneOf(k.x) === 'ship') { if (v && this.rnd() < (this.tw('vents') ? .85 : .4)) { const o = VENTS.filter(w => w !== v && !(s.vents[w.id] > s.t)); if (o.length && !(s.vents[v.id] > s.t)) { const w = pr && this.rnd() < .5 ? o.sort((a, b) => dist(a, pr) - dist(b, pr))[1] : this.pick(o); k.x = w.x; k.z = w.z; this.emit('ventnoise', { x: w.x, z: w.z }); return; } }
            const bias = this.rnd() < (s.ph === 6 ? .45 : .25) && pr, R = bias ? roomAt(pr.x, pr.z) : this.pick(ROOMS.filter(r => r.zone === 'ship' && r.id !== 'craft')); if (R) this.goto(k, R.x0 + .8 + this.rnd() * (R.x1 - R.x0 - 1.6), R.z0 + .8 + this.rnd() * (R.z1 - R.z0 - 1.6)); }
          else if (pr) this.goto(k, pr.x, pr.z);
        }
      }
    }
    const chase = k.st === 'chase', p = chase && s.p[k.tgt];
    let sp = chase ? (k.kind === 0 ? 4.2 : 3.75) : k.st === 'invest' || k.st === 'lured' ? 2.8 : 1.7; if (k.mimic) sp = chase && dist(k, p) > 3 ? 2.6 : sp; if (s.ph === 3) sp *= .82; if (k.big) sp *= .93; else if (this.tw('fast')) sp *= 1.1; sp *= .9 + s.diff * .1;
    if (k.st === 'stalk') sp = 1.55; else if (chase) sp *= 1 + Math.sin(s.t * 2.1 + k.g) * (k.tm === 'rusher' ? .2 : .1); else sp *= .75 + .5 * Math.abs(Math.sin(s.t * .9 + k.g)); if (k.st === 'roam' && s.t < k.wait) sp = 0;
    const goal = !sp ? null : chase && (k.fly || dist(k, p) < 3) && sight(k.x, k.z, p.x, p.z, shut) ? [p.x, p.z] : k.path?.[0];
    if (goal) { const dx = goal[0] - k.x, dz = goal[1] - k.z, d = Math.hypot(dx, dz); if (d < .25) k.path?.shift(); else if (!(chase && dist(k, p) < .85)) { const ox = k.x, oz = k.z; k.yaw = Math.atan2(-dx, -dz); slide(k, dx / d * sp * dt, dz / d * sp * dt, .28, shut, k.fly); if (Math.hypot(k.x - ox, k.z - oz) < sp * dt * .2) { const door = DOORS.find(q => shut.has(q.id) && dist(q, k) < 1.3); if (door) { s.doors[door.id] -= dt * 2.2; if (this.rnd() < dt * 2) this.emit('bang', { x: door.x, z: door.z }); } else if (this.rnd() < dt * 2) k.path = null; } } }
    if (chase && dist(k, p) < 1.05 && k.bite <= 0) {
      if (k.mimic) this.expose(k); k.bite = 1.25; p.seen = s.t; const lone = !this.alive().some(q => q !== p && q.st === 'ok' && dist(q, p) < 5);
      if (!p.grab && this.rnd() < (k.kind === 0 ? .4 : .22) && lone && s.ph !== 3) { p.grab = k.id; p.mash = 0; p.busy = null; k.st = 'latched'; this.emit('grab', { r: p.r }); this.scream(p, 1); this.say(p.r, 'help'); } else this.hurt(p, k.big ? 20 : 12, k);
    }
  }

  // ---- main step ---------------------------------------------------------
  tick(dt) {
    const s = this.s; if (s.end) return; s.t += dt; s.pt += dt; const ph = this.phase; this.yell(dt); drama(this, dt);
    s.noises = s.noises.filter(n => s.t - n.t < 1.2);
    for (const o of [...ROLES.map(r => s.p[r]), ...s.k]) if (o.pull) { const q = o.pull, f = Math.min(1, dt / q.t); o.x += (q.x - o.x) * f; o.z += (q.z - o.z) * f; q.t -= dt; if (q.t <= 0) o.pull = null; }
    for (const r of ROLES) {
      const p = s.p[r];
      if (p.st === 'down') { if (!ROLES.some(q => s.p[q].busy?.id === 'p:' + r)) p.bleed -= dt; if (ph.id !== 'breach' && !this.hot) p.bleed = Math.max(p.bleed, 5); if (p.bleed <= 0) this.die(p); }
      if (p.st !== 'ok') continue;
      if (!p.human) think(this, p, dt);
      p.stam = clamp(p.stam + (p.mv > 1.2 ? -dt / (s.pick.hole === 0 ? 11 : 7) : dt / 9), 0, 1); if (p.mv > .2 && this.hot && this.rnd() < dt * 2) this.noise(p.x, p.z, p.crouch ? 2 : p.mv > 1.2 ? 11 : 5, r);
      if (p.gun) this.gun(p, dt); if (p.shot) { p.ammo -= dt * 22; p.mag -= dt * 22; this.noise(p.x, p.z, 26, r); for (const k of s.k) { const d = dist(p, k); if (d < 17 && angDiff(p.yaw, angTo(p, k)) < .09 + .5 / Math.max(d, .5) && sight(p.x, p.z, k.x, k.z, this.shut())) { k.hp -= 95 * dt; k.hidden = false; if (k.mimic) this.expose(k); if (k.st !== 'latched') { k.st = 'chase'; k.tgt = r; k.last = { x: p.x, z: p.z, t: s.t }; } } } } else p.fire = p.fire && p.ammo > 0 && p.gun;
      if (p.busy) { if (!this.options(p).some(o => o.id === p.busy.id && !o.no)) p.busy = null; else if (!p.busy.mini) { const h = this.alive().filter(q => q !== p && q.st === 'ok' && !q.busy && dist(p, q) < 1.9 && (q.ai?.plan?.id === 'assist' + p.r || (q.human && s.hurry))).length; p.busy.help = h; p.busy.t += dt * (1 + Math.min(2, h) * .6); if (p.busy.t >= p.busy.dur) { const id = p.busy.id; p.busy = null; this.finish(p, id); } } }
    }
    this.aware(); this.lockers(); for (const k of s.k) this.key(k, dt); s.k = s.k.filter(k => k.st !== 'dead'); this.apart(dt);
    // the slow ones stop strolling as soon as the players have nothing left to do
    if (!this.hot && s.ph < 4) { const H = this.alive().filter(p => p.human), T = ph.tasks.filter(t => t.who && !t.after.includes('*')); s.hurry = H.length && H.every(p => !this.tasksFor(p.r).some(t => t.who)) || T.filter(t => s.done[t.id]).length > T.length * .7 ? 1 : 0; }
    // gathering tasks
    if (!s.fault) for (const t of ph.tasks) if (['gather', 'group'].includes(t.kind) && this.open(t)) {
      const all = this.alive(), here = all.filter(p => p.st === 'down' || (t.room ? roomAt(p.x, p.z)?.id === t.room : dist(p, STATION[t.st]) < t.near)), n = all.length, H = all.filter(p => p.human); s.prog[t.id] = [here.length, n]; s.hurry = 1;
      if (t.kind === 'group') { if (here.length >= Math.ceil(n / 2) && !s.snap) { s.snap = { ...this.pose(all.map(p => p.r)), t: s.t + t.dur }; this.emit('snap', { until: s.snap.t }); } if (s.snap && s.t > s.snap.t) { this.complete(t); s.snap = null; } continue; }
      // everybody there: start at once. Players there and a bot still walking: a moment. A player missing: a bit longer, but not forever
      s.wait = here.length === n ? s.wait + dt * 3 : H.length && H.every(p => here.includes(p)) ? s.wait + dt * 1.2 : here.length >= Math.ceil(n / 2) ? s.wait + dt * .35 : s.wait;
      if (s.wait > t.dur * 3 && !this.chatting) { s.prog.scene = s.prog.scene ?? 0; if (t.scene && s.prog.scene < t.scene.length) { if (s.t > (s.sceneT || 0) && this.free(1)) { const [w, x] = t.scene[s.prog.scene++]; if (w === '*') { this.emit(x); s.sceneT = s.t + 3.2; } else { s.sceneT = s.t + .9 + x.length * .045; this.speak('line', { from: w, text: x }); if (s.p[w]?.ai) s.p[w].ge = [this.pick(['talk', 'talk', 'shrug', 'nod', 'point', 'no']), +s.t.toFixed(2), this.rnd() < .5 ? 1 : -1]; } } } else if (s.t > (s.sceneT || 0)) { s.wait = 0; s.prog.scene = 0; this.complete(t); } }
    }
    this.doom(dt);
    this.chapter(ph, dt);
  }
  doom(dt) { // they want the one with the camera
    const s = this.s, p = s.p.mateo; if (s.ph !== 6 || !this.doomed(p) || p.st !== 'ok' || s.pt < s.fate || s.lever === 'mateo' || s.t < (s.doomT || 0)) return; s.doomT = s.t + 7;
    const near = s.k.filter(k => !k.mimic && k.st !== 'latched' && k.st !== 'stunned').sort((a, b) => dist(a, p) - dist(b, p)), k = near[0] && dist(near[0], p) < 26 ? near[0] : s.k.length < 7 ? (() => { const v = VENTS.filter(v => dist(v, p) > 5).sort((a, b) => dist(a, p) - dist(b, p))[0], k = this.spawnAt(v.x, v.z, Math.floor(this.rnd() * 2)); this.emit('ventnoise', v); return k; })() : null;
    if (k) { k.hidden = false; k.wait = 0; k.home = null; k.st = 'chase'; k.tgt = 'mateo'; k.last = { x: p.x, z: p.z, t: s.t + 7 }; k.re = 0; }
  }
  // Case shouts once, at most twice a mission, a moment into a real chase
  yell(dt) {
    const s = this.s, p = s.p.case, y = s.yell ||= { left: this.rnd() < .5 ? 2 : 1, next: 0, hold: 0, need: .8 + this.rnd() * 3 }; if (!y.left || !this.hot || s.ph === 5 || s.t < y.next || p.st !== 'ok') return;
    if (!s.k.some(k => !k.mimic && k.tgt === 'case' && (k.st === 'chase' || k.st === 'latched') && dist(k, p) < 9)) { y.hold = 0; return; }
    if ((y.hold += dt) < y.need) return; y.left--; y.hold = 0; y.next = s.t + 80 + this.rnd() * 70; y.need = .8 + this.rnd() * 3; this.radio({ from: 'case', text: 'Help! The keys are chasing me!', clip: 'help', x: p.x, z: p.z, room: roomAt(p.x, p.z)?.id, key: 'help', fake: false });
  }
  chapter(ph, dt) {
    const s = this.s; if (s.vote) return;
    if (ph.id === 'breach') {
      const min = s.pt * ph.clock[1] / 60; // minutes after 07:13
      if (s.pt > 35 && !s.entrance) { if (s.pt > 75) this.complete(ph.tasks.find(t => t.id === 'b9')); }
      const come = [7.2, 9.4][s.pick.core] ?? 8.3; if (min > come && !s.first) { s.first = true; while (s.k.length < 2) this.spawn(); this.emit('twist', { k: [...this.plan.tw] }); const r = this.pick(this.alive().filter(p => p.j !== 'joe')); if (r) this.say(r.r, 'noise'); }
      if (min > come + 2 && s.k.length < (this.tw('swarm') ? 5 : 3) && s.t > s.nextSpawn) { s.nextSpawn = s.t + 9; this.spawn(); }
      if (s.pt > ph.max) this.next(); return;
    }
    if (ph.id === 'tape') { const l = TAPE[s.tl || 0]; if (l && s.pt * ph.clock[1] > l[0]) { s.tl = (s.tl || 0) + 1; const r = l[1] === 'case' ? s.who.case : l[1], p = s.p[r]; if (!p || p.st === 'ok') { if (l[1] === 'case') this.voice(p, l[0] < 30 ? 'gun' : 'reload'); else this.emit('line', { from: p ? r : 'keys', text: this.pick(l[3] && this.J(l[3]).st !== 'ok' ? l[4] : l[2]).replace('Case', INFO[s.who.case].short), cut: 1 }); } } if (s.pt > ph.max) this.next(); return; }
    if (ph.id === 'evac') {
      if (!s.copied && s.pt > 24) { // every evacuation has at least one copy that wants a seat, by preference with a dead face
        s.copied = 1; const far = VENTS.filter(v => !this.alive().some(p => dist(p, v) < 8 && sight(p.x, p.z, v.x, v.z))), v = this.pick(far.length ? far : VENTS), lost = ROLES.filter(r => s.p[r].st === 'dead'), k = this.spawnAt(v.x, v.z, 2); k.mimic = this.pick(lost.length ? lost : this.rnd() < .4 ? ['speed'] : ROLES.filter(r => r !== s.who.joe)); k.calm = true; this.emit('ventnoise', v);
      }
      if (this.tw('faces') && !s.copied2 && s.pt > 95) { s.copied2 = 1; const v = this.pick(VENTS), k = this.spawnAt(v.x, v.z, 2); k.mimic = this.pick(ROLES); k.calm = true; }
      const cap = 2 + (this.tw('swarm') ? 2 : 0) + Math.round(s.diff) + (s.pt > 180 ? 1 : 0) + (s.pick.signal === 0 ? 1 : 0); if (s.k.length < cap && s.t > s.nextSpawn) { s.nextSpawn = s.t + 21 - s.diff * 5; this.spawn(); }
      if (s.pt > 130 && !s.joeTurned) { s.joeTurned = true; this.emit('turned'); const j = this.J('joe'); if (s.mode !== 'joe' && j.st === 'ok') this.say(j.r, 'turned'); }
      if (s.sys.relay) s.fate = Math.min(s.fate, s.pt); // nobody has to stay behind, so they come for him now
      if (s.launch > 0) {
        s.launch -= dt; if (!s.sys.relay && s.lever && (s.p[s.lever].st !== 'ok' || dist(s.p[s.lever], STATION.lever) > 2)) s.lever = null;
        if (s.launch <= 0) {
          const on = this.aboard().some(p => p.r !== s.lever); if (on && (s.sys.relay || s.lever)) return this.end(true);
          s.launch = 5; if (!on) s.lever = null; // nobody to save: let go of the latch, the relay is the only way left
          if (s.t - (s.leverNote || -99) > 30) { s.leverNote = s.t; this.emit('note', { text: !on ? 'Nobody is in the craft' : this.alive().length === 1 ? 'Clamps closed. Fix the relay in Engineering' : 'Clamps closed. Hold the latch outside' }); }
        }
      }
      if (s.pt > ph.max) return this.end(false);
      if (!this.alive().some(p => p.st === 'ok')) return this.end(false); return;
    }
    if (this.chatting) return; // let them finish the sentence
    if (ph.tasks.every(t => s.done[t.id] || t.opt)) { s.leave = (s.leave || 0) + dt; if (s.leave > 1.4) { s.leave = 0; this.next(); } return; }
    if (s.pt > ph.max && (!s.snap || s.fault)) { // nobody can stall the mission: move on. A photo nobody took does not exist, except the group photo, the film ends on it
      for (const t of ph.tasks) if (!s.done[t.id]) { if (t.fx === 'locker') this.complete(t, this.J(t.who)); else { s.done[t.id] = 1; if (t.kind === 'group') this.photo(t.shot, null, 1); } } s.leave = 0; this.next();
    }
  }
  end(launched) {
    const s = this.s, on = launched ? this.aboard().filter(p => p.r !== s.lever).map(p => p.r) : [], W = s.who, key = on.includes(W.joe) && (!!s.stowed || this.J('joe').carry === 'keycase'), sixth = on.length ? extra(this)?.mimic : null;
    let e = 'loss'; if (on.length) e = key ? 'betrayal' : sixth ? 'extra' : on.length === 5 ? 'rescue' : s.lever === 'mateo' && on.includes(W.case) ? 'oalgo' : 'partial';
    const camHome = on.includes(s.cam), won = { mateo: camHome, case: on.length === 5, joe: key || (!!s.redeemed && on.length > 2), speed: on.includes(W.speed) && s.sys.relay, kreek: on.includes(W.kreek) }, goals = Object.fromEntries(ROLES.map(r => [r, won[s.p[r].j]]));
    for (const r of on) s.p[r].st = 'gone'; s.end = { e, on, sixth, goals, camHome, lever: s.lever, t: s.t }; this.emit('end', s.end);
  }
}
