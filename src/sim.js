// Authoritative simulation. All state lives in this.s as plain data, so it can be saved, sent and resumed on another device.
import { PHASES, ROLES, LINES, INFO, TAPE } from './story.js';
import { STATION, DOORS, DOOR, VENTS, VENT, ROOM, ROOMS, roomAt, zoneOf, slide, sight, findPath, walk } from './world.js';
import { think } from './ai.js'; import { drama, ask, cast, fixed, omen, calm, roll, extra } from './drama.js';
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
export const angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const TAPES = [[-8.2, -21.4], [2.6, -21.2], [-6.2, -5], [6.2, -12.8], [-8.2, 1.4], [-2.2, 9.2], [2.3, 9.2], [7.2, 15.6], [-7.2, 24.8], [-9.2, 38.5], [9, 34.6], [-8, -10], [8, -3.5], [-9, 27], [9, 28], [4, -31]]; // floor spots away from the work
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SPAWN = { hub: [0, -10.5], bridge: [0, -33], hull: [103, 0], europa: [209.5, 0], quarters: [-4.5, 7] };

export class Sim {
  constructor(opt = {}, saved) {
    if (saved) { this.s = saved; this.ev = []; return; }
    const { seed = Date.now() % 1e9, humans = [], diff = 1 } = opt;
    this.ev = [];
    this.s = { seed, rs: seed | 0, t: 0, pt: 0, ph: 0, diff, p: {}, k: [], kid: 0, done: {}, prog: {}, doors: {}, vents: {}, loop: 0, entrance: null, noises: [], decoy: null, radio: null, sys: { o2: 0, relay: false }, stowed: null, launch: 0, lever: null, joeTurned: false, end: null, wait: 0, first: false, stats: {}, photos: [], cam: 'mateo', nextSpawn: 0, dark: 0, yell: null, item: { o2a: 1, o2b: 1 }, pick: {}, vote: null, fault: null, faultAt: 0, omenAt: 0, q: [], rollT: 0, tapes: [] };
    const at = [...TAPES]; for (let i = 0; i < 2; i++) { const [x, z] = at.splice(Math.floor(this.rnd() * at.length), 1)[0]; this.s.tapes.push({ x, z, got: 0 }); }
    for (const r of ROLES) this.s.p[r] = { r, human: humans.includes(r), x: 0, z: 0, yaw: 0, pitch: 0, mv: 0, hp: 100, st: 'ok', bleed: 0, grab: 0, mash: 0, stam: 1, carry: null, gun: false, ammo: 288, mag: 96, warm: 0, rl: 0, shot: false, film: 30, fire: false, cd: [0, 0, 0, 0, 0], light: true, crouch: false, busy: null, seen: 0, aboard: false, bash: 0, ai: null };
    this.enter(0);
  }
  rnd() { let t = this.s.rs = (this.s.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  get phase() { return PHASES[this.s.ph]; }
  get hot() { return this.s.ph >= 4 && !this.s.end; }
  alive() { return ROLES.map(r => this.s.p[r]).filter(p => p.st === 'ok' || p.st === 'down'); }
  shut() { const o = new Set(); for (const d in this.s.doors) if (this.s.doors[d] > this.s.t) o.add(d); return o; }
  clock() { const c = this.phase.clock; return c ? c[0] + this.s.pt * c[1] : 0; }
  say(r, key, vars) { // spoken line plus radio: every living crewmate hears it
    const l = this.pick(LINES[key][r]).replace('{r}', vars?.room ? ROOM[vars.room].name : ''), p = this.s.p[r];
    this.radio({ from: r, text: l, x: p.x, z: p.z, room: roomAt(p.x, p.z)?.id, key, fake: false });
  }
  radio(m) { m.t = this.s.t; this.s.radio = m; this.emit('radio', { from: m.from, text: m.text, clip: m.clip }); for (const q of this.alive()) if (q.ai && q.r !== m.from) (q.ai.inbox ||= []).push(m); }
  noise(x, z, r, by) { this.s.noises.push({ x, z, r, by, t: this.s.t }); }

  enter(i) {
    const s = this.s; s.ph = i; s.pt = 0; s.done = {}; s.prog = {}; s.wait = 0; s.fault = null; s.vote = null; s.faultAt = 22 + this.rnd() * 24; s.omenAt = 30 + this.rnd() * 30; s.k = i >= 5 ? s.k : []; const ph = this.phase;
    if (ph.spawn) { const [x, z] = SPAWN[ph.spawn]; ROLES.forEach((r, n) => { const p = s.p[r], a = n / 5 * 6.283; Object.assign(p, { x: x + Math.cos(a) * 1.1, z: z + Math.sin(a) * 1.1, hp: 100, st: 'ok', grab: 0, busy: null, bleed: 0 }); if (!walk(p.x, p.z)) { p.x = x; p.z = z; } if (p.ai) p.ai.plan = null; }); }
    if (ph.id === 'tape') { s.dark = 1; while (s.k.length < 5) this.spawn(); this.emit('tape'); }
    if (ph.id === 'evac') { s.dark = [.06, .5][s.pick.battery] ?? .35; if (s.pick.signal === 0) { s.done.x2 = 1; s.q.push({ t: s.t + 4, from: 'jynxzi', text: 'Odyssey 9, we got your course. Get out of there.' }); } { const w = this.pick(['kreek', 'case', 'speed'].filter(r => s.p[r].st !== 'dead')); if (w) s.q.push({ t: s.t + 9, from: w, text: 'They wear our faces. Call a roll. Shove anyone you doubt.' }); } s.nextSpawn = s.t + 20; for (const p of this.alive()) { if (p.st === 'down') { p.st = 'ok'; p.grab = 0; } p.hp = Math.max(p.hp, 60); } for (const k of s.k) this.stun(k, 3); this.emit('evac'); }
    this.emit('phase', { i }); if (ph.id === 'launch') for (const r of ['kreek', 'mateo']) this.say(r, 'start');
  }
  next() { const i = this.s.ph + 1; if (i < PHASES.length) this.enter(i); }

  // ---- tasks -------------------------------------------------------------
  open(t) {
    const d = this.s.done; if (d[t.id] || (t.from && this.s.pt < t.from)) return false;
    return t.after.every(a => a === '*' ? this.phase.tasks.every(q => q.id === t.id || q.after.includes('*') || this.phase.tasks.indexOf(q) > this.phase.tasks.indexOf(t) || d[q.id]) : d[a]);
  }
  tasksFor(r) { return [...(this.s.fault ? [this.s.fault] : []), ...this.phase.tasks.filter(t => this.open(t) && (!t.who || t.who === r))]; }
  taskAt(r, st) { return this.tasksFor(r).find(t => t.st === st && !['gather', 'group'].includes(t.kind)); }
  // Everything a player could start right now at arm's length
  options(p) {
    const s = this.s, o = []; if (p.st !== 'ok' || p.grab) return o;
    for (const q of this.alive()) if (q !== p && q.st === 'down' && dist(p, q) < 1.7) o.push({ id: 'p:' + q.r, text: 'Revive ' + INFO[q.r].short, dur: 4, kind: 'hold', d: 0 });
    s.tapes.forEach((q, i) => { const d = dist(p, q); if (!q.got && p.human && d < 1.5) o.push({ id: 'f:' + i, text: 'Take the recording', dur: 1, kind: 'hold', d: d + .3 }); });
    for (const id in STATION) {
      const st = STATION[id], d = dist(p, st); if (d > 1.7) continue; const t = this.taskAt(p.r, id);
      if (t) { if (t.kind === 'launch' && !this.canLaunch(p)) { o.push({ id, text: this.launchBlock(), no: 1, d }); continue; } if (t.kind === 'carry' && (p.carry || !s.item[t.item])) continue; o.push({ id, text: t.text, dur: t.dur * (t.best && t.best === p.r ? (t.id === 'x3' ? .25 : .6) : 1), kind: p.human && t.kind !== 'carry' && t.kind !== 'launch' ? t.kind : 'hold', task: t.id, d }); continue; }
      if (!this.hot) continue;
      if (id === 'load' && (p.carry === 'o2a' || p.carry === 'o2b')) o.push({ id, text: 'Load oxygen', dur: 2, kind: 'hold', d });
      else if (id === 'stow' && p.carry === 'keycase') o.push({ id, text: 'Hide the case', dur: 2, kind: 'hold', d });
      else if (id === 'stow' && s.stowed && (p.r !== 'joe' || s.joeTurned)) o.push({ id, text: p.r === 'joe' ? 'Let the Key out' : 'Search the hatch', dur: 3, kind: 'hold', d });
      else if (id === 'gun' && p.r === 'case' && !p.gun && s.pt + (s.ph > 4 ? 999 : 0) > 165) o.push({ id, text: 'Take the gun', dur: 2, kind: 'hold', d });
      else if (id === 'sample' && p.r === 'joe' && !p.carry && !s.stowed) o.push({ id, text: 'Take a case', dur: 2, kind: 'hold', d });
      else if (id === 'medcab' && p.hp < 95) o.push({ id, text: 'Heal', dur: s.pick.battery === 1 ? 1.5 : 3, kind: 'hold', d });
      else if (id === 'cams' && p.r !== 'speed') o.push({ id, text: 'Watch cameras', dur: .1, kind: 'cams', d });
      else if (id === 'lever' && s.launch > 0 && !s.sys.relay) o.push({ id, text: s.lever ? 'Take over the lever' : 'Hold the lever (you stay behind)', dur: 1, kind: 'hold', d });
    }
    return o.sort((a, b) => a.d - b.d);
  }
  seats() { return 3 + this.s.sys.o2; }
  aboard() { return this.alive().filter(p => roomAt(p.x, p.z)?.id === 'craft'); }
  canLaunch() { return this.phase.id === 'evac' && !this.s.launch && this.aboard().length <= this.seats(); }
  launchBlock() { return this.s.launch ? 'Launching' : `${this.aboard().length} aboard, oxygen for ${this.seats()}`; }
  finish(p, id) {
    const s = this.s, opt = this.options(p).find(o => o.id === id && !o.no); if (!opt) return;
    if (id.startsWith('p:')) { const q = s.p[id.slice(2)]; q.st = 'ok'; q.hp = 45; q.bleed = 0; this.stat(p.r, 'revives'); this.emit('revive', { r: q.r, by: p.r }); return; }
    if (id.startsWith('f:')) { s.tapes[+id.slice(2)].got = p.r; this.stat(p.r, 'tapes'); this.emit('file', { by: p.r }); return; }
    if (opt.task === 'fault') return fixed(this, p);
    if (opt.task) return this.complete(this.phase.tasks.find(t => t.id === opt.task), p);
    if (id === 'load') { p.carry = null; s.sys.o2++; this.emit('note', { text: `Oxygen for ${this.seats()}` }); }
    else if (id === 'stow' && p.carry === 'keycase') { p.carry = null; s.stowed = { t: s.t }; this.emit('stow', { to: 'joe' }); }
    else if (id === 'stow' && p.r === 'joe') { s.stowed = null; s.redeemed = 1; this.emit('note', { text: 'Joe let the Key out into space' }); }
    else if (id === 'stow') { s.stowed = null; this.stat(p.r, 'found'); this.emit('note', { text: `${INFO[p.r].short} found a Key in the hatch and ejected it` }); for (const q of this.alive()) if (q.ai && q.r !== 'joe') q.ai.trust.joe = 0; if (s.p.joe.ai) s.p.joe.ai.caught = true; }
    else if (id === 'gun') this.fx('gun', p); else if (id === 'sample') this.fx('case', p);
    else if (id === 'medcab') p.hp = 100;
    else if (id === 'lever') { s.lever = p.r; this.say(p.r, 'stay'); if (p.r === 'mateo') this.giveCamera(true); }
  }
  complete(t, p) {
    const s = this.s; if (s.done[t.id]) return; s.done[t.id] = p ? p.r : 1; if (p) this.stat(p.r, 'tasks');
    if (t.kind === 'photo' || t.kind === 'group') this.photo(t.shot, p);
    if (t.kind === 'carry' && p) { p.carry = t.item; s.item[t.item] = 0; }
    if (t.fx) this.fx(t.fx, p); if (t.vote) { if (s.ph === 3) s.k = []; ask(this, t.vote); }
    if (t.id === 'h7') s.q.push({ t: s.t + 2, from: 'signal', text: 'Joe. Joe. Joe.', to: 'joe' });
    if (t.id === 'x4') { s.sys.relay = true; this.emit('note', { text: 'Clamp relay fixed. Nobody has to stay' }); }
    if (t.id === 'x7') { s.launch = 14; this.emit('launching'); this.emit('note', { text: s.sys.relay ? 'Launch in 14' : 'Launch in 14. Someone has to hold the lever' }); }
    this.emit('task', { id: t.id, by: p?.r, secret: t.secret });
  }
  fx(k, p) {
    const s = this.s;
    if (k === 'gun') { s.p.case.gun = true; this.emit('note', { text: 'You have the gun', to: 'case' }); }
    if (k === 'case' && p) p.carry = 'case';
    if (k === 'locker' || k === 'knock') this.emit(k);
    if (k === 'entrance') { const v = p?.ai ? this.pick(VENTS.filter(v => !['bridge', 'bay'].includes(v.room))).id : 'v10'; this.openEntrance(v); }
    if (k === 'wake') { this.emit('wake'); for (let i = 0; i < 4; i++) this.spawnAt(250 + this.rnd() * 3, (i - 1.5) * 5, i % 2 ? 1 : 0); }
  }
  openEntrance(v) { const s = this.s; if (s.entrance) return; s.entrance = v; s.nextSpawn = s.t + 45; this.emit('entrance', { to: 'joe', v }); }
  photo(shot, by) {
    const s = this.s, crew = ROLES.map(r => { const p = s.p[r]; return { r, x: p.x, z: p.z, yaw: p.yaw }; });
    if (shot === 'group' || shot === 'four') { const who = crew.filter(c => shot === 'group' || c.r !== 'joe'); who.forEach((c, i) => { c.x = (i - (who.length - 1) / 2) * 1.02; c.z = -7.4 + Math.abs(i - (who.length - 1) / 2) * -.22; c.yaw = Math.PI; }); s.photos.push({ shot, cam: [0, 1.5, -3.2, 0], crew: who }); }
    else if (by) s.photos.push({ shot, cam: [by.x, 1.62, by.z, by.yaw, by.pitch], crew: crew.filter(c => c.r !== by.r) });
    this.emit('photo', { i: s.photos.length - 1, by: by?.r });
  }
  stat(r, k) { const o = this.s.stats[r] ||= {}; o[k] = (o[k] || 0) + 1; }
  giveCamera(force) { const s = this.s, m = s.p.mateo, c = s.p.case; if (s.cam === 'mateo' && c.st === 'ok' && (force || dist(m, c) < 2.6)) { s.cam = 'case'; this.emit('camera'); return true; } }

  // ---- player input ------------------------------------------------------
  input(r, i) { // position is reported by the owner of the character and checked for sanity
    const p = this.s.p[r]; if (!p || !p.human) return; p.yaw = +i.yaw || 0; p.pitch = clamp(+i.pitch || 0, -1.5, 1.5); p.light = !!i.light; p.crouch = !!i.crouch; p.fire = !!i.fire && p.gun;
    if (p.st !== 'ok' || p.grab || p.pull || this.s.lever === r) { p.mv = 0; return; }
    if (i.ep !== this.s.ph) return; const d = Math.hypot(i.x - p.x, i.z - p.z); if (d < 3.5 && walk(i.x, i.z, .28)) { p.x = +i.x; p.z = +i.z; } p.mv = clamp(+i.mv || 0, 0, 2);
  }
  act(r, a, x) {
    const s = this.s, p = s.p[r]; if (!p || p.st === 'dead' || p.st === 'gone') return false;
    if (a === 'use') { const o = this.options(p).find(o => o.id === x && !o.no); if (o) p.busy = { id: x, t: 0, dur: o.dur, mini: o.kind !== 'hold' }; return !!o; }
    if (a === 'stop') { p.busy = null; return; }
    if (a === 'done') { if (p.busy?.mini && p.busy.id === x) { p.busy = null; this.finish(p, x); } return; }
    if (a === 'mash') { if (p.grab && ++p.mash >= 9) { const k = s.k.find(k => k.id === p.grab); if (k) this.stun(k, 1.6); p.grab = 0; } return; }
    if (a === 'jump') return;
    if (p.st !== 'ok') return false;
    if (a === 'bash') { if (p.bash > s.t || p.grab) return; p.bash = s.t + 1.6; this.emit('bash', { r }); for (const k of s.k) if (dist(p, k) < 2 && angDiff(p.yaw, angTo(p, k)) < 1.1) { if (k.mimic) { this.stat(r, 'unmasked'); this.expose(k); } this.stun(k, 1.1); k.hp -= 12; } for (const q of this.alive()) if (q.grab && dist(p, q) < 2.2) { const k = s.k.find(k => k.id === q.grab); if (k) this.stun(k, 1.5); q.grab = 0; } for (const q of this.alive()) if (q !== p && q.st === 'ok' && dist(p, q) < 1.7 && angDiff(p.yaw, angTo(p, q)) < .8) this.emit('bump', { r: q.r }); return true; }
    if (a === 'vote') return cast(this, r, x); if (a === 'roll') return roll(this, p);
    if (a === 'reload') return this.reload(p);
    if (a === 'ping') { this.radio({ from: r, text: x === 'help' ? 'I need help.' : x === 'key' ? 'Key here.' : x === 'go' ? 'Get to the escape bay.' : 'Clear here.', x: p.x, z: p.z, room: roomAt(p.x, p.z)?.id, key: x === 'help' ? 'help' : x === 'key' ? 'sight' : x === 'go' ? 'board' : 'ok', fake: false }); return true; }
    if (a === 'ab') return this.ability(p, x.i, x.arg);
    return false;
  }
  ability(p, i, arg) {
    const s = this.s; if (p.grab || p.cd[i] > s.t) return false; const cd = n => { p.cd[i] = s.t + n; return true; }, tell = text => { this.emit('note', { text, to: p.r }); return false; };
    if (p.r === 'mateo') {
      if (i === 1) return this.giveCamera() || tell('Case is too far away');
      if (s.cam !== 'mateo' || p.film <= 0) return tell('No film left'); p.film--; this.emit('flash', { r: p.r, x: p.x, z: p.z, yaw: p.yaw });
      for (const k of s.k) if (dist(p, k) < 10 && angDiff(p.yaw, angTo(p, k)) < .7 && sight(p.x, p.z, k.x, k.z, this.shut())) { if (k.mimic) this.expose(k, p.r); k.hidden = false; this.stun(k, 3.4); this.stat('mateo', 'flashed'); } return cd(5);
    }
    if (p.r === 'case' && i === 0) {
      let best = null, bs = .5; for (const q of [...this.alive().filter(q => q !== p), ...s.k]) { const d = dist(p, q); if (d > 15 || d < 1.6) continue; const a = angDiff(p.yaw, angTo(p, q)); if (a < bs && sight(p.x, p.z, q.x, q.z, this.shut())) { bs = a; best = q; } }
      if (arg && s.p[arg]) best = s.p[arg]; if (!best) return tell('No target'); if (best.r) { if (best.grab) { const k = s.k.find(k => k.id === best.grab); if (k) this.stun(k, 2); best.grab = 0; } best.busy = null; this.stat('case', 'winched'); } else this.stun(best, 1.4);
      const d = dist(p, best), f = 1.2 / d; best.pull = { x: p.x + (best.x - p.x) * f, z: p.z + (best.z - p.z) * f, t: .5 }; this.emit('winch', { a: p.r, x: best.x, z: best.z }); return cd(11);
    }
    if (p.r === 'joe') {
      if (!this.hot) return tell('Not yet');
      if (i === 0) { s.loop = s.t + 35; this.emit('note', { text: 'Cameras looped, 35 s', to: 'joe' }); return cd(40); }
      if (i === 1) { const R = ROOM[arg]; if (!R) return false; let n = 0; for (const k of s.k) if (!['chase', 'latched', 'stunned'].includes(k.st)) { this.goto(k, (R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2); k.st = 'lured'; n++; } this.emit('note', { text: n ? `${n} Keys to ${R.name}` : 'No Keys around', to: 'joe' }); return cd(25); }
      if (i === 2) { const [r, room] = arg || []; if (!s.p[r] || !ROOM[room]) return false; const R = ROOM[room]; this.radio({ from: r, text: this.pick(LINES.fake[r]).replace('{r}', R.name), x: (R.x0 + R.x1) / 2, z: (R.z0 + R.z1) / 2, room, key: 'help', fake: true }); return cd(30); }
      if (i === 3) { if (p.carry !== 'case') return tell('You need a case from Cargo'); const k = s.k.filter(k => dist(k, p) < 2.6 && !k.mimic).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!k) return tell('Get closer to a Key'); this.noise(p.x, p.z, 14, 'joe'); if (k.st !== 'stunned' && this.rnd() < .3) { this.stun(k, 1.2); p.cd[3] = s.t + 7; this.emit('bang', { x: k.x, z: k.z }); return tell('It got out. Stun it first'); } s.k = s.k.filter(q => q !== k); for (const q of ROLES) if (s.p[q].grab === k.id) s.p[q].grab = 0; p.carry = 'keycase'; this.emit('note', { text: 'Hide the case in the craft', to: 'joe' }); return cd(6); }
    }
    if (p.r === 'speed') {
      if (i === 1 && VENT[arg]) { s.vents[arg] = s.t + 45; this.emit('seal', { v: arg }); return cd(9); }
      if (i === 2 && DOOR[arg]) { if (this.alive().some(q => dist(q, DOOR[arg]) < 1)) return tell('Someone is in the doorway'); s.doors[arg] = s.t + 20; this.emit('lock', { d: arg }); return cd(9); }
    }
    if (p.r === 'kreek') {
      if (i === 0) { const m = s.radio; if (!m || s.t - m.t > 40) return tell('No recent radio call'); this.emit('note', { text: m.fake ? `Fake. That was not ${INFO[m.from].short}` : `Real. That was ${INFO[m.from].short}` }); for (const q of this.alive()) if (q.ai && m.fake) q.ai.fakeTold = m.t; if (m.fake) this.stat('kreek', 'fakes'); return cd(10); }
      if (i === 1) { const o = { x: p.x, z: p.z }; slide(o, -Math.sin(p.yaw) * 7, -Math.cos(p.yaw) * 7, .3, this.shut()); s.decoy = { x: o.x, z: o.z, t: s.t + 11 }; this.emit('decoy', s.decoy); return cd(18); }
    }
    return false;
  }

  // ---- Keys --------------------------------------------------------------
  spawnAt(x, z, kind, hidden = false) { const s = this.s; s.k.push({ id: ++s.kid, kind, x, z, yaw: 0, hp: 100, st: 'roam', path: null, tgt: null, last: null, hidden, mimic: null, until: 0, bite: 0, re: 0, vent: null, tm: ['rusher', 'stalker', 'ambusher'][Math.floor(this.rnd() * 3)], g: this.rnd() * 9, wait: 0 }); return s.k.at(-1); }
  spawn() {
    const s = this.s, open = VENTS.filter(v => !(s.vents[v.id] > s.t)), far = open.filter(v => !this.alive().some(p => dist(p, v) < 7 && sight(p.x, p.z, v.x, v.z))), v = s.k.length || !s.entrance ? this.pick(far.length ? far : VENTS) : VENT[s.entrance];
    const kind = [0, 1, 2][Math.floor(this.rnd() * 3)], k = this.spawnAt(v.x, v.z, kind, this.rnd() < .4);
    if (kind === 2 && s.ph >= 4) { const c = ROLES.filter(r => r !== 'mateo' || this.rnd() < .5); k.mimic = this.pick(c); k.hidden = false; k.calm = s.ph === 6 && !s.k.some(q => q.calm && q.mimic) && this.rnd() < .3; }
    this.emit('ventnoise', { x: v.x, z: v.z }); return k;
  }
  stun(k, t) { if (k.st === 'dead') return; if (k.st === 'omen') { k.st = 'dead'; return; } k.st = 'stunned'; k.until = Math.max(k.until, this.s.t + t); k.path = null; for (const r of ROLES) if (this.s.p[r].grab === k.id) this.s.p[r].grab = 0; this.emit('stun', { id: k.id }); }
  expose(k, by) { this.emit('expose', { r: k.mimic, x: k.x, z: k.z }); k.mimic = null; if (by && this.s.p[by].ai) this.say(by, 'mimic'); }
  goto(k, x, z) { k.path = findPath(k.x, k.z, x, z, { shut: this.shut(), doorCost: 14 }); }
  // The first trigger pull spins the barrel up while Case shouts, then the shots land on the beat of the recording
  gun(p, dt) {
    const s = this.s; if (p.rl && s.t >= p.rl) { p.rl = 0; p.mag = Math.min(96, p.ammo); } const on = p.fire && p.ammo > 0 && !p.grab && !p.rl; if (on && !p.warm) { p.warm = s.t + 1.3; this.voice(p, 'gun'); }
    if (p.mag <= 0 && p.ammo > 0 && !p.rl) this.reload(p); p.shot = on && s.t >= p.warm && p.mag > 0 && !p.rl;
  }
  reload(p) { if (!p.gun || p.rl || p.mag >= 95 || p.ammo <= p.mag) return false; p.rl = this.s.t + 2; p.shot = false; this.voice(p, 'reload'); this.noise(p.x, p.z, 9, p.r); return true; }
  voice(p, c) { this.emit('voice', { r: p.r, c }); }
  // Speed screams when something gets hold of him, but not every time and never twice in a row
  scream(p, chance) { const s = this.s; if (p.r !== 'speed' || s.t < (p.quiet || 0) || this.rnd() > chance) return; p.quiet = s.t + 28 + this.rnd() * 45; p.sc = p.sc === 1 ? 2 : p.sc === 2 ? 1 : 1 + Math.round(this.rnd()); this.voice(p, 'scream' + p.sc); }
  hurt(p, n, k) {
    if (p.st !== 'ok') return; p.hp -= n * (this.s.diff || 1); p.busy = null; this.emit('hurt', { r: p.r }); if (p.hp > 0) this.scream(p, .5);
    if (p.hp <= 0) { p.hp = 0; p.st = 'down'; p.grab = 0; p.fire = p.shot = false; p.bleed = this.s.pick.battery === 1 ? 75 : 50; if (p.r === 'speed') this.voice(p, 'die'); this.stat(p.r, 'downs'); if (p.carry === 'o2a' || p.carry === 'o2b') { this.s.item[p.carry] = 1; delete this.s.done[p.carry === 'o2a' ? 'x5' : 'x6']; p.carry = null; } this.say(p.r, 'down'); if (k) { k.st = 'roam'; k.tgt = null; } }
  }
  key(k, dt) {
    const s = this.s, shut = this.shut(); k.bite -= dt; if (k.st === 'omen') return omen(this, k, dt);
    if (k.pull) return;
    if (k.hp <= 0) { this.emit('kill', { x: k.x, z: k.z }); k.st = 'dead'; if ((s.fallen ||= []).push({ x: +k.x.toFixed(1), z: +k.z.toFixed(1), kind: k.kind }) > 10) s.fallen.shift(); for (const r of ROLES) if (s.p[r].grab === k.id) s.p[r].grab = 0; return; }
    if (k.st === 'stunned') { if (s.t > k.until) k.st = k.tgt ? 'chase' : 'roam'; else return; }
    const prey = this.alive().filter(p => p.st === 'ok' && zoneOf(p.x) === zoneOf(k.x) && (p.r !== 'joe' || s.joeTurned || s.ph === 3) && s.lever !== p.r);
    if (k.st === 'latched') { const p = s.p[k.tgt]; if (!p || p.grab !== k.id || p.st !== 'ok') { k.st = 'roam'; k.tgt = null; } else { k.x = p.x - Math.sin(p.yaw) * .55; k.z = p.z - Math.cos(p.yaw) * .55; k.yaw = p.yaw + Math.PI; if (k.bite <= 0) { k.bite = .8; this.hurt(p, 4, k); } } return; }
    if (k.mimic && k.calm) return calm(this, k, dt, prey);
    // senses: sight depends on light and posture, hearing on noise
    k.re -= dt;
    if (k.re <= 0) {
      k.re = .25 + this.rnd() * .15; let best = null, bv = 0;
      for (const p of prey) { const d = dist(k, p), R = (p.crouch ? 6 : 11) + (p.light ? 4 : 0) - (s.dark > .5 ? 2 : 0); if (d > R || (angDiff(k.yaw, angTo(k, p)) > 1.35 && d > 2.2) || !sight(k.x, k.z, p.x, p.z, shut)) continue; let v = 2 - d / R; if (s.ph === 4 && s.pt > 230 && p.r === 'mateo') v += 1; if (k.tgt === p.r) v += .5; if (v > bv) { bv = v; best = p; } }
      const aware = best && (angDiff(best.yaw, angTo(best, k)) < 1.1 || dist(k, best) < 3.4); if (best && k.tm === 'stalker' && !k.mimic && s.ph !== 3 && !aware && k.st !== 'chase' && s.t < (k.sneak ||= s.t + 9 + this.rnd() * 6)) { k.st = 'stalk'; k.last = { x: best.x, z: best.z, t: s.t }; this.goto(k, best.x, best.z); return; }
      if (best) { k.sneak = 0; k.wait = 0; if (k.st !== 'chase' && !k.mimic) { this.emit('hunt', { r: best.r, x: k.x, z: k.z }); if (dist(k, best) < 7) this.scream(best, .55); } k.st = 'chase'; k.tgt = best.r; k.last = { x: best.x, z: best.z, t: s.t }; k.hidden = false; }
      else if (k.st === 'chase' && s.t - (k.last?.t || 0) > (k.kind === 0 ? 5 : 3)) { k.st = 'search'; k.until = s.t + 6; k.tgt = null; k.path = null; }
      if (k.st !== 'chase') {
        const d = s.decoy && s.decoy.t > s.t && dist(k, s.decoy) < 24 ? s.decoy : null, n = d || s.noises.filter(n => dist(k, n) < n.r * (k.kind === 1 ? 1.7 : 1) && (n.by !== 'joe' || s.joeTurned)).at(-1);
        if (n && (k.st !== 'invest' || d)) { k.st = 'invest'; this.goto(k, n.x, n.z); }
      }
      if (k.st === 'chase') { const p = s.p[k.tgt]; if (!p || p.st !== 'ok') { k.st = 'roam'; k.tgt = null; } else this.goto(k, k.last.x, k.last.z); }
      else if (!k.path?.length) {
        if (k.st === 'invest' || k.st === 'lured') { k.st = 'search'; k.until = s.t + 5; }
        if (k.st === 'search' && s.t < k.until) { const a = this.rnd() * 6.28, r = 2 + this.rnd() * 4, x = k.x + Math.cos(a) * r, z = k.z + Math.sin(a) * r; if (walk(x, z)) this.goto(k, x, z); }
        else { // the pack drifts toward pressure that is too low and away from crew who already suffered
          k.st = 'roam'; if (k.tm === 'ambusher' && !k.mimic && s.ph !== 3 && s.t > (k.rest || 0) && this.rnd() < .5) { k.wait = s.t + 5 + this.rnd() * 8; k.rest = k.wait + 14; if (this.rnd() < .6 && !prey.some(p => dist(p, k) < 12)) k.hidden = true; return; } const pr = [...prey].sort((a, b) => (b.hp + (s.t - b.seen)) - (a.hp + (s.t - a.seen)))[0], v = VENTS.find(v => dist(k, v) < 1.2);
          if (zoneOf(k.x) === 'ship') { if (v && this.rnd() < .4) { const o = VENTS.filter(w => w !== v && !(s.vents[w.id] > s.t)); if (o.length && !(s.vents[v.id] > s.t)) { const w = pr && this.rnd() < .5 ? o.sort((a, b) => dist(a, pr) - dist(b, pr))[1] : this.pick(o); k.x = w.x; k.z = w.z; this.emit('ventnoise', { x: w.x, z: w.z }); return; } }
            const bias = this.rnd() < (s.ph === 6 ? .45 : .25) && pr, R = bias ? roomAt(pr.x, pr.z) : this.pick(ROOMS.filter(r => r.zone === 'ship' && r.id !== 'craft')); if (R) this.goto(k, R.x0 + .8 + this.rnd() * (R.x1 - R.x0 - 1.6), R.z0 + .8 + this.rnd() * (R.z1 - R.z0 - 1.6)); }
          else if (pr) this.goto(k, pr.x, pr.z);
        }
      }
    }
    const chase = k.st === 'chase', p = chase && s.p[k.tgt];
    let sp = chase ? (k.kind === 0 ? 4.15 : 3.7) : k.st === 'invest' || k.st === 'lured' ? 2.8 : 1.7; if (k.mimic) sp = chase && dist(k, p) > 3 ? 2.6 : sp; if (s.ph === 3) sp *= .82; sp *= .9 + s.diff * .1;
    if (k.st === 'stalk') sp = 1.55; else if (chase) sp *= 1 + Math.sin(s.t * 2.1 + k.g) * (k.tm === 'rusher' ? .2 : .1); else sp *= .75 + .5 * Math.abs(Math.sin(s.t * .9 + k.g)); if (k.st === 'roam' && s.t < k.wait) sp = 0;
    const goal = !sp ? null : chase && dist(k, p) < 3 && sight(k.x, k.z, p.x, p.z, shut) ? [p.x, p.z] : k.path?.[0];
    if (goal) { const dx = goal[0] - k.x, dz = goal[1] - k.z, d = Math.hypot(dx, dz); if (d < .25) k.path?.shift(); else if (!(chase && dist(k, p) < .75)) { const ox = k.x, oz = k.z; k.yaw = Math.atan2(-dx, -dz); slide(k, dx / d * sp * dt, dz / d * sp * dt, .28, shut); if (Math.hypot(k.x - ox, k.z - oz) < sp * dt * .2) { const door = DOORS.find(q => shut.has(q.id) && dist(q, k) < 1.3); if (door) { s.doors[door.id] -= dt * 2.2; if (this.rnd() < dt * 2) this.emit('bang', { x: door.x, z: door.z }); } else if (this.rnd() < dt * 2) k.path = null; } } }
    if (chase && dist(k, p) < 1.05 && k.bite <= 0) {
      if (k.mimic) this.expose(k); k.bite = 1.25; p.seen = s.t; const lone = !this.alive().some(q => q !== p && q.st === 'ok' && dist(q, p) < 5);
      if (!p.grab && this.rnd() < (k.kind === 0 ? .4 : .22) && lone && s.ph !== 3) { p.grab = k.id; p.mash = 0; p.busy = null; k.st = 'latched'; this.emit('grab', { r: p.r }); this.scream(p, 1); this.say(p.r, 'help'); } else this.hurt(p, 11, k);
    }
  }

  // ---- main step ---------------------------------------------------------
  tick(dt) {
    const s = this.s; if (s.end) return; s.t += dt; s.pt += dt; const ph = this.phase; this.yell(dt); drama(this, dt);
    s.noises = s.noises.filter(n => s.t - n.t < 1.2);
    for (const o of [...ROLES.map(r => s.p[r]), ...s.k]) if (o.pull) { const q = o.pull, f = Math.min(1, dt / q.t); o.x += (q.x - o.x) * f; o.z += (q.z - o.z) * f; q.t -= dt; if (q.t <= 0) o.pull = null; }
    for (const r of ROLES) {
      const p = s.p[r];
      if (p.st === 'down') { if (!ROLES.some(q => s.p[q].busy?.id === 'p:' + r)) p.bleed -= dt; if (ph.id !== 'breach' && !this.hot) p.bleed = Math.max(p.bleed, 5); if (p.bleed <= 0) { p.st = 'dead'; p.busy = null; if (p.carry === 'keycase') { this.spawnAt(p.x, p.z, 0); p.carry = null; } this.emit('dead', { r }); } }
      if (p.st !== 'ok') continue;
      if (!p.human) think(this, p, dt);
      p.stam = clamp(p.stam + (p.mv > 1.2 ? -dt / 7 : dt / 9), 0, 1); if (p.mv > .2 && this.hot && this.rnd() < dt * 2) this.noise(p.x, p.z, p.crouch ? 2 : p.mv > 1.2 ? 11 : 5, r);
      if (p.gun) this.gun(p, dt); if (p.shot) { p.ammo -= dt * 22; p.mag -= dt * 22; this.noise(p.x, p.z, 26, r); for (const k of s.k) { const d = dist(p, k); if (d < 17 && angDiff(p.yaw, angTo(p, k)) < .09 + .5 / Math.max(d, .5) && sight(p.x, p.z, k.x, k.z, this.shut())) { k.hp -= 95 * dt; k.hidden = false; if (k.mimic) this.expose(k); if (k.st !== 'latched') { k.st = 'chase'; k.tgt = r; k.last = { x: p.x, z: p.z, t: s.t }; } } } } else p.fire = p.fire && p.ammo > 0 && p.gun;
      if (p.busy) { if (!this.options(p).some(o => o.id === p.busy.id && !o.no)) p.busy = null; else if (!p.busy.mini) { p.busy.t += dt; if (p.busy.t >= p.busy.dur) { const id = p.busy.id; p.busy = null; this.finish(p, id); } } }
    }
    for (const k of s.k) this.key(k, dt); s.k = s.k.filter(k => k.st !== 'dead');
    // gathering tasks
    if (!s.fault) for (const t of ph.tasks) if (['gather', 'group'].includes(t.kind) && this.open(t)) {
      const here = this.alive().filter(p => t.room ? roomAt(p.x, p.z)?.id === t.room : dist(p, STATION[t.st]) < t.near), n = this.alive().length;
      // the group waits for slow humans, but not forever
      s.wait = here.length === n ? s.wait + dt * 3 : here.length >= Math.ceil(n / 2) ? s.wait + dt * .12 : s.wait; s.prog[t.id] = [here.length, n]; if (s.wait > t.dur * 3) { s.prog.scene = s.prog.scene ?? 0; if (t.scene && s.prog.scene < t.scene.length) { if (s.t > (s.sceneT || 0)) { const [w, x] = t.scene[s.prog.scene++]; s.sceneT = s.t + 1.6 + x.length * .052; this.emit('line', { from: w, text: x }); } } else if (s.t > (s.sceneT || 0)) { s.wait = 0; s.prog.scene = 0; this.complete(t); } }
    }
    this.chapter(ph, dt);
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
      if (s.pt > 35 && !s.entrance) { if (s.pt > 130) { this.complete(ph.tasks.find(t => t.id === 'b9')); } }
      const come = [7.5, 12][s.pick.core] ?? 10; if (min > come && !s.first) { s.first = true; while (s.k.length < 2) this.spawn(); this.emit('note', { text: 'Motion alert' }); this.say('speed', 'noise'); }
      if (min > come + 3 && s.k.length < 3 && s.t > s.nextSpawn) { s.nextSpawn = s.t + 12; this.spawn(); }
      if (s.pt > ph.max) this.next(); return;
    }
    if (ph.id === 'tape') { const l = TAPE[s.tl || 0]; if (l && s.pt > l[0]) { s.tl = (s.tl || 0) + 1; if (s.p[l[1]].st === 'ok') this.emit('line', { from: l[1], text: l[2] }); } if (s.pt > ph.max) this.next(); return; }
    if (ph.id === 'evac') {
      if (!s.copied && s.pt > 24) { // every evacuation has at least one copy that wants a seat, by preference with a dead face
        s.copied = 1; const far = VENTS.filter(v => !this.alive().some(p => dist(p, v) < 8 && sight(p.x, p.z, v.x, v.z))), v = this.pick(far.length ? far : VENTS), lost = ROLES.filter(r => s.p[r].st === 'dead'), k = this.spawnAt(v.x, v.z, 2); k.mimic = this.pick(lost.length ? lost : ROLES.filter(r => r !== 'joe')); k.calm = true; this.emit('ventnoise', v);
      }
      const cap = 2 + Math.round(s.diff) + (s.pt > 180 ? 1 : 0) + (s.pick.signal === 0 ? 1 : 0); if (s.k.length < cap && s.t > s.nextSpawn) { s.nextSpawn = s.t + 21 - s.diff * 5; this.spawn(); }
      if (s.pt > 130 && !s.joeTurned) { s.joeTurned = true; this.emit('turned'); }
      if (s.launch > 0) {
        s.launch -= dt; if (!s.sys.relay && s.lever && (s.p[s.lever].st !== 'ok' || dist(s.p[s.lever], STATION.lever) > 2)) s.lever = null;
        if (s.launch <= 0) { if (s.sys.relay || s.lever) return this.end(true); s.launch = 5; if (s.t - (s.leverNote || -99) > 9) { s.leverNote = s.t; this.emit('note', { text: 'Clamps closed. Hold the lever' }); } }
      }
      if (s.pt > ph.max) return this.end(false);
      if (!this.alive().some(p => p.st === 'ok')) return this.end(false); return;
    }
    if (ph.tasks.every(t => s.done[t.id] || t.opt)) { s.leave = (s.leave || 0) + dt; if (s.leave > 4) { s.leave = 0; this.next(); } return; }
    if (s.pt > ph.max) { // nobody can stall the mission: finish what is left and move on
      for (const t of ph.tasks) if (!s.done[t.id]) { if (t.shot || t.fx === 'locker') this.complete(t, t.who ? s.p[t.who] : null); else s.done[t.id] = 1; } s.leave = 0; this.next();
    }
  }
  end(launched) {
    const s = this.s, on = launched ? this.aboard().filter(p => p.r !== s.lever).map(p => p.r) : [], key = on.includes('joe') && (!!s.stowed || s.p.joe.carry === 'keycase'), sixth = on.length ? extra(this)?.mimic : null;
    let e = 'loss'; if (on.length) e = key ? 'betrayal' : sixth ? 'extra' : on.length === 5 ? 'rescue' : s.lever === 'mateo' && on.includes('case') ? 'oalgo' : 'partial';
    const camHome = on.includes(s.cam), goals = { mateo: camHome, case: on.length === 5, joe: key || (!!s.redeemed && on.length > 2), speed: on.includes('speed') && s.sys.relay, kreek: on.includes('kreek') };
    for (const r of on) s.p[r].st = 'gone'; s.end = { e, on, sixth, goals, camHome, lever: s.lever, t: s.t }; this.emit('end', s.end);
  }
}
