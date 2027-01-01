// Test mode. Opened from the title screen; drives the same simulation the players use
import { ROLES, INFO, MODES, TWISTS, VOTES, INCIDENTS, FAULTS, ENDINGS, FILES, PHASES } from './story.js';
import { ask, trouble, incident } from './drama.js'; import { ROOM, STATION, walk } from './world.js'; import { GESTURES } from './animate.js'; import { icon } from './icons.js'; import * as UI from './ui.js';
const KINDS = ['timing', 'seq', 'tune', 'wires', 'pump', 'steady', 'sort'], HULL = { hull: [104, 0], callisto: [205, 2] }, TABS = { crew: 'Crew', you: 'You', keys: 'Keys', story: 'Story', more: 'More' };
export class Admin {
  constructor(h) { Object.assign(this, h); this.on = {}; this.tab = 'crew'; this.live = []; this.set = { r: 'mateo', mode: 'classic', diff: 1, seed: '', force: new Set() }; this.n = null; addEventListener('keydown', e => { if (e.code === 'Backquote' && this.G.on) this.toggle(); }); }
  get S() { return this.G.S; } get p() { return this.S.s.p[this.G.me]; }
  btn(t, f, on, c = '') { const b = UI.el(`<button class="${c} ${on ? 'on' : ''}">${t && t[0].toUpperCase() + t.slice(1)}</button>`); b.onclick = e => { e.stopPropagation(); f(b); }; return b; }
  row(t, items) { const n = UI.el(`<section><h4>${t}</h4><div></div></section>`); n.lastChild.append(...items.filter(Boolean)); this.n.append(n); return n.lastChild; }
  sheet(title, tabs) {
    const y = this.n?.dataset.tab === this.tab ? this.n.scrollTop : 0; this.n?.remove(); this.live = []; document.body.append(this.n = UI.el(`<div id="adm" data-tab="${this.tab}"><header><b>${title}</b><button class="x" aria-label="Close">${icon('close')}</button></header></div>`)); const h = this.n.firstChild; h.querySelector('.x').onclick = () => this.close();
    if (tabs) { const t = UI.el('<nav></nav>'); t.append(...Object.entries(TABS).map(([k, v]) => this.btn(v, () => { this.tab = k; this.panel(); }, this.tab === k))); h.append(t); } this.G.locked = 0; document.exitPointerLock?.(); this.n.scrollTop = y;
  }
  close() { this.n?.remove(); this.n = this.dbg = null; this.live = []; }
  // ---- on the title screen: put a mission together
  home(m) { this.close(); const b = UI.el(`<button class="tool on" aria-label="Test mode">${icon('wrench')}</button>`); b.onclick = () => this.n ? this.close() : this.setup(); m.querySelector('.corner')?.prepend(b); }
  setup() {
    const q = this.set, pick = (k, v, t) => this.btn(t, () => { q[k] = v; this.setup(); }, q[k] === v), flag = (v, t, not = []) => this.btn(t, () => { if (!q.force.delete(v)) { not.forEach(x => q.force.delete(x)); q.force.add(v); } this.setup(); }, q.force.has(v)); this.sheet('Test mission');
    this.row('Play as', ROLES.map(r => pick('r', r, INFO[r].short))); this.row('Mode', Object.entries(MODES).map(([k, v]) => pick('mode', k, v[0]))); this.row('Difficulty', [[.7, 'Easy'], [1, 'Normal'], [1.3, 'Hard']].map(([v, t]) => pick('diff', v, t)));
    this.row('Keys, empty is random', Object.keys(TWISTS).map(k => flag(k, k))); this.row('August 24, empty is random', [flag('hull', 'Hull walk', ['watch']), flag('watch', 'Night watch', ['hull'])]); this.row('Votes, empty is random', ['battery', 'locker', 'signal', 'plate'].map((k, i, a) => flag(k, k, [a[i ^ 1]])).concat(['core', 'hole'].map((k, i, a) => flag(k, k, [a[i ^ 1]]))));
    const s = UI.el(`<input inputmode="numeric" placeholder="Random seed" value="${q.seed}">`), f = UI.el('<footer></footer>'); s.oninput = () => { q.seed = s.value.replace(/\D/g, ''); }; f.append(s, this.btn('Start', () => { this.close(); const S = new this.Sim({ humans: [q.r], diff: q.diff, mode: q.mode, force: [...q.force].join(','), ...(q.seed ? { seed: +q.seed } : {}) }); this.start(q.r, S, true); }, 1)); this.n.append(f);
  }
  // ---- in the mission
  begin() { this.close(); this.on = {}; this.G.rate = 1; const b = UI.el(`<button class="tool" aria-label="Test mode">${icon('wrench')}</button>`); b.onclick = () => this.toggle(); UI.$('#tools').prepend(b); }
  toggle() { this.n ? this.close() : this.panel(); }
  before(S) { // runs ahead of every step of the simulation
    const s = S.s, o = this.on, p = s.p[this.G.me]; if (o.god) { p.hp = 100; p.grab = 0; if (p.st !== 'ok' && p.st !== 'gone') p.st = 'ok'; p.cd.fill(0); p.film = 30; p.ammo = 288; p.mag = 96; this.G.stam = 1; }
    if (o.ice) for (const k of s.k) { k.st = 'stunned'; k.until = s.t + .3; } if (o.blind) for (const k of s.k) if (k.tgt === p.r) { k.tgt = null; k.st = 'roam'; } for (const r of ROLES) { const q = s.p[r]; if (r !== this.G.me && !this.guest(r)) q.human = !!o.still; if (o.still && r !== this.G.me && !this.guest(r)) { q.mv = 0; q.busy = null; } } if (o.hold) s.pt = Math.min(s.pt, o.hold);
  }
  guest(r) { const q = this.G.roles; return !!this.G.net && q && Object.values(q).includes(r); }
  go(x, z) { const G = this.G, p = this.p; G.x = p.x = x; G.z = p.z = z; }
  beside(o, n = 0) { for (let i = 0; i < 8; i++) { const a = -(o.yaw || 0) - Math.PI / 2 + (n + i) * 1.05, q = { x: o.x + Math.cos(a) * 1.3, z: o.z + Math.sin(a) * 1.3 }; if (walk(q.x, q.z)) return q; } return o; }
  bring(r, n) { const q = this.S.s.p[r], { x, z } = this.beside(this.G, n); q.x = x; q.z = z; q.busy = null; if (q.ai) q.ai.path = null; }
  revive(r) { Object.assign(this.S.s.p[r], { st: 'ok', hp: 100, grab: 0, bleed: 0 }); }
  nearest() { const s = this.S.s, G = this.G, d = r => Math.hypot(s.p[r].x - G.x, s.p[r].z - G.z); return ROLES.filter(r => r !== G.me).sort((a, b) => d(a) - d(b))[0]; }
  jump(i) { const S = this.S, s = S.s; s.launch = 0; s.lever = null; s.vote = null; for (const r of ROLES) { this.revive(r); s.p[r].busy = null; } if (i >= 5) { const c = S.J('case'); c.gun = true; if (!s.entrance) S.openEntrance(); } if (i === 5) s.tl = 0; S.enter(i); this.G.ep = -1; }
  finish() { const S = this.S, s = S.s; if (s.fault) { s.fault.until = 0; } for (const t of S.phase.tasks) if (!s.done[t.id] && !t.secret && t.kind !== 'launch' && !['gather', 'group'].includes(t.kind)) S.complete(t, t.kind === 'carry' || t.fx === 'gun' ? null : t.who ? S.J(t.who) : this.p); }
  ending(k) { // put the crew where this ending needs them, then launch
    const S = this.S, s = S.s, W = s.who, out = r => { const p = s.p[r]; p.st = 'dead'; p.x = 0; p.z = -8; }, seat = (r, i) => { const p = s.p[r]; p.st = 'ok'; p.x = -19; p.z = 36.6 + i * .7; }; if (s.ph !== 6) S.enter(6); s.stowed = null; s.sys.relay = true; s.lever = null; s.k = s.k.filter(q => !q.mimic); ROLES.forEach(seat);
    if (k === 'partial') { out('joe'); out('speed'); } if (k === 'betrayal') s.stowed = { kind: 0 }; if (k === 'oalgo') { s.sys.relay = false; s.lever = 'mateo'; s.cam = W.case; Object.assign(s.p.mateo, { x: STATION.lever.x, z: STATION.lever.z }); out('joe'); } if (k === 'extra') { out('speed'); const c = S.spawnAt(-19, 39.5, 2); c.mimic = 'speed'; } this.close(); S.end(k !== 'loss');
  }
  possess(r) { const G = this.G, s = this.S.s; if (G.net) return UI.note('Only in a solo mission'); s.p[G.me].human = false; s.p[G.me].busy = null; G.me = r; const p = s.p[r]; p.human = true; p.busy = null; G.x = p.x; G.z = p.z; G.yaw = p.yaw; G.opt = null; this.controls(); UI.note(`${INFO[r].short}, ${INFO[p.j].job}`); }
  // one line per character: how they are, and what you can do to them
  person(r) {
    const { G, S } = this, p = S.s.p[r], me = r === G.me, n = UI.el(`<article>${UI.face(r)}</span><p><b>${INFO[r].short}</b><small></small></p><div></div></article>`), t = n.querySelector('small'), B = (t, f, c) => this.btn(t, () => { f(); show(); }, 0, c);
    const play = this.btn('Play', () => { this.possess(r); this.panel(); }), save = B('Revive', () => this.revive(r)), kill = B('Kill', () => { if (me) this.on.god = false; S.kill(p); }, 'kill'), show = () => { const up = p.st === 'ok' || p.st === 'down'; t.textContent = `${me ? 'You, ' : ''}${{ ok: `${Math.ceil(p.hp)} hp`, down: 'down', dead: 'dead', gone: 'aboard' }[p.st]}`; n.classList.toggle('out', !up); save.hidden = p.st !== 'down' && p.st !== 'dead'; kill.hidden = !up; play.hidden = !!G.net || p.st !== 'ok'; };
    if (!me) n.lastChild.append(B('Bring', () => this.bring(r)), B('Go to', () => { const q = this.beside(p); this.go(q.x, q.z); }), play); n.lastChild.append(save, kill); this.live.push(show); show(); return n;
  }
  panel() {
    const { G, S } = this, s = S.s, o = this.on, sw = (k, t, f) => this.btn(t, b => { o[k] = !o[k]; b.classList.toggle('on', !!o[k]); f?.(o[k]); }, o[k]), B = (t, f) => this.btn(t, f), near = () => ({ x: G.x - Math.sin(G.yaw) * 5, z: G.z - Math.cos(G.yaw) * 5 }); this.sheet(S.plan.P[s.ph].title || S.phase.id, G.host);
    if (!G.host) { this.row('View', [B('Recordings', () => FILES.forEach((f, i) => UI.found(i)))]); this.n.append(UI.el('<p>The rest works for the host only</p>')); return; }
    if (this.tab === 'crew') {
      this.n.append(...ROLES.map(r => this.person(r))); this.row('Everybody', [B('Revive all', () => ROLES.forEach(r => this.revive(r))), B('Bring all', () => S.alive().filter(q => q !== this.p).forEach((q, i) => this.bring(q.r, i * 1.2))), sw('still', 'Stand still')]);
      this.row('Fate', [this.btn('Mateo is doomed', () => { s.fate = s.fate ? 0 : 25; this.panel(); }, s.fate), this.btn('Joe is hunted', () => { s.joeTurned = true; S.emit('turned'); this.panel(); }, s.joeTurned)]);
    }
    if (this.tab === 'you') {
      this.row('Protection', [sw('god', 'God mode'), sw('blind', 'Keys ignore you'), B('Hurt me', () => S.hurt(this.p, 40))]); this.row('Take', [B('Gun', () => Object.assign(this.p, { gun: true, ammo: 288, mag: 96 })), B('Camera', () => { s.cam = G.me; }), B('Specimen case', () => { this.p.carry = 'case'; })]);
      this.row('Go to', [B('Room on the map', () => { this.close(); UI.map(S, G.me, 'Go to', { room: 1 }, r => { const q = ROOM[r]; this.go((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); }); }), B('My task', () => { const q = STATION[G.goal?.st]; if (q) this.go(q.x, q.z); }), ...Object.entries(HULL).map(([k, v]) => B(k, () => this.go(...v)))]);
      this.row('Tasks', [B('Finish mine', () => { const t = S.tasksFor(G.me).find(t => t.who); if (t) S.complete(t, this.p); }), B('Finish all', () => this.finish())]);
    }
    if (this.tab === 'keys') {
      const add = (kind, x = {}) => { const q = near(); return Object.assign(S.spawnAt(q.x, q.z, kind), { fly: false }, x); }; this.row('All of them', [sw('ice', 'Freeze'), this.btn('Kill all', () => { for (const k of s.k) k.hp = 0; }, 0, 'kill')]);
      this.row('Put one in front of you', [B('Small', () => add(0)), B('Long', () => add(1)), B('Flying', () => add(1, { fly: true })), B('Copycat', () => add(2)), B('Big one', () => add(0, { big: 1, hp: 280, tm: 'rusher' }))]); this.row('Copy of', ROLES.map(r => B(INFO[r].short, () => add(2, { mimic: r, calm: true }))));
      this.row('Tonight', Object.keys(TWISTS).map(k => this.btn(k, () => { const f = new Set(s.force.split(',').filter(Boolean)); if (!f.delete(k)) f.add(k); s.force = [...f].join(','); this.panel(); }, S.plan.tw.has(k))));
    }
    if (this.tab === 'story') {
      this.row('Chapter', PHASES.map((p, i) => this.btn(S.plan.P[i].title || p.id, () => { this.jump(i); this.close(); }, i === s.ph))); this.row('Time', [.25, 1, 3, 8].map(v => this.btn(v + 'x', () => { G.rate = v; this.panel(); }, G.rate === v)).concat(sw('hold', 'Stop the clock', v => { o.hold = v ? s.pt : 0; }), B('+30 s', () => { s.pt += 30; })));
      this.row('Trouble', [...(FAULTS[S.phase.id] || []).map(q => B(q.k, () => trouble(S, q))), B('lights cut', () => trouble(S, FAULTS.cut)), ...Object.keys(INCIDENTS).map(k => B(k, () => incident(S, k, 'hub')))]); this.row('Vote', Object.keys(VOTES).map(k => B(k, () => { this.close(); ask(S, k); }))); this.row('Ending with film', Object.keys(ENDINGS).map(k => B(ENDINGS[k][0], () => this.ending(k))));
    }
    if (this.tab === 'more') {
      this.row('Photos', [...['earth', 'jupiter', 'europa', 'crew', 'four', 'group'].map(k => B(k, () => { if (k === 'group') s.snap = null; S.photo(k, k === 'group' ? null : this.p); })), B('Countdown', () => { this.close(); this.jump(1); for (const t of S.phase.tasks) if (t.id !== 'a93') s.done[t.id] = 1; ROLES.forEach((r, i) => Object.assign(s.p[r], { x: (i - 2) * .9, z: -7 })); this.go(s.p[G.me].x, -7); })]);
      this.row('Try a task', KINDS.map(k => B(k, () => { this.close(); UI.mini(k, k, () => { }); }))); this.row('Movement of the nearest', GESTURES.map(k => B(k, () => this.view.actors[this.nearest()].body.play(k, 1))));
      this.row(`Seed ${s.seed}, ${MODES[s.mode][0]}`, [B('Unlock recordings', () => FILES.forEach((f, i) => UI.found(i))), sw('info', 'Minds', v => { this.dbg.hidden = !v; })]); this.dbg = UI.el('<pre></pre>'); this.dbg.hidden = !o.info; this.n.append(this.dbg);
    }
  }
  frame(dt) {
    if (!this.n || (this.dt = (this.dt || 0) - dt) > 0) return; this.dt = .3; for (const f of this.live) f(); if (this.tab !== 'more' || !this.on.info || !this.dbg) return; const s = this.S.s; this.dbg.textContent = ROLES.map(r => { const p = s.p[r], a = p.ai; return `${r}/${p.j} ${p.st} ${p.hp | 0} ${p.human ? 'you' : a ? `${a.scheme || ''} > ${a.plan?.id || a.act || 'walk'}` : ''}${a?.sus ? ' ? ' + Object.entries(a.sus).filter(([, v]) => v > .2).map(([k, v]) => k + Math.round(v * 100)).join(' ') : ''}`; }).join('\n') + '\n' + s.k.map(k => `key ${k.id} ${k.tm} ${k.st} ${k.mimic || ''}${k.big ? ' big' : ''}${k.fly ? ' flying' : ''}${k.hidden ? ' hidden' : ''} ${k.hp | 0}`).join('\n') + `\n${this.view.r.info.render.calls} calls, ${this.view.r.info.render.triangles} tris`;
  }
}
